"""Turns the shared filter/sort contract into a parameterized SQL statement.

Built on `sqlglot` for AST construction so rendering is dialect-aware (e.g.
`"postgres"` vs `"sqlite"`) and so every value goes through sqlglot's own
placeholder machinery rather than raw string interpolation — string-building
SQL by hand around user-supplied filter values is exactly the kind of thing
that turns into a SQL injection bug, so this module never does it.

`FilterDescriptor.field` as a `list[str]` means a pre-qualified column path
(e.g. `["c", "customer_name"]` -> `c.customer_name`, `["s", "c", "col"]` ->
`s.c.col`) — this module never infers joins, callers pre-qualify ambiguous
fields themselves.

Known cross-database caveat: SQLite's `LIKE` is case-insensitive for ASCII by
default, regardless of whether this module emits `LIKE` (ignoreCase=False)
or `ILIKE`/`LOWER(...)` (ignoreCase=True) — that's a property of the SQLite
connection, not of the SQL this module generates. Callers targeting SQLite
who need `contains`/`startsWith`/`endsWith` to actually be case-sensitive
when `ignoreCase` is false must run `PRAGMA case_sensitive_like = ON` on
their connection (see e2e/server/main.py's lifespan for an example).
"""

from __future__ import annotations

import itertools
from collections.abc import Collection
from dataclasses import dataclass, field
from functools import lru_cache

from sqlglot import exp
from sqlglot.dialects.dialect import Dialect
from sqlglot.errors import SqlglotError

from bmsdna.datagrid.filters import (
    MAX_OFFSET,
    MAX_PAGE_SIZE,
    CompositeFilterDescriptor,
    FilterDescriptor,
    FilterNode,
    SortDescriptor,
)
from bmsdna.datagrid.guards import (
    DEFAULT_MAX_FILTER_DEPTH,
    DEFAULT_MAX_FILTER_NODES,
    DEFAULT_MAX_SORT_FIELDS,
    FieldNotAllowedError,
    validate_filter,
    validate_page,
    validate_sort,
)

# Dialects with a native `ILIKE`. Everything else (SQLite, MySQL, T-SQL, Oracle, BigQuery,
# unknown/generic dialects, ...) gets the portable `LOWER(col) LIKE LOWER(:p)` form — sqlglot
# renders `ILIKE` verbatim for T-SQL, which does not have it.
_NATIVE_ILIKE_DIALECTS = frozenset(
    ["postgres", "redshift", "duckdb", "snowflake", "databricks", "spark", "clickhouse", "risingwave", "materialize"]
)

# T-SQL treats `[` as a LIKE wildcard (character class) in addition to `%` and `_`.
_BRACKET_WILDCARD_DIALECTS = frozenset(["tsql", "fabric"])


class _ParamNamer:
    """Generates unique, stable placeholder names (p0, p1, ...) for one query."""

    def __init__(self) -> None:
        self._counter = itertools.count()

    def next(self) -> str:
        return f"p{next(self._counter)}"


@dataclass
class _Ctx:
    """Per-query state: bound parameters, their name generator and the target dialect."""

    dialect: str | None
    params: dict[str, object] = field(default_factory=dict)
    namer: _ParamNamer = field(default_factory=_ParamNamer)

    @property
    def dialect_name(self) -> str:
        return _dialect_name(self.dialect)


@lru_cache(maxsize=64)
def _dialect_name(dialect: str | None) -> str:
    """Lowercased sqlglot dialect class name ("postgres", "tsql", ...); "" for the generic dialect."""
    name = type(Dialect.get_or_raise(dialect)).__name__.lower()
    return "" if name == "dialect" else name


def _field_expr(field: str | list[str]) -> exp.Column:
    """Builds a (possibly pre-qualified) column reference. Never touches user data."""
    if isinstance(field, str):
        return exp.column(field)
    if len(field) == 1:
        return exp.column(field[0])
    if len(field) == 2:
        return exp.column(field[1], table=field[0])
    if len(field) == 3:
        return exp.column(field[2], table=field[1], db=field[0])
    raise ValueError(f"field path too deep (max 3 segments: db.table.column): {field!r}")


