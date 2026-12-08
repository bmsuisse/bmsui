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
    MAX_PAGE_SIZE,
    CompositeFilterDescriptor,
    FilterNode,
    SortDescriptor,
    field_key,
)

DEFAULT_MAX_FILTER_NODES = 5_000
DEFAULT_MAX_FILTER_DEPTH = 32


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
) -> None:
    """Walks the tree iteratively (so a deep tree can't blow the stack here) and raises
    `FilterTooComplexError` / `FieldNotAllowedError`.

    Every composite, leaf and element of an `in`/`notIn` list counts as one node.
    The root composite has depth 1; only composites count towards the depth.
    """
    if node is None:
        return
    count = 0
    stack: list[tuple[FilterNode, int]] = [(node, 1)]
    while stack:
        current, depth = stack.pop()
        count += 1
        if isinstance(current, CompositeFilterDescriptor):
            if depth > max_depth:
                raise FilterTooComplexError(f"filter nesting deeper than {max_depth} levels")
            stack.extend((child, depth + 1) for child in current.filters)
        else:
            check_field_allowed(current.field, allowed_columns)
            if isinstance(current.value, list):
                count += len(current.value)
        if count > max_nodes:
            raise FilterTooComplexError(f"filter has more than {max_nodes} nodes")


def check_field_allowed(field: str | list[str], allowed: Collection[str] | None) -> None:
    """Raises `FieldNotAllowedError` unless `allowed` is None or contains the dotted field key."""
    if allowed is not None and field_key(field) not in allowed:
        raise FieldNotAllowedError(f"field {field_key(field)!r} is not allowed")


def validate_sort(sort: list[SortDescriptor], allowed_columns: Collection[str] | None = None) -> None:
    for descriptor in sort:
        check_field_allowed(descriptor.field, allowed_columns)


def validate_page(offset: int, limit: int, max_limit: int = MAX_PAGE_SIZE) -> None:
    """Rejects a negative offset and a limit outside `1..max_limit` (booleans are not ints here)."""
    if isinstance(offset, bool) or not isinstance(offset, int) or offset < 0:
        raise ValueError(f"offset must be an int >= 0, got {offset!r}")
    if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= max_limit:
        raise ValueError(f"limit must be an int in 1..{max_limit}, got {limit!r}")
