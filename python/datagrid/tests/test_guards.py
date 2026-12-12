import time

import pytest
from pydantic import ValidationError

from bmsdna.datagrid.filters import (
    MAX_OFFSET,
    MAX_PAGE,
    MAX_PAGE_SIZE,
    CompositeFilterDescriptor,
    FilterDescriptor,
    GridState,
    SortDescriptor,
)
from bmsdna.datagrid.guards import FieldNotAllowedError, FilterTooComplexError
from bmsdna.datagrid.meili import build_filter_expr, build_search_params, build_sort
from bmsdna.datagrid.sql import build_count, build_select


def _leaf(i: int = 0) -> FilterDescriptor:
    return FilterDescriptor(field="x", operator="eq", value=i)


def _flat(logic: str, n: int) -> CompositeFilterDescriptor:
    return CompositeFilterDescriptor(logic=logic, filters=[_leaf(i) for i in range(n)])  # ty: ignore[invalid-argument-type]


def _nested(depth: int) -> CompositeFilterDescriptor:
    node = CompositeFilterDescriptor(logic="and", filters=[_leaf()])
    for _ in range(depth - 1):
        node = CompositeFilterDescriptor(logic="or", filters=[node, _leaf()])
    return node


class TestPaginationModel:
    @pytest.mark.parametrize(
        "payload",
        [
            {"page": -5},
            {"page": MAX_PAGE + 1},
            {"pageSize": 0},
            {"pageSize": -1},
            {"pageSize": 10**9},
            {"pageSize": 2**53},
        ],
    )
    def test_out_of_range_is_rejected(self, payload: dict[str, object]) -> None:
        with pytest.raises(ValidationError):
            GridState.model_validate(payload)

    def test_unbounded_page_size_sent_by_a_grid_without_pagination_is_clamped(self) -> None:
        # <DataGrid showPagination={false}> sends pageSize = Number.MAX_SAFE_INTEGER.
        assert GridState.model_validate({"pageSize": 2**53 - 1}).page_size == MAX_PAGE_SIZE
        assert GridState.model_validate({"pageSize": 9007199254740991.0}).page_size == MAX_PAGE_SIZE

    def test_snake_case_names_are_validated_too(self) -> None:
        with pytest.raises(ValidationError):
            GridState(page_size=10**9)

    def test_bounds_are_inclusive_and_json_names_unchanged(self) -> None:
        state = GridState.model_validate({"page": 0, "pageSize": MAX_PAGE_SIZE})
        assert state.model_dump() == {"filter": None, "sort": [], "page": 0, "pageSize": MAX_PAGE_SIZE}
        assert GridState.model_validate({"pageSize": 1}).page_size == 1


class TestPaginationBuilders:
    @pytest.mark.parametrize(("offset", "limit"), [(-5, 10), (0, 0), (0, -1), (0, MAX_PAGE_SIZE + 1)])
    def test_sql_rejects_bad_offset_or_limit(self, offset: int, limit: int) -> None:
        with pytest.raises(ValueError, match=r"offset|limit"):
            build_select("t", None, [], offset, limit)

    @pytest.mark.parametrize(("offset", "limit"), [(-5, 10), (0, 0), (0, MAX_PAGE_SIZE + 1)])
    def test_meili_rejects_bad_offset_or_limit(self, offset: int, limit: int) -> None:
        with pytest.raises(ValueError, match=r"offset|limit"):
            build_search_params(None, [], offset, limit)

    def test_offset_has_an_upper_bound_too(self) -> None:
        build_select("t", None, [], MAX_OFFSET, 10)
        with pytest.raises(ValueError, match="offset"):
            build_select("t", None, [], MAX_OFFSET + 1, 10)
        with pytest.raises(ValueError, match="offset"):
            build_search_params(None, [], 10**12, 10)
        build_select("t", None, [], 500, 10, max_offset=500)
        with pytest.raises(ValueError, match="offset"):
            build_select("t", None, [], 501, 10, max_offset=500)

    def test_bool_is_not_a_valid_limit(self) -> None:
        with pytest.raises(ValueError, match="limit"):
            build_select("t", None, [], 0, True)

    def test_max_limit_is_configurable_both_ways(self) -> None:
        with pytest.raises(ValueError, match="limit"):
            build_select("t", None, [], 0, 101, max_limit=100)
        sql, _ = build_select("t", None, [], 0, MAX_PAGE_SIZE * 2, max_limit=MAX_PAGE_SIZE * 2)
        assert f"LIMIT {MAX_PAGE_SIZE * 2}" in sql
        assert build_search_params(None, [], 0, 50, max_limit=50)["limit"] == 50
        with pytest.raises(ValueError, match="limit"):
            build_search_params(None, [], 0, 51, max_limit=50)


