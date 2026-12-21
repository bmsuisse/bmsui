"""Input guards shared by `sql.py` and `meili.py`.

The filter tree and sort list arrive from an untrusted client, so before any
rendering the builders check that the tree is not absurdly large or deep (cost
and recursion depth are driven by it) and, optionally, that it only touches an
allowlist of columns (without one, the grid's filter/sort is an oracle on any
column of the table, including ones that are never displayed).
"""

from __future__ import annotations

from collections.abc import Collection

from bmsdna.datagrid.filters import (
    MAX_OFFSET,
    MAX_PAGE_SIZE,
    CompositeFilterDescriptor,
    FilterNode,
    SortDescriptor,
    field_key,
)

DEFAULT_MAX_FILTER_NODES = 5_000
DEFAULT_MAX_FILTER_DEPTH = 32
DEFAULT_MAX_SORT_FIELDS = 16


class FilterTooComplexError(ValueError):
    """Raised when a filter tree exceeds the configured node count or nesting depth."""


class FieldNotAllowedError(ValueError):
    """Raised when a filter/sort field or a table is not on the caller's allowlist."""


def validate_filter(
    node: FilterNode | None,
    *,
    max_nodes: int = DEFAULT_MAX_FILTER_NODES,
    max_depth: int = DEFAULT_MAX_FILTER_DEPTH,
    allowed_columns: Collection[str] | None = None,
    dotted_strings_are_paths: bool = True,
) -> None:
    """Walks the tree iteratively (so a deep tree can't blow the stack here) and raises
    `FilterTooComplexError` / `FieldNotAllowedError`.

    Every composite, leaf and element of an `in`/`notIn` list counts as one node.
    The root composite has depth 1; only composites count towards the depth.
    """
    if node is None:
        return
    if allowed_columns is not None and not isinstance(allowed_columns, (set, frozenset)):
        allowed_columns = frozenset(allowed_columns)
    count = 0
    stack: list[tuple[FilterNode, int]] = [(node, 1)]
    while stack:
        current, depth = stack.pop()
        count += 1
        if isinstance(current, CompositeFilterDescriptor):
            if depth > max_depth:
                raise FilterTooComplexError(f"filter nesting deeper than {max_depth} levels")
            if count + len(current.filters) > max_nodes:
                raise FilterTooComplexError(f"filter has more than {max_nodes} nodes")
            stack.extend((child, depth + 1) for child in current.filters)
        else:
            check_field_allowed(current.field, allowed_columns, dotted_strings_are_paths)
            if isinstance(current.value, list):
                count += len(current.value)
        if count > max_nodes:
            raise FilterTooComplexError(f"filter has more than {max_nodes} nodes")


def check_field_allowed(
    field: str | list[str],
    allowed: Collection[str] | None,
    dotted_strings_are_paths: bool = True,
) -> None:
    """Raises `FieldNotAllowedError` unless `allowed` is None or contains the dotted field key.

    `dotted_strings_are_paths=False` is for SQL, where the string `"t.secret"` is ONE quoted
    identifier but `["t", "secret"]` is the qualified column `t.secret`. Under an allowlist any
    path segment containing a dot is then refused, so the dotted key of an allowlist entry
    can only ever admit the qualified path.
    """
    if allowed is None:
        return
    if not dotted_strings_are_paths:
        has_dot = "." in field if isinstance(field, str) else any("." in segment for segment in field)
        if has_dot:
            raise FieldNotAllowedError(
                f"field {field_key(field)!r} is not allowed (a '.' inside a path segment is ambiguous)"
            )
    if field_key(field) not in allowed:
        raise FieldNotAllowedError(f"field {field_key(field)!r} is not allowed")


def validate_sort(
    sort: list[SortDescriptor],
    allowed_columns: Collection[str] | None = None,
    *,
    max_fields: int = DEFAULT_MAX_SORT_FIELDS,
    dotted_strings_are_paths: bool = True,
) -> None:
    if len(sort) > max_fields:
        raise FilterTooComplexError(f"more than {max_fields} sort fields")
    if allowed_columns is not None and not isinstance(allowed_columns, (set, frozenset)):
        allowed_columns = frozenset(allowed_columns)
    for descriptor in sort:
        check_field_allowed(descriptor.field, allowed_columns, dotted_strings_are_paths)


def validate_page(offset: int, limit: int, max_limit: int = MAX_PAGE_SIZE, max_offset: int = MAX_OFFSET) -> None:
    """Rejects an offset outside `0..max_offset` and a limit outside `1..max_limit` (booleans are not ints here)."""
    if isinstance(offset, bool) or not isinstance(offset, int) or not 0 <= offset <= max_offset:
        raise ValueError(f"offset must be an int in 0..{max_offset}, got {offset!r}")
    if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= max_limit:
        raise ValueError(f"limit must be an int in 1..{max_limit}, got {limit!r}")