def _bind(value: object, ctx: _Ctx) -> exp.Placeholder:
    """Registers `value` as a query parameter and returns a placeholder referencing it.

    This is the one and only path a `FilterDescriptor.value` takes into the
    generated SQL — it is never interpolated into the SQL string itself.
    """
    name = ctx.namer.next()
    ctx.params[name] = value
    return exp.Placeholder(this=name)


_LIKE_ESCAPE_CHAR = "\\"


def _escape_like_metacharacters(value: str, dialect_name: str = "") -> str:
    """Escapes `%`/`_`/the escape character itself so a literal substring search
    doesn't accidentally use `%`/`_` as LIKE wildcards (and `[` on T-SQL, where it
    opens a character class). Paired with the `ESCAPE '\\'` clause `_like()` below
    appends to every LIKE/ILIKE it builds.
    """
    escaped = (
        value.replace(_LIKE_ESCAPE_CHAR, _LIKE_ESCAPE_CHAR * 2)
        .replace("%", f"{_LIKE_ESCAPE_CHAR}%")
        .replace("_", f"{_LIKE_ESCAPE_CHAR}_")
    )
    if dialect_name in _BRACKET_WILDCARD_DIALECTS:
        escaped = escaped.replace("[", f"{_LIKE_ESCAPE_CHAR}[")
    return escaped


def _like(
    column: exp.Column,
    pattern: str,
    ignore_case: bool,
    ctx: _Ctx,
) -> exp.Condition:
    """Builds a LIKE/ILIKE predicate with its wildcard-metacharacter escaping declared explicitly.

    Case-insensitive matching uses a native `ILIKE` only where the dialect has one, and
    `LOWER(col) LIKE LOWER(:p)` otherwise.
    """
    bound = _bind(pattern, ctx)
    if ignore_case and ctx.dialect_name in _NATIVE_ILIKE_DIALECTS:
        like: exp.Expression = exp.ILike(this=column, expression=bound)
    elif ignore_case:
        like = exp.Like(this=exp.Lower(this=column), expression=exp.Lower(this=bound))
    else:
        like = exp.Like(this=column, expression=bound)
    return exp.Escape(this=like, expression=exp.Literal.string(_LIKE_ESCAPE_CHAR))


def _maybe_lower(expr: exp.Expression, apply: bool) -> exp.Expression:
    """Wraps `expr` in LOWER(...) when `apply` — used to honor `ignoreCase` on eq/neq/in/notIn."""
    return exp.Lower(this=expr) if apply else expr


def _comparable_key(value: object) -> object:
    """Best-effort coercion for comparing two `between` bounds that might be
    mismatched types (e.g. a numeric string "10" from a URL/query-string
    round-trip vs. an actual int 5) — mirrors evaluate.ts's `asFiniteNumber`,
    which tries both sides as numbers before falling back to native
    comparison. Without this, `_build_leaf`'s bound-reordering `except
    TypeError` would silently give up on exactly the mismatched-type case
    it's meant to guard, since `"10" > 5` raises TypeError in Python even
    though both sides are clearly comparable once coerced.
    """
    if isinstance(value, (bool, int, float)):
        return value
    if isinstance(value, str):
        try:
            return float(value)
        except ValueError:
            return value
    return value


def _build_condition(
    node: FilterNode,
    ctx: _Ctx,
) -> exp.Condition:
    if isinstance(node, CompositeFilterDescriptor):
        return _build_composite(node, ctx)
    return _build_leaf(node, ctx)


def _build_composite(
    node: CompositeFilterDescriptor,
    ctx: _Ctx,
) -> exp.Condition:
    parts = [_build_condition(child, ctx) for child in node.filters]
    if not parts:
        # An empty AND is vacuously true, an empty OR is vacuously false —
        # mirrors evaluateFilter's treatment of an empty `filters` array.
        return exp.true() if node.logic == "and" else exp.false()
    if len(parts) == 1:
        return parts[0]
    # One flat call: folding pairwise re-copies/re-parenthesizes the growing tree on every step,
    # which is quadratic in the number of terms and hits the recursion limit at a few hundred.
    combine = exp.and_ if node.logic == "and" else exp.or_
    return combine(*parts, copy=False)


