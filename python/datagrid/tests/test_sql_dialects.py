"""Dialect-specific rendering, plus real execution of the generated SQL against DuckDB and SQLite."""

import sqlite3
from collections.abc import Iterator

import duckdb
import pytest

from bmsdna.datagrid.filters import (
    CompositeFilterDescriptor,
    FilterDescriptor,
    FilterNode,
    FilterOperator,
    SortDescriptor,
)
from bmsdna.datagrid.sql import build_count, build_select

NATIVE_ILIKE = ["postgres", "duckdb", "databricks", "snowflake", "redshift"]
LOWER_LIKE = ["tsql", "sqlite", "mysql", "oracle", "bigquery", "trino"]


def _contains_ci(value: str = "a_b") -> FilterDescriptor:
    return FilterDescriptor(field="name", operator="contains", value=value, ignoreCase=True)


@pytest.mark.parametrize("dialect", NATIVE_ILIKE)
def test_native_ilike_dialects_keep_ilike(dialect: str) -> None:
    sql, params = build_select("t", _contains_ci(), [], 0, 10, dialect=dialect)
    assert " ILIKE " in sql
    assert "LOWER(" not in sql
    assert list(params.values()) == ["%a\\_b%"]


@pytest.mark.parametrize("dialect", LOWER_LIKE)
def test_dialects_without_ilike_use_lower_like(dialect: str) -> None:
    sql, params = build_select("t", _contains_ci(), [], 0, 10, dialect=dialect)
    assert "ILIKE" not in sql
    assert "LOWER(name) LIKE LOWER(" in sql
    assert "ESCAPE" in sql
    assert list(params.values()) == ["%a\\_b%"]


def test_tsql_exact_output() -> None:
    sql, params = build_select("t", _contains_ci(), [], 20, 10, dialect="tsql")
    assert sql == (
        "SELECT * FROM t WHERE LOWER(name) LIKE LOWER(:p0) ESCAPE '\\' "
        "ORDER BY (SELECT NULL) OFFSET 20 ROWS FETCH FIRST 10 ROWS ONLY"
    )
    assert params == {"p0": "%a\\_b%"}


def test_tsql_escapes_the_bracket_wildcard() -> None:
    f = FilterDescriptor(field="name", operator="startsWith", value="[abc]_")
    _, tsql_params = build_select("t", f, [], 0, 10, dialect="tsql")
    _, pg_params = build_select("t", f, [], 0, 10, dialect="postgres")
    assert tsql_params == {"p0": "\\[abc]\\_%"}
    assert pg_params == {"p0": "[abc]\\_%"}


def test_databricks_escape_clause_is_a_double_backslash_literal() -> None:
    # Spark SQL string literals treat `\` as an escape character themselves.
    sql, _ = build_select(
        "t", FilterDescriptor(field="name", operator="contains", value="x"), [], 0, 10, dialect="databricks"
    )
    assert "ESCAPE '\\\\'" in sql


def test_unknown_dialect_is_still_an_error_from_sqlglot() -> None:
    with pytest.raises(ValueError, match="Unknown dialect"):
        build_select("t", _contains_ci(), [], 0, 10, dialect="nope")


# --- execution against DuckDB and SQLite -------------------------------------------------------------

ROWS = [
    (1, "Corp", 10),
    (2, "corp", 20),
    (3, "ACME Corporation", 30),
    (4, "a_b", 40),
    (5, "aXb", 50),
    (6, "50%", 60),
    (7, "500", 70),
    (8, "back\\slash", 80),
    (9, None, 90),
    (10, "", 100),
    (11, "[x]", 110),
    (12, "O'Brien", 120),
]


class _Engine:
    """A real database to execute the generated SQL on: DuckDB (`$p0`) or SQLite (`:p0`)."""

    def __init__(self, dialect: str) -> None:
        self.dialect = dialect
        if dialect == "duckdb":
            self._con = duckdb.connect(":memory:")
        else:
            self._con = sqlite3.connect(":memory:")
            # SQLite's LIKE is case-insensitive by default; the builder's `ignoreCase=False` needs this.
            self._con.execute("PRAGMA case_sensitive_like = ON")
        self._con.execute("CREATE TABLE t (id INTEGER, name VARCHAR, n INTEGER)")
        self._con.executemany("INSERT INTO t VALUES (?, ?, ?)", ROWS)

    def fetch(self, sql: str, params: dict[str, object]) -> list[tuple]:
        return self._con.execute(sql, params).fetchall()


