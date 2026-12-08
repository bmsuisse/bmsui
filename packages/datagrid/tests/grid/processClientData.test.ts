import { describe, expect, it } from "vitest";
import { compareValues, evaluateFilter, getFieldValue } from "../../src/filter/evaluate";
import type { GridState, SortDescriptor } from "../../src/filter/types";
import { processClientData } from "../../src/grid/processClientData";

/** The sort implementation as it was before the precomputed-key rewrite; the oracle for the differential test. */
function referenceProcess<TRow>(data: readonly TRow[], state: GridState) {
  const comparator = (a: TRow, b: TRow) => {
    for (const { field, dir } of state.sort) {
      const av = getFieldValue(a, field);
      const bv = getFieldValue(b, field);
      const aNull = av === null || av === undefined;
      const bNull = bv === null || bv === undefined;
      if (aNull && bNull) continue;
      if (aNull) return 1;
      if (bNull) return -1;
      const cmp = compareValues(av, bv) ?? 0;
      if (cmp !== 0) return dir === "asc" ? cmp : -cmp;
    }
    return 0;
  };
  const filtered = state.filter ? data.filter((row) => evaluateFilter(row, state.filter)) : data;
  const sorted = state.sort.length > 0 ? [...filtered].sort(comparator) : filtered;
  const start = state.page * state.pageSize;
  return { rows: sorted.slice(start, start + state.pageSize), rowCount: sorted.length };
}

function state(sort: SortDescriptor[], extra: Partial<GridState> = {}): GridState {
  return { filter: null, sort, page: 0, pageSize: 1000, ...extra };
}

interface Row {
  id: number;
  v?: unknown;
  w?: unknown;
  nested?: { x?: unknown } | null;
}
const ids = (rows: Row[]) => rows.map((r) => r.id);