def _is_empty_expr(column: exp.Column) -> exp.Condition:
    return exp.or_(
        exp.Is(this=column, expression=exp.Null()),
        exp.EQ(this=column.copy(), expression=exp.Literal.string("")),
        copy=False,
    )


def _build_leaf(node: FilterDescriptor, ctx: _Ctx) -> exp.Condition:
    column = _field_expr(node.field)
    op = node.operator
    ignore_case = node.ignore_case
    # ignoreCase only means anything for string comparisons — matches
    # evaluateFilter's own `typeof rowValue === "string" && typeof target ===
    # "string"` guard on the TS side. Wrapping a numeric bound in LOWER(...)
    # would be meaningless at best and a type error against some drivers at
    # worst, so it's only applied when the value is actually a string.
    ignore_case_str = ignore_case and isinstance(node.value, str)

    if op == "isNull":
        return exp.Is(this=column, expression=exp.Null())
    if op == "isNotNull":
        return exp.not_(exp.Is(this=column, expression=exp.Null()), copy=False)
    if op == "isEmpty":
        # Known gap: only covers NULL and the empty string. evaluate.ts's
        # isEmptyValue and meili.py's `IS EMPTY` both also treat an empty
        # array as "empty" — for a SQL column holding array/JSON-array data,
        # this branch would disagree with both. A correct array-aware check
        # is dialect-specific (there's no ANSI-SQL "array cardinality"
        # function; Postgres has array_length, SQLite has none built in) and
        # this module has no signal here about whether a given column even
        # holds an array — so this is left NULL/''-only rather than guessing
        # a dialect-specific expression that might not apply.
        return _is_empty_expr(column)
    if op == "isNotEmpty":
        # exp.not_() (not the bare exp.Not(this=...) constructor) is required
        # here: it parenthesizes its argument when negating a combination
        # like the OR isEmpty produces above. exp.Not(this=...) does not, and
        # `NOT x IS NULL OR x = ''` means something entirely different from
        # `NOT (x IS NULL OR x = '')` — NOT binds tighter than OR in SQL.
        return exp.not_(_is_empty_expr(column), copy=False)

    if op == "eq":
        return exp.EQ(
            this=_maybe_lower(column, ignore_case_str),
            expression=_maybe_lower(_bind(node.value, ctx), ignore_case_str),
        )
    if op == "neq":
        return exp.NEQ(
            this=_maybe_lower(column, ignore_case_str),
            expression=_maybe_lower(_bind(node.value, ctx), ignore_case_str),
        )

    if op == "lt":
        return exp.LT(this=column, expression=_bind(node.value, ctx))
    if op == "lte":
        return exp.LTE(this=column, expression=_bind(node.value, ctx))
    if op == "gt":
        return exp.GT(this=column, expression=_bind(node.value, ctx))
    if op == "gte":
        return exp.GTE(this=column, expression=_bind(node.value, ctx))

    if op == "between":
        if not (isinstance(node.value, list) and len(node.value) == 2):
            # Malformed input (contract says a 2-element [min, max]) — treat as
            # "matches nothing" rather than raising, mirroring evaluateFilter's
            # isTwoElementArray guard on the TS side.
            return exp.false()
        low, high = node.value
        try:
            # Order-independent, matching evaluateFilter's `between` (see its
            # comment): a hand-built or restored FilterDescriptor might carry
            # its bounds as [larger, smaller], and BETWEEN x AND y in SQL is
            # NOT symmetric — `BETWEEN 45 AND 30` matches nothing, unlike the
            # TS evaluator's deliberately order-independent version of the
            # same operator.
            if _comparable_key(low) > _comparable_key(high):  # ty: ignore[unsupported-operator]
                low, high = high, low
        except TypeError:
            pass  # genuinely incomparable even after coercion — leave order as given
        return exp.Between(
            this=column,
            low=_bind(low, ctx),
            high=_bind(high, ctx),
        )

    if op == "in":
        values = node.value if isinstance(node.value, list) else []
        if not values:
            # Matches evaluateFilter: `in` against an empty candidate list is
            # always false, independent of whether the row value is null.
            return exp.false()
        # Unlike eq/neq, `node.value` here is the *list* of candidates, not a
        # single string — ignore_case_str (which checks node.value itself)
        # never applies to in/notIn; check the list's elements instead.
        #
        # Known gap: this drops ignoreCase for the *entire* list if even one
        # element isn't a string (e.g. a hand-built ["ABC", 42] with
        # ignoreCase=True stays case-sensitive here), whereas evaluateFilter's
        # valuesEqual applies ignoreCase per-element. Rendering a genuinely
        # mixed-type IN list with per-element case-folding would need
        # something like `LOWER(col) IN (...) OR col IN (...)` split by
        # element type — judged not worth the complexity for a shape real
        # filter widgets never produce (EnumFilter's options are always
        # uniformly strings).
        ignore_case_list = ignore_case and all(isinstance(v, str) for v in values)
        return exp.In(
            this=_maybe_lower(column, ignore_case_list),
            expressions=[_maybe_lower(_bind(v, ctx), ignore_case_list) for v in values],
        )
    if op == "notIn":
        if not isinstance(node.value, list):
            # Missing/malformed value (not even an empty list) — matches
            # evaluateFilter's `Array.isArray(value)` guard, which is false
            # (never a match) here. This is a different case from an
            # explicit empty list below, which evaluateFilter (and this
            # branch) both treat as "true for any non-null value" — an
            # earlier version of this code conflated the two.
            return exp.false()
        values = node.value
        if not values:
            # An explicit empty list: matches evaluateFilter, `notIn` is
            # true for any non-null row value, but still false for null
            # (SQL's NOT IN () is, per this contract, "everything not null").
            return exp.not_(exp.Is(this=column, expression=exp.Null()), copy=False)
        ignore_case_list = ignore_case and all(isinstance(v, str) for v in values)
        return exp.not_(
            exp.In(
                this=_maybe_lower(column, ignore_case_list),
                expressions=[_maybe_lower(_bind(v, ctx), ignore_case_list) for v in values],
            ),
            copy=False,
        )

    if op in ("contains", "doesNotContain", "startsWith", "endsWith"):
        if not isinstance(node.value, str):
            # Matches evaluateFilter's stringMatch: a non-string needle never
            # matches (contains/startsWith/endsWith -> false), so its negation
            # (doesNotContain) reduces to "the row value is non-null" rather
            # than interpolating e.g. the literal substring "None" — which is
            # what a naive f-string pattern would do for a `None` value.
            if op == "doesNotContain":
                return exp.not_(exp.Is(this=column, expression=exp.Null()), copy=False)
            return exp.false()
        escaped = _escape_like_metacharacters(node.value, ctx.dialect_name)
        if op == "contains":
            return _like(column, f"%{escaped}%", ignore_case, ctx)
        if op == "doesNotContain":
            return exp.not_(_like(column, f"%{escaped}%", ignore_case, ctx), copy=False)
        if op == "startsWith":
            return _like(column, f"{escaped}%", ignore_case, ctx)
        return _like(column, f"%{escaped}", ignore_case, ctx)

    raise ValueError(f"unknown filter operator: {op!r}")  # pragma: no cover - FilterOperator is exhaustive


