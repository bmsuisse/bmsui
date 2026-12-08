# bmsdna-datagrid

Turns the shared frontend filter/sort contract (`FilterDescriptor` /
`CompositeFilterDescriptor` / `SortDescriptor` / `GridState`, mirrored from
`packages/datagrid/src/filter/types.ts`) into either:

- a parameterized SQL `SELECT` / `COUNT` statement (via `sqlglot`), or
- a Meilisearch filter expression string.

Use one engine per query, never both. Requires Python 3.11+, `sqlglot>=27.1`, `pydantic>=2.11`.

```python
from bmsdna.datagrid.filters import GridState
from bmsdna.datagrid.sql import build_count, build_select

state = GridState.model_validate(request_json)  # 0 <= page <= 100_000, 1 <= pageSize <= 10_000
sql, params = build_select(
    "orders", state.filter, state.sort,
    offset=state.page * state.page_size, limit=state.page_size,
    dialect="postgres",
    allowed_columns={"status", "customer_name", "total"},  # see "Security model"
)
rows = cursor.execute(sql, params)  # values are bound, never interpolated
```

Meilisearch: `build_search_params(state.filter, state.sort, offset, limit)` returns the kwargs for `index.search(q, **params)`.
`contains` / `startsWith` / `endsWith` / `doesNotContain` and `ignoreCase` with `eq`/`neq`/`in`/`notIn` raise
`UnsupportedOperatorError` there (Meilisearch has no such filter): use its full-text `q` instead.

## Dialects

`dialect` is any sqlglot dialect name; the default is `"postgres"`.

- Placeholders are named (`%(p0)s` on Postgres/Redshift, `:p0` on most others, `$p0` on DuckDB, `@p0` on BigQuery). T-SQL
  drivers such as pyodbc use positional `?`, so map the named params yourself.
- `ignoreCase` uses a native `ILIKE` on Postgres, Redshift, DuckDB, Snowflake, Databricks/Spark and ClickHouse, and
  `LOWER(col) LIKE LOWER(:p)` everywhere else (SQLite, MySQL, T-SQL, Oracle, BigQuery, unknown dialects).
  `eq`/`neq`/`in`/`notIn` with `ignoreCase` always use `LOWER(...)`.
- LIKE patterns are escaped with `ESCAPE '\'` (`%`, `_`, `\`, and `[` on T-SQL).
- SQLite's `LIKE` is case-insensitive for ASCII unless `PRAGMA case_sensitive_like = ON`.
- T-SQL needs an `ORDER BY` for paging; sqlglot adds `ORDER BY (SELECT NULL)` when you pass no sort.
- SQLite rejects expression trees deeper than 1000, i.e. a flat AND/OR of more than ~1000 terms (a SQLite limit, not ours).
- Tested by executing the generated SQL against DuckDB and SQLite; other dialects are covered by rendering tests only.

## Security model

- Filter/sort **values** are always bound parameters. Column **names** are quoted identifiers by sqlglot, so a hostile
  field name cannot break out of the statement, but it can still address any column of the table.
- Pass `allowed_columns` (dotted keys, e.g. `"c.name"` for the path `["c", "name"]`) to reject filters/sorts on anything
  else. Without it a client can probe hidden columns through filter results (an oracle). In SQL a path segment
  containing a dot (`"c.name"` as a string, `["c.name"]`, `["a.b", "c"]`) is refused under an allowlist: it would be one
  quoted identifier, not a qualified path. Same
  parameter on the Meilisearch builders, where `"a.b"` and `["a", "b"]` are the same nested attribute.
- `table` is **trusted, developer-supplied** input: it is parsed, not bound. Never pass client input; if you pick it
  from a request path, pass `allowed_tables`. More than three parts, a trailing alias or a SQL comment in the name are rejected.
- Limits (all raise `ValueError` subclasses; keyword arguments of the builders): `0 <= offset <= max_offset`,
  `1 <= limit <= max_limit` (default 10 000), `max_filter_nodes` (5 000; each composite, leaf and `in` element counts),
  `max_filter_depth` (32 nested composites) and `max_sort_fields` (16), the last three raising `FilterTooComplexError`.
  Fields/tables off the allowlist raise `FieldNotAllowedError`. `GridState` enforces `0 <= page <= 100 000` and
  `1 <= pageSize <= 10 000` at parse time (a 422 in FastAPI); only the frontend's "unbounded" `pageSize`
  (`Number.MAX_SAFE_INTEGER`, sent when `showPagination={false}`) is clamped to 10 000 instead of rejected, so a
  server-mode grid without pagination controls shows at most 10 000 rows; keep paging on for larger result sets.
- Meilisearch: non-finite numbers are rejected, and sort fields that are empty or start with `_geo` are refused.

## Index caveat

`contains`, `doesNotContain`, `endsWith` (`LIKE '%x%'`, `'%x'`) and case-insensitive matching (`ILIKE`,
`LOWER(col) = ...`) cannot use a plain btree index. `startsWith` can on a `text_pattern_ops` index (or in the C
collation), `eq`/ranges can. On large tables add a `pg_trgm` GIN index for substring search, a functional index on
`LOWER(col)` for `ignoreCase` equality, or route search-box style queries to Meilisearch.