@pytest.fixture(params=["duckdb", "sqlite"])
def con(request: pytest.FixtureRequest) -> Iterator[_Engine]:
    engine = _Engine(request.param)
    yield engine
    engine._con.close()


def _ids(
    con: _Engine, filter_: FilterNode, sort: list[SortDescriptor] | None = None, dialect: str | None = None
) -> list[int]:
    sql, params = build_select(
        "t", filter_, sort or [SortDescriptor(field="id", dir="asc")], 0, 100, dialect=dialect or con.dialect
    )
    return [r[0] for r in con.fetch(sql, params)]


def _leaf(
    operator: FilterOperator, value: object = None, ignore_case: bool = False, field: str = "name"
) -> FilterDescriptor:
    return FilterDescriptor(field=field, operator=operator, value=value, ignoreCase=ignore_case)


@pytest.mark.parametrize(
    ("leaf", "expected"),
    [
        (_leaf("contains", "corp"), [2]),
        (_leaf("contains", "corp", True), [1, 2, 3]),
        (_leaf("startsWith", "Co"), [1]),
        (_leaf("endsWith", "rp"), [1, 2]),
        (_leaf("endsWith", "RP", True), [1, 2]),
        (_leaf("contains", "_"), [4]),  # `_` is literal, not "any char" (would also match aXb)
        (_leaf("contains", "%"), [6]),  # `%` is literal (would match everything)
        (_leaf("startsWith", "50%"), [6]),
        (_leaf("contains", "\\"), [8]),
        (_leaf("contains", "[x]"), [11]),
        (_leaf("contains", "A_B", True), [4]),
        (_leaf("doesNotContain", "corp"), [1, 3, 4, 5, 6, 7, 8, 10, 11, 12]),
        (_leaf("eq", "corp", True), [1, 2]),
        (_leaf("eq", "corp"), [2]),
        (_leaf("neq", "corp", True), [3, 4, 5, 6, 7, 8, 10, 11, 12]),
        (_leaf("in", ["CORP", "A_B"], True), [1, 2, 4]),
        (_leaf("notIn", ["corp"]), [1, 3, 4, 5, 6, 7, 8, 10, 11, 12]),
        (_leaf("eq", "O'Brien"), [12]),
        (_leaf("isEmpty"), [9, 10]),
        (_leaf("isNotEmpty"), [1, 2, 3, 4, 5, 6, 7, 8, 11, 12]),
        (_leaf("isNull"), [9]),
        (_leaf("isNotNull"), [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12]),
        (_leaf("between", [60, 20], field="n"), [2, 3, 4, 5, 6]),
        (_leaf("gt", 100, field="n"), [11, 12]),
        (_leaf("in", [], field="n"), []),
    ],
)
def test_expected_rows_on_a_real_engine(con: _Engine, leaf: FilterDescriptor, expected: list[int]) -> None:
    assert _ids(con, leaf) == expected


def test_lower_like_form_selects_the_same_rows_as_native_ilike() -> None:
    """The portable LOWER(..) LIKE LOWER(..) form (what T-SQL gets) agrees with native ILIKE:
    run the SQLite rendering (LOWER/LIKE) and the DuckDB rendering (ILIKE) on the same data."""
    duck, lite = _Engine("duckdb"), _Engine("sqlite")
    for value in ("corp", "A_B", "50%", "[X]", "\\"):
        leaf = _leaf("contains", value, True)
        assert _ids(duck, leaf) == _ids(lite, leaf)


def test_nested_composite_count_and_paging(con: _Engine) -> None:
    filter_ = CompositeFilterDescriptor(
        logic="or",
        filters=[
            CompositeFilterDescriptor(
                logic="and",
                filters=[_leaf("contains", "corp", True), _leaf("gte", 20, field="n")],
            ),
            _leaf("eq", "a_b"),
        ],
    )
    assert _ids(con, filter_) == [2, 3, 4]
    count_sql, count_params = build_count("t", filter_, dialect=con.dialect)
    assert con.fetch(count_sql, count_params) == [(3,)]
    sql, params = build_select("t", filter_, [SortDescriptor(field="n", dir="desc")], 1, 1, dialect=con.dialect)
    assert [r[0] for r in con.fetch(sql, params)] == [3]


def test_wide_or_executes(con: _Engine) -> None:
    # SQLite refuses expression trees deeper than 1000 (SQLITE_MAX_EXPR_DEPTH), hence not 2000 here.
    filters = [_leaf("eq", f"nope{i}") for i in range(499)] + [_leaf("eq", "a_b")]
    assert _ids(con, CompositeFilterDescriptor(logic="or", filters=filters)) == [4]