def _apply_sort(query: exp.Select, sort: list[SortDescriptor]) -> exp.Select:
    for descriptor in sort:
        query = query.order_by(
            exp.Ordered(this=_field_expr(descriptor.field), desc=descriptor.dir == "desc"), copy=False
        )
    return query


@lru_cache(maxsize=128)
def _parse_table(table: str, dialect: str | None) -> exp.Table:
    try:
        parsed = exp.to_table(table, dialect=dialect)
    except SqlglotError as e:
        raise ValueError(f"invalid table name: {table!r}") from e
    if len(parsed.parts) > 3 or parsed.comments or parsed.alias:
        raise ValueError(f"invalid table name: {table!r}")
    return parsed


def _table_expr(table: str, dialect: str | None, allowed_tables: Collection[str] | None) -> exp.Table:
    """Parses `table` (a trusted, developer-supplied name; never client input).

    Rejects what is almost certainly a mistake or an injection attempt that sqlglot would
    otherwise accept: more than `db.schema.table` parts, or a name carrying a SQL comment
    (`t--x`). With `allowed_tables`, the string must be one of the allowed names.
    """
    if allowed_tables is not None and table not in allowed_tables:
        raise FieldNotAllowedError(f"table {table!r} is not allowed")
    return _parse_table(table, dialect).copy()


