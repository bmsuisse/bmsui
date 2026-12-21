import type { SortKey } from "../filter/evaluate";
import { compareSortKeys, compileFilter, getPathValue, makeSortKey } from "../filter/evaluate";
import type { GridState, SortDescriptor } from "../filter/types";
import { fieldKey } from "../filter/types";

/**
 * Multi-column sort: earlier entries in `sort` take priority; nulls always sort last.
 * Values are resolved and normalized once per row and field (not per comparison),
 * then a stable index sort orders the rows; `compareSortKeys` keeps `compareValues`' semantics.
 */
function sortRows<TRow>(rows: readonly TRow[], sort: readonly SortDescriptor[]): TRow[] {
  const segmentsByField = sort.map(({ field }) => fieldKey(field).split("."));
  // Built on first comparison of a row (not up front); `compareSortKeys` in turn
  // normalizes a value only when a comparison needs it.
  const keysByField: (SortKey | null | undefined)[][] = sort.map(() => new Array(rows.length));
  const keyOf = (f: number, i: number): SortKey | null => {
    const cached = keysByField[f]![i];
    if (cached !== undefined) return cached;
    const value = getPathValue(rows[i], segmentsByField[f]!);
    const key = value === null || value === undefined ? null : makeSortKey(value);
    keysByField[f]![i] = key;
    return key;
  };
  const order = Array.from(rows, (_, i) => i);
  order.sort((i, j) => {
    for (let f = 0; f < sort.length; f++) {
      const a = keyOf(f, i);
      const b = keyOf(f, j);
      if (a === null) {
        if (b === null) continue;
        return 1;
      }
      if (b === null) return -1;
      const cmp = compareSortKeys(a, b) ?? 0;
      if (cmp !== 0) return sort[f]!.dir === "asc" ? cmp : -cmp;
    }
    return 0;
  });
  return order.map((i) => rows[i]!);
}

export interface ClientProcessingResult<TRow> {
  rows: TRow[];
  rowCount: number;
}

/**
 * Applies a `GridState` to an in-memory row array: filter (via
 * `evaluateFilter`, matching sql.py/meili.py semantics), then multi-column
 * sort, then pagination. This is the entire implementation of `"client"`
 * DataSource mode — `"server"` mode skips this and trusts the caller.
 */
export function processClientData<TRow>(
  data: readonly TRow[],
  state: GridState,
): ClientProcessingResult<TRow> {
  const matchesFilter = state.filter ? compileFilter<TRow>(state.filter) : undefined;
  const filtered = matchesFilter ? data.filter(matchesFilter) : data;
  const sorted = state.sort.length > 0 ? sortRows(filtered, state.sort) : filtered;
  const start = state.page * state.pageSize;
  const rows = sorted.slice(start, start + state.pageSize);
  return { rows, rowCount: sorted.length };
}