class TestFilterSize:
    @pytest.mark.parametrize("logic", ["and", "or"])
    def test_two_thousand_flat_terms_render_quickly(self, logic: str) -> None:
        started = time.perf_counter()
        sql, params = build_select("t", _flat(logic, 2000), [], 0, 10)
        elapsed = time.perf_counter() - started
        assert len(params) == 2000
        assert sql.count(f" {logic.upper()} ") == 1999
        assert elapsed < 2.0  # was ~9s per 1000 terms (and a RecursionError at ~300) when folded pairwise

    def test_flat_terms_keep_order_and_params(self) -> None:
        sql, params = build_count("t", _flat("or", 4), dialect="sqlite")
        assert sql == "SELECT COUNT(*) AS cnt FROM t WHERE x = :p0 OR x = :p1 OR x = :p2 OR x = :p3"
        assert params == {"p0": 0, "p1": 1, "p2": 2, "p3": 3}

    def test_too_many_nodes_raises_clear_error(self) -> None:
        with pytest.raises(FilterTooComplexError, match="more than 5000 nodes"):
            build_select("t", _flat("and", 5_001), [], 0, 10)
        with pytest.raises(FilterTooComplexError, match="more than 5 nodes"):
            build_count("t", _flat("and", 6), max_filter_nodes=5)
        with pytest.raises(FilterTooComplexError):
            build_filter_expr(_flat("and", 6), max_filter_nodes=5)

    def test_in_list_values_count_towards_the_budget(self) -> None:
        big_in = FilterDescriptor(field="x", operator="in", value=list(range(50)))
        with pytest.raises(FilterTooComplexError):
            build_select("t", big_in, [], 0, 10, max_filter_nodes=40)

    def test_too_deep_raises_clear_error_not_recursion_error(self) -> None:
        with pytest.raises(FilterTooComplexError, match="deeper than 32 levels"):
            build_select("t", _nested(33), [], 0, 10)
        with pytest.raises(FilterTooComplexError):
            build_filter_expr(_nested(40))
        build_select("t", _nested(32), [], 0, 10)

    def test_wide_composite_is_rejected_before_its_children_are_queued(self) -> None:
        with pytest.raises(FilterTooComplexError):
            build_select("t", _flat("or", 50), [], 0, 10, max_filter_nodes=10)

    def test_sort_field_count_is_capped(self) -> None:
        sort = [SortDescriptor(field="x", dir="asc")] * 17
        with pytest.raises(FilterTooComplexError, match="more than 16 sort fields"):
            build_select("t", None, sort, 0, 10)
        with pytest.raises(FilterTooComplexError):
            build_sort(sort)
        build_select("t", None, sort, 0, 10, max_sort_fields=17)

    def test_limits_are_a_valueerror_subclass(self) -> None:
        assert issubclass(FilterTooComplexError, ValueError)