def build_select(
    table: str,
    filter: FilterNode | None,
    sort: list[SortDescriptor],
    offset: int,
    limit: int,
    dialect: str = "postgres",
    *,
    max_limit: int = MAX_PAGE_SIZE,
    max_offset: int = MAX_OFFSET,
    max_sort_fields: int = DEFAULT_MAX_SORT_FIELDS,
    max_filter_nodes: int = DEFAULT_MAX_FILTER_NODES,
    max_filter_depth: int = DEFAULT_MAX_FILTER_DEPTH,
    allowed_columns: Collection[str] | None = None,
    allowed_tables: Collection[str] | None = None,
) -> tuple[str, dict]:
    """Builds a paginated, filtered, sorted `SELECT * FROM {table}` statement.

    Returns `(sql, params)`; `params` is meant to be passed straight to the
    driver's own parameter-binding (e.g. `cursor.execute(sql, params)`).

    `table` must be trusted: it is parsed, not bound, so never pass client input
    (use `allowed_tables` if it is chosen from a request path). `offset` must be in `0..max_offset`
    and `limit` in `1..max_limit`, with at most `max_sort_fields` sort fields. `allowed_columns` (dotted
    keys, e.g. `"c.name"` for the path `["c", "name"]`; a path segment containing a dot is refused)
    restricts which columns a client may filter and sort on. The filter is rejected with
    `FilterTooComplexError` beyond `max_filter_nodes` nodes / `max_filter_depth` levels.
    """
    validate_page(offset, limit, max_limit, max_offset)
    validate_filter(
        filter,
        max_nodes=max_filter_nodes,
        max_depth=max_filter_depth,
        allowed_columns=allowed_columns,
        dotted_strings_are_paths=False,
    )
    validate_sort(sort, allowed_columns, max_fields=max_sort_fields, dotted_strings_are_paths=False)
    ctx = _Ctx(dialect)
    query = exp.Select(expressions=[exp.Star()]).from_(_table_expr(table, dialect, allowed_tables), copy=False)
    if filter is not None:
        query = query.where(_build_condition(filter, ctx), copy=False)
    query = _apply_sort(query, sort)
    query = query.offset(exp.Literal.number(offset), copy=False).limit(exp.Literal.number(limit), copy=False)
    return query.sql(dialect=dialect, copy=False), ctx.params


def build_count(
    table: str,
    filter: FilterNode | None,
    dialect: str = "postgres",
    *,
    max_filter_nodes: int = DEFAULT_MAX_FILTER_NODES,
    max_filter_depth: int = DEFAULT_MAX_FILTER_DEPTH,
    allowed_columns: Collection[str] | None = None,
    allowed_tables: Collection[str] | None = None,
) -> tuple[str, dict]:
    """Builds a `SELECT COUNT(*) FROM {table}` statement with the same filter, for total-row-count pagination.

    Same trust model and guards as `build_select`.
    """
    validate_filter(
        filter,
        max_nodes=max_filter_nodes,
        max_depth=max_filter_depth,
        allowed_columns=allowed_columns,
        dotted_strings_are_paths=False,
    )
    ctx = _Ctx(dialect)
    query = exp.select(exp.Count(this=exp.Star()).as_("cnt")).from_(
        _table_expr(table, dialect, allowed_tables), copy=False
    )
    if filter is not None:
        query = query.where(_build_condition(filter, ctx), copy=False)
    return query.sql(dialect=dialect, copy=False), ctx.params