describe("processClientData sorting", () => {
  it("returns the input order when there is no sort", () => {
    const data: Row[] = [{ id: 2 }, { id: 1 }];
    expect(processClientData(data, state([])).rows).toEqual(data);
  });

  it("sorts numbers ascending and descending", () => {
    const data: Row[] = [{ id: 1, v: 3 }, { id: 2, v: 1 }, { id: 3, v: 2 }];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([2, 3, 1]);
    expect(ids(processClientData(data, state([{ field: "v", dir: "desc" }])).rows)).toEqual([1, 3, 2]);
  });

  it("puts null and undefined (and missing fields) last for both directions", () => {
    const data: Row[] = [{ id: 1 }, { id: 2, v: 5 }, { id: 3, v: null }, { id: 4, v: 1 }];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([4, 2, 1, 3]);
    expect(ids(processClientData(data, state([{ field: "v", dir: "desc" }])).rows)).toEqual([2, 4, 1, 3]);
  });

  it("compares numeric strings numerically, not lexicographically", () => {
    const data: Row[] = [{ id: 1, v: "10" }, { id: 2, v: "9" }, { id: 3, v: 100 }, { id: 4, v: " 8 " }];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([4, 2, 1, 3]);
  });

  it("falls back to code-unit string comparison when a side is not numeric (case sensitive, no locale)", () => {
    const data: Row[] = [{ id: 1, v: "b" }, { id: 2, v: "B" }, { id: 3, v: "a" }, { id: 4, v: "ä" }, { id: 5, v: "" }];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([5, 2, 3, 1, 4]);
  });

  it("orders booleans as 0/1", () => {
    const data: Row[] = [{ id: 1, v: true }, { id: 2, v: false }, { id: 3, v: true }];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([2, 1, 3]);
  });

  it("sorts ISO date strings chronologically and Date instances against strings", () => {
    const data: Row[] = [
      { id: 1, v: "2024-03-01" },
      { id: 2, v: new Date("2024-01-01T00:00:00") },
      { id: 3, v: "2023-12-31T23:59:59" },
    ];
    expect(ids(processClientData(data, state([{ field: "v", dir: "asc" }])).rows)).toEqual([3, 2, 1]);
  });

  it("keeps stable order for ties and for incomparable values", () => {
    const data: Row[] = [
      { id: 1, v: 1 },
      { id: 2, v: 1 },
      { id: 3, v: new Date("nope") },
      { id: 4, v: 1 },
    ];
    expect(ids(processClientData(data, state([{ field: "v", dir: "desc" }])).rows)).toEqual(
      ids(referenceProcess(data, state([{ field: "v", dir: "desc" }])).rows),
    );
  });

  it("applies multi-column sort in priority order with per-field direction", () => {
    const data: Row[] = [
      { id: 1, v: "a", w: 1 },
      { id: 2, v: "b", w: 2 },
      { id: 3, v: "a", w: 3 },
      { id: 4, v: "b", w: null },
      { id: 5, v: null, w: 0 },
    ];
    const s = state([
      { field: "v", dir: "asc" },
      { field: "w", dir: "desc" },
    ]);
    expect(ids(processClientData(data, s).rows)).toEqual([3, 1, 2, 4, 5]);
  });

  it("resolves dotted (nested) field paths and treats a literal dotted key as nested", () => {
    const data: Row[] = [{ id: 1, nested: { x: 2 } }, { id: 2, nested: null }, { id: 3, nested: { x: 1 } }];
    expect(ids(processClientData(data, state([{ field: "nested.x", dir: "asc" }])).rows)).toEqual([3, 1, 2]);
    const literal = [{ id: 1, "a.b": 1, a: { b: 3 } }, { id: 2, "a.b": 9, a: { b: 2 } }];
    expect(processClientData(literal, state([{ field: "a.b", dir: "asc" }])).rows.map((r) => r.id)).toEqual([2, 1]);
  });

  it("filters, then sorts, then paginates, and reports the filtered count", () => {
    const data: Row[] = Array.from({ length: 25 }, (_, i) => ({ id: i, v: 24 - i }));
    const s = state([{ field: "v", dir: "asc" }], {
      filter: { logic: "and", filters: [{ field: "v", operator: "gte", value: 5 }] },
      page: 1,
      pageSize: 10,
    });
    const out = processClientData(data, s);
    expect(out.rowCount).toBe(20);
    expect(out.rows.map((r) => r.v)).toEqual([15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  });

  it("never normalizes a secondary value the comparator would not have looked at", () => {
    const opaque = () => Object.create(null) as unknown;
    const data: Row[] = [{ id: 1, v: 1, w: opaque() }, { id: 2, v: 2, w: opaque() }];
    const s = state([{ field: "v", dir: "desc" }, { field: "w", dir: "asc" }]);
    expect(ids(processClientData(data, s).rows)).toEqual([2, 1]);
  });

  it("handles values that cannot be stringified like the old comparator (null or Date on the other side)", () => {
    const opaque = () => Object.create(null) as unknown;
    const data: Row[] = [{ id: 1, v: opaque() }, { id: 2, v: null }, { id: 3, v: new Date(2024, 0, 1) }, { id: 4, v: opaque() }];
    const s = state([{ field: "v", dir: "asc" }]);
    expect(ids(processClientData(data, s).rows)).toEqual(ids(referenceProcess(data, s).rows));
  });

  it("does not mutate the input array", () => {
    const data: Row[] = [{ id: 1, v: 2 }, { id: 2, v: 1 }];
    const copy = [...data];
    processClientData(data, state([{ field: "v", dir: "asc" }]));
    expect(data).toEqual(copy);
  });
});

describe("processClientData sort: randomised differential against the previous implementation", () => {
  function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 2 ** 32;
    };
  }
  const POOL = (r: () => number): unknown => {
    const pick = Math.floor(r() * 24);
    switch (pick) {
      case 0: return null;
      case 1: return undefined;
      case 2: return Math.floor(r() * 20) - 10;
      case 3: return (r() * 200 - 100).toFixed(2);
      case 4: return String(Math.floor(r() * 20));
      case 5: return " " + Math.floor(r() * 20) + " ";
      case 6: return "";
      case 7: return "   ";
      case 8: return "abc".charAt(Math.floor(r() * 3)) + "AbC".charAt(Math.floor(r() * 3));
      case 9: return "ä";
      case 10: return r() < 0.5;
      case 11: return new Date(2024, 0, 1 + Math.floor(r() * 5));
      case 12: return new Date(NaN);
      case 13: return `2024-01-0${1 + Math.floor(r() * 5)}`;
      case 14: return `2024-01-0${1 + Math.floor(r() * 5)}T10:00:00`;
      case 15: return NaN;
      case 16: return Infinity;
      case 17: return -Infinity;
      case 18: return "1e3";
      case 19: return "0x10";
      case 20: return 0;
      case 21: return -0;
      case 22: return [1, 2];
      default: return { a: 1 };
    }
  };

  it("matches for 300 random datasets and sort specs (mixed null/number/string/date data)", () => {
    const r = rng(12345);
    for (let iter = 0; iter < 300; iter++) {
      const n = 1 + Math.floor(r() * 60);
      const data: Row[] = Array.from({ length: n }, (_, id) => ({
        id,
        v: POOL(r),
        w: POOL(r),
        nested: r() < 0.2 ? null : { x: POOL(r) },
      }));
      const fields = ["v", "w", "nested.x"];
      const sort: SortDescriptor[] = [];
      const count = 1 + Math.floor(r() * 3);
      for (let k = 0; k < count; k++) {
        sort.push({ field: fields[Math.floor(r() * fields.length)]!, dir: r() < 0.5 ? "asc" : "desc" });
      }
      const s = state(sort, { page: r() < 0.3 ? 1 : 0, pageSize: r() < 0.3 ? 7 : 1000 });
      const got = processClientData(data, s);
      const want = referenceProcess(data, s);
      expect(got.rowCount).toBe(want.rowCount);
      expect(ids(got.rows as Row[])).toEqual(ids(want.rows as Row[]));
    }
  });

  it("matches on single-type columns (numbers, numeric strings, text, ISO dates) with many ties", () => {
    const r = rng(777);
    const gens: Array<() => unknown> = [
      () => (r() < 0.1 ? null : Math.floor(r() * 10)),
      () => (r() < 0.1 ? undefined : String(Math.floor(r() * 10))),
      () => ["x", "y", "X", "z", ""][Math.floor(r() * 5)],
      () => `2024-0${1 + Math.floor(r() * 3)}-1${Math.floor(r() * 3)}`,
    ];
    for (const gen of gens) {
      const data: Row[] = Array.from({ length: 500 }, (_, id) => ({ id, v: gen(), w: gen() }));
      for (const dir of ["asc", "desc"] as const) {
        const s = state([{ field: "v", dir }, { field: "w", dir: "asc" }]);
        expect(ids(processClientData(data, s).rows as Row[])).toEqual(ids(referenceProcess(data, s).rows as Row[]));
      }
    }
  });
});