class TestAllowlists:
    FILTER = CompositeFilterDescriptor(
        logic="and",
        filters=[
            FilterDescriptor(field="name", operator="eq", value="a"),
            FilterDescriptor(field=["c", "secret"], operator="isNull"),
        ],
    )

    def test_sql_rejects_filter_on_unlisted_column(self) -> None:
        with pytest.raises(FieldNotAllowedError, match=r"c\.secret"):
            build_select("t", self.FILTER, [], 0, 10, allowed_columns={"name"})
        with pytest.raises(FieldNotAllowedError, match=r"c\.secret"):
            build_count("t", self.FILTER, allowed_columns=["name"])

    def test_dotted_key_matches_prequalified_path(self) -> None:
        sql, _ = build_select("t", self.FILTER, [], 0, 10, allowed_columns={"name", "c.secret"})
        assert "c.secret IS NULL" in sql

    def test_a_dotted_string_cannot_pose_as_a_qualified_path_in_sql(self) -> None:
        # "c.secret" as a string is ONE quoted identifier, ["c", "secret"] is c.secret: the
        # allowlist entry "c.secret" must only admit the latter.
        sneaky = FilterDescriptor(field="c.secret", operator="isNull")
        with pytest.raises(FieldNotAllowedError, match="ambiguous"):
            build_select("t", sneaky, [], 0, 10, allowed_columns={"c.secret"})
        with pytest.raises(FieldNotAllowedError, match="ambiguous"):
            build_select("t", None, [SortDescriptor(field="c.secret", dir="asc")], 0, 10, allowed_columns={"c.secret"})
        for field in (["c.secret"], ["a.b", "c"], ["a", "b.c"]):
            with pytest.raises(FieldNotAllowedError, match="ambiguous"):
                build_select(
                    "t",
                    FilterDescriptor(field=field, operator="isNull"),
                    [],
                    0,
                    10,
                    allowed_columns={"c.secret", "a.b.c"},
                )
        build_select("t", sneaky, [], 0, 10)  # no allowlist: unchanged behavior

    def test_meili_dotted_string_is_the_nested_attribute_path(self) -> None:
        f = FilterDescriptor(field="a.b", operator="isNull")
        assert build_filter_expr(f, allowed_columns={"a.b"}) == "a.b IS NULL"

    def test_sql_rejects_sort_on_unlisted_column(self) -> None:
        with pytest.raises(FieldNotAllowedError, match="hidden"):
            build_select("t", None, [SortDescriptor(field="hidden", dir="asc")], 0, 10, allowed_columns={"name"})

    def test_none_means_no_restriction(self) -> None:
        build_select("t", self.FILTER, [SortDescriptor(field="hidden", dir="asc")], 0, 10)

    def test_allowed_tables(self) -> None:
        build_select("orders", None, [], 0, 10, allowed_tables={"orders"})
        with pytest.raises(FieldNotAllowedError, match="users"):
            build_select("users", None, [], 0, 10, allowed_tables={"orders"})
        with pytest.raises(FieldNotAllowedError):
            build_count("users", None, allowed_tables={"orders"})

    def test_meili_allowlist_covers_filter_and_sort(self) -> None:
        with pytest.raises(FieldNotAllowedError):
            build_filter_expr(self.FILTER, allowed_columns={"name"})
        with pytest.raises(FieldNotAllowedError):
            build_sort([SortDescriptor(field="hidden", dir="desc")], allowed_columns={"name"})
        with pytest.raises(FieldNotAllowedError):
            build_search_params(self.FILTER, [], 0, 10, allowed_columns={"name"})
        assert build_search_params(None, [SortDescriptor(field="name", dir="asc")], 0, 10, allowed_columns={"name"})[
            "sort"
        ] == ["name:asc"]


class TestTableName:
    @pytest.mark.parametrize("table", ["x.y.z.w", "t--x", "t -- x", "t /* c */"])
    def test_suspicious_table_names_are_rejected(self, table: str) -> None:
        with pytest.raises(ValueError, match="invalid table name"):
            build_select(table, None, [], 0, 10)

    @pytest.mark.parametrize("table", ["t", "s.t", "db.s.t", '"Order Details"'])
    def test_ordinary_table_names_are_accepted(self, table: str) -> None:
        build_select(table, None, [], 0, 10)
        build_count(table, None)

    def test_table_is_parsed_in_the_target_dialect(self) -> None:
        sql, _ = build_select("[dbo].[Order Details]", None, [], 0, 10, dialect="tsql")
        assert sql.startswith("SELECT * FROM [dbo].[Order Details]")
        sql, _ = build_count("`db`.`orders`", None, dialect="mysql")
        assert sql.endswith("FROM `db`.`orders`")

    def test_unparseable_table_is_a_valueerror(self) -> None:
        with pytest.raises(ValueError, match="invalid table name"):
            build_select("a..", None, [], 0, 10)

    def test_injection_attempt_in_a_table_is_quoted_not_executed(self) -> None:
        sql, _ = build_select("t; DROP TABLE x", None, [], 0, 10)
        assert sql.startswith('SELECT * FROM "t; DROP TABLE x"')

    def test_hostile_field_names_are_quoted(self) -> None:
        f = FilterDescriptor(field='a" OR 1=1 --', operator="isNull")
        sql, _ = build_select("t", f, [], 0, 10)
        assert 'WHERE "a"" OR 1=1 --" IS NULL' in sql
