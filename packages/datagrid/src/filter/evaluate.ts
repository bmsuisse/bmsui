/**
 * Client-mode filter evaluator. This is the `"client"` DataSource's answer to
 * `sql.py`'s `build_select`/`build_count` and `meili.py`'s
 * `build_filter_expr` — same contract (CompositeFilterDescriptor /
 * FilterDescriptor), same operator semantics, applied in-memory instead of
 * pushed down to a query engine.
 *
 * The operator semantics implemented here MUST stay identical to the Python
 * side (see bmsdna/datagrid/sql.py and bmsdna/datagrid/meili.py) — that's the
 * whole point of "client" and "server" DataSource modes being interchangeable
 * from the caller's perspective. Key semantics, spelled out because they're
 * easy to get subtly wrong:
 *   - `contains`/`startsWith`/`endsWith` are case-sensitive unless `ignoreCase`.
 *   - `between` is inclusive on both ends.
 *   - `isNull`/`isNotNull` treat both `null` and `undefined` as "null".
 *   - `isEmpty`/`isNotEmpty` treat `null`/`undefined`/`""`/`[]` as "empty".
 *   - Every operator (including `eq`/`in`/`neq`/`notIn`/`doesNotContain`) is
 *     false against a `null`/`undefined` row value, except the explicitly
 *     null-aware operators themselves. This mirrors SQL's three-valued logic
 *     collapsed into a WHERE clause: a comparison against NULL is UNKNOWN,
 *     which always excludes the row — including for negated comparisons
 *     like `<> `/`NOT IN`/`NOT LIKE`, which is easy to get backwards.
 */
import type { CompositeFilterDescriptor, FilterDescriptor } from "./types";
import { fieldKey, isCompositeFilterDescriptor } from "./types";

const ISO_DATE_RE =
  /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?|(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])?)(?:[T ](\d{2}):?(\d{2})(?::?(\d{2})(?:[.,](\d+))?)?(Z|([+-])(\d{2})(?::?(\d{2}))?)?)?$/i;

/**
 * Minimal strict ISO 8601 parser matching the subset of `date-fns/parseISO`
 * semantics needed here: date-only and timezone-less datetimes resolve in
 * *local* time, while `Z` or `±HH(:mm)` offsets resolve in UTC. Returns `null`
 * for malformed strings or calendar rollovers (e.g. `2024-02-30`).
 */
function parseIsoDateMs(value: string): number | null {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2] ?? m[4]);
  const day = m[3] || m[5] ? Number(m[3] ?? m[5]) : 1;
  const check = new Date(0);
  check.setUTCFullYear(year, month - 1, day);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  const hasTime = m[6] !== undefined;
  const hour = hasTime ? Number(m[6]) : 0;
  const minute = hasTime ? Number(m[7]) : 0;
  const second = m[8] ? Number(m[8]) : 0;
  const ms = m[9] ? Number(m[9].slice(0, 3).padEnd(3, "0")) : 0;
  if (hour === 24 ? minute !== 0 || second !== 0 || ms !== 0 : hour > 24 || minute > 59 || second > 59) {
    return null;
  }
  if (m[10]) {
    let offsetMs = 0;
    if (m[11]) {
      const oh = Number(m[12]);
      const om = m[13] ? Number(m[13]) : 0;
      if (oh > 23 || om > 59) return null;
      offsetMs = (m[11] === "+" ? 1 : -1) * (oh * 60 + om) * 60_000;
    }
    const utc = new Date(0);
    utc.setUTCFullYear(year, month - 1, day);
    utc.setUTCHours(hour, minute, second, ms);
    return utc.getTime() - offsetMs;
  }
  const local = new Date(0);
  local.setFullYear(year, month - 1, day);
  local.setHours(hour, minute, second, ms);
  return Number.isNaN(local.getTime()) ? null : local.getTime();
}

/**
 * Resolves a (possibly pre-qualified/nested) field path against a row.
 * Exported for reuse by <DataGrid>'s client-mode sort comparator, which
 * needs the exact same field resolution the filter evaluator uses.
 */
export function getFieldValue(row: unknown, field: string | string[]): unknown {
  return getPathValue(row, fieldKey(field).split("."));
}

/** `getFieldValue` for a path already split into segments, so a hot loop splits it once. */
export function getPathValue(row: unknown, segments: readonly string[]): unknown {
  let current: unknown = row;
  for (const segment of segments) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

function isNullish(value: unknown): boolean {
  return value === null || value === undefined;
}

function isEmptyValue(value: unknown): boolean {
  if (isNullish(value)) return true;
  if (typeof value === "string") return value.length === 0;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Converts a Date, or a string/number parseable as one, to epoch milliseconds.
 *
 * Strings go through date-fns's `parseISO` rather than the bare `new
 * Date(value)` constructor: a `"YYYY-MM-DD"` string is parsed by the JS spec
 * as UTC midnight, not local midnight, but `DateRangeFilter` always
 * serializes date-only bounds in *local* time (via date-fns `format`) — so
 * naively parsing one back with `new Date(value)` would shift it by the
 * local UTC offset (e.g. a "Today" filter bound of `"2024-06-15"` would
 * parse to 2024-06-14T20:00 local in a timezone behind UTC, excluding rows
 * that are actually on the 15th). `parseISO` treats a date-only string as
 * local midnight, matching how it was serialized — the same fix
 * `DateRangeFilter`'s own `parseBound` applies for that widget's *display*,
 * shared here via the same date-fns function instead of a second hand-rolled
 * copy of the "append a local-time marker" logic.
 */
function toEpochMs(value: unknown): number | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") return parseIsoDateMs(value);
  return null;
}

/** A string is "numeric" if it round-trips through Number() to a finite value (and isn't blank/whitespace). */
function asFiniteNumber(value: number | string): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Normalizes a non-Date value to something orderable: a number or a string. */
function normalizeForCompare(value: unknown): number | string | null {
  if (isNullish(value)) return null;
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? 1 : 0;
  return String(value);
}

/**
 * Orders two values. Returns null when either side is nullish, or can't be
 * compared at all (callers treat that as "the comparison doesn't hold").
 *
 * When either side is an actual `Date` instance, both sides are parsed as
 * dates and compared chronologically (via epoch ms) — comparing a `Date` to
 * an ISO string by normalizing the `Date` to a number would compare a
 * stringified epoch-ms number against the ISO string lexicographically,
 * which is nonsensical. When neither side is a `Date`, ISO 8601 date/
 * datetime strings already sort correctly under plain string comparison, so
 * no date parsing is needed (or safe to assume) there. If exactly one side
 * normalizes to a number, the other is still tried as a numeric string (e.g.
 * a row value that arrived as `"9"` via JSON/CSV/query-string, compared
 * against a NumberRangeFilter's literal `10`) — without this, `"9" > "10"`
 * lexicographically, inverting every gt/lt/gte/lte/between verdict for a
 * column whose values aren't consistently typed.
 *
 * Exported for reuse by <DataGrid>'s client-mode sort comparator.
 */
export function compareValues(a: unknown, b: unknown): number | null {
  if (a instanceof Date || b instanceof Date) {
    const ta = toEpochMs(a);
    const tb = toEpochMs(b);
    return ta === null || tb === null ? null : ta - tb;
  }
  const na = normalizeForCompare(a);
  const nb = normalizeForCompare(b);
  if (na === null || nb === null) return null;
  const numA = asFiniteNumber(na);
  const numB = asFiniteNumber(nb);
  if (numA !== null && numB !== null) return numA - numB;
  const sa = String(na);
  const sb = String(nb);
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

/**
 * `compareValues`' per-value work (type normalization, numeric-string parsing)
 * done at most once per value instead of once per comparison, so sorting n rows
 * costs n key builds plus n log n cheap comparisons. Each step runs only when a
 * comparison first needs it (a value is never stringified when `compareValues`
 * would not have looked at it). `compareSortKeys(makeSortKey(a), makeSortKey(b))`
 * is exactly `compareValues(a, b)` for non-nullish a and b.
 */
export interface SortKey {
  readonly value: unknown;
  readonly isDate: boolean;
  /** Set by `prepareOrderable`: `normalizeForCompare(value)`; not used for a Date. */
  norm: number | string | null;
  /** `asFiniteNumber(norm)`. */
  num: number | null;
  /** `String(norm)`; computed on first need for a numeric `norm`. */
  str: string | undefined;
  orderable: boolean;
  /** `toEpochMs(value)`; undefined until first needed (parsing a date string is costly). */
  epoch: number | null | undefined;
}

/** Builds the `SortKey` of a non-nullish value. */
export function makeSortKey(value: unknown): SortKey {
  return {
    value,
    isDate: value instanceof Date,
    norm: null,
    num: null,
    str: undefined,
    orderable: false,
    epoch: undefined,
  };
}

function epochOf(key: SortKey): number | null {
  if (key.epoch === undefined) key.epoch = toEpochMs(key.value);
  return key.epoch;
}

function prepareOrderable(key: SortKey): void {
  if (key.orderable) return;
  const norm = normalizeForCompare(key.value);
  key.norm = norm;
  key.num = norm === null ? null : asFiniteNumber(norm);
  key.str = typeof norm === "string" ? norm : undefined;
  key.orderable = true;
}

/** Same result as `compareValues` on the values the keys were built from. */
export function compareSortKeys(a: SortKey, b: SortKey): number | null {
  if (a.isDate || b.isDate) {
    const ta = epochOf(a);
    const tb = epochOf(b);
    return ta === null || tb === null ? null : ta - tb;
  }
  prepareOrderable(a);
  prepareOrderable(b);
  if (a.norm === null || b.norm === null) return null;
  if (a.num !== null && b.num !== null) return a.num - b.num;
  const sa = (a.str ??= String(a.norm));
  const sb = (b.str ??= String(b.norm));
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

function valuesEqual(rowValue: unknown, target: unknown, ignoreCase: boolean | undefined): boolean {
  if (ignoreCase && typeof rowValue === "string" && typeof target === "string") {
    return rowValue.toLowerCase() === target.toLowerCase();
  }
  if (rowValue === target) return true;
  // Falls back to the same numeric-string/Date coercion compareValues uses
  // for gt/lt/between — without this, a row value that arrived as the
  // string "9" would fail eq/in against the number 9 (`"9" === 9` is
  // false) while correctly satisfying gt/lt against the same pair, an
  // inconsistency between operators that are supposed to agree.
  return compareValues(rowValue, target) === 0;
}

function stringMatch(
  rowValue: unknown,
  needle: unknown,
  ignoreCase: boolean | undefined,
  test: (haystack: string, needle: string) => boolean,
): boolean {
  if (typeof rowValue !== "string" || typeof needle !== "string") return false;
  const haystack = ignoreCase ? rowValue.toLowerCase() : rowValue;
  const target = ignoreCase ? needle.toLowerCase() : needle;
  return test(haystack, target);
}

function isTwoElementArray(value: unknown): value is [unknown, unknown] {
  return Array.isArray(value) && value.length === 2;
}

function evaluateLeaf<TRow>(row: TRow, filter: FilterDescriptor): boolean {
  const rowValue = getFieldValue(row, filter.field);
  const { operator, value, ignoreCase } = filter;

  switch (operator) {
    case "isNull":
      return isNullish(rowValue);
    case "isNotNull":
      return !isNullish(rowValue);
    case "isEmpty":
      return isEmptyValue(rowValue);
    case "isNotEmpty":
      return !isEmptyValue(rowValue);

    case "eq":
      return !isNullish(rowValue) && valuesEqual(rowValue, value, ignoreCase);
    case "neq":
      return !isNullish(rowValue) && !valuesEqual(rowValue, value, ignoreCase);

    case "lt":
    case "lte":
    case "gt":
    case "gte": {
      const cmp = compareValues(rowValue, value);
      if (cmp === null) return false;
      if (operator === "lt") return cmp < 0;
      if (operator === "lte") return cmp <= 0;
      if (operator === "gt") return cmp > 0;
      return cmp >= 0;
    }

    case "between": {
      if (isNullish(rowValue) || !isTwoElementArray(value)) return false;
      const [boundA, boundB] = value;
      const cmpA = compareValues(rowValue, boundA);
      const cmpB = compareValues(rowValue, boundB);
      if (cmpA === null || cmpB === null) return false;
      // Order-independent on purpose: a hand-built or saved FilterDescriptor
      // (anything other than NumberRangeFilter's own guarded emit path) may
      // carry its bounds as [larger, smaller]; treating that as "matches
      // nothing" rather than as the equivalent valid range is a real, easy
      // mistake to make (see NumberRangeFilter's descriptorFor for the UI
      // widget's side of this same guard).
      return (cmpA >= 0 && cmpB <= 0) || (cmpA <= 0 && cmpB >= 0);
    }

    case "in":
      return (
        !isNullish(rowValue) &&
        Array.isArray(value) &&
        value.some((candidate) => valuesEqual(rowValue, candidate, ignoreCase))
      );
    case "notIn":
      return (
        !isNullish(rowValue) &&
        Array.isArray(value) &&
        !value.some((candidate) => valuesEqual(rowValue, candidate, ignoreCase))
      );

    case "contains":
      return stringMatch(rowValue, value, ignoreCase, (h, n) => h.includes(n));
    case "doesNotContain":
      return !isNullish(rowValue) && !stringMatch(rowValue, value, ignoreCase, (h, n) => h.includes(n));
    case "startsWith":
      return stringMatch(rowValue, value, ignoreCase, (h, n) => h.startsWith(n));
    case "endsWith":
      return stringMatch(rowValue, value, ignoreCase, (h, n) => h.endsWith(n));
  }
}

function compareWithBound(rowValue: unknown, bound: SortKey): number | null {
  if (bound.isDate || rowValue instanceof Date) {
    const ta = toEpochMs(rowValue);
    const tb = epochOf(bound);
    return ta === null || tb === null ? null : ta - tb;
  }
  const na = normalizeForCompare(rowValue);
  prepareOrderable(bound);
  if (na === null || bound.norm === null) return null;
  const numA = asFiniteNumber(na);
  if (numA !== null && bound.num !== null) return numA - bound.num;
  const sa = String(na);
  const sb = (bound.str ??= String(bound.norm));
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

function compileLeaf<TRow>(filter: FilterDescriptor): (row: TRow) => boolean {
  const segments = fieldKey(filter.field).split(".");
  const { operator, value, ignoreCase } = filter;

  switch (operator) {
    case "isNull":
      return (row) => isNullish(getPathValue(row, segments));
    case "isNotNull":
      return (row) => !isNullish(getPathValue(row, segments));
    case "isEmpty":
      return (row) => isEmptyValue(getPathValue(row, segments));
    case "isNotEmpty":
      return (row) => !isEmptyValue(getPathValue(row, segments));

    case "eq":
    case "neq": {
      const targetLower = ignoreCase && typeof value === "string" ? value.toLowerCase() : undefined;
      const boundKey = makeSortKey(value);
      const match = (rowValue: unknown): boolean => {
        if (targetLower !== undefined && typeof rowValue === "string") {
          return rowValue.toLowerCase() === targetLower;
        }
        if (rowValue === value) return true;
        return compareWithBound(rowValue, boundKey) === 0;
      };
      return operator === "eq"
        ? (row) => {
            const rowValue = getPathValue(row, segments);
            return !isNullish(rowValue) && match(rowValue);
          }
        : (row) => {
            const rowValue = getPathValue(row, segments);
            return !isNullish(rowValue) && !match(rowValue);
          };
    }

    case "lt":
    case "lte":
    case "gt":
    case "gte": {
      const boundKey = makeSortKey(value);
      if (operator === "lt") {
        return (row) => {
          const cmp = compareWithBound(getPathValue(row, segments), boundKey);
          return cmp !== null && cmp < 0;
        };
      }
      if (operator === "lte") {
        return (row) => {
          const cmp = compareWithBound(getPathValue(row, segments), boundKey);
          return cmp !== null && cmp <= 0;
        };
      }
      if (operator === "gt") {
        return (row) => {
          const cmp = compareWithBound(getPathValue(row, segments), boundKey);
          return cmp !== null && cmp > 0;
        };
      }
      return (row) => {
        const cmp = compareWithBound(getPathValue(row, segments), boundKey);
        return cmp !== null && cmp >= 0;
      };
    }

    case "between": {
      if (!isTwoElementArray(value)) return () => false;
      const boundA = makeSortKey(value[0]);
      const boundB = makeSortKey(value[1]);
      return (row) => {
        const rowValue = getPathValue(row, segments);
        if (isNullish(rowValue)) return false;
        const cmpA = compareWithBound(rowValue, boundA);
        if (cmpA === null) return false;
        const cmpB = compareWithBound(rowValue, boundB);
        if (cmpB === null) return false;
        return (cmpA >= 0 && cmpB <= 0) || (cmpA <= 0 && cmpB >= 0);
      };
    }

    case "in":
    case "notIn": {
      if (!Array.isArray(value)) {
        return () => false;
      }
      if (value.length === 0) {
        return operator === "in" ? () => false : (row) => !isNullish(getPathValue(row, segments));
      }
      const hasDate = value.some((candidate) => candidate instanceof Date);
      const exactSet = !ignoreCase && !hasDate ? new Set<unknown>(value) : undefined;
      const lowerStringSet =
        ignoreCase && !hasDate
          ? new Set(value.filter((candidate): candidate is string => typeof candidate === "string").map((c) => c.toLowerCase()))
          : undefined;
      const allStrings = !value.some((candidate) => typeof candidate !== "string");
      const allFiniteNumbers = value.every((candidate) => typeof candidate === "number" && Number.isFinite(candidate));
      const finiteNumSet = allFiniteNumbers ? new Set<number>(value as number[]) : undefined;
      const anyNumericCandidate = value.some(
        (candidate) =>
          typeof candidate === "number" ||
          typeof candidate === "boolean" ||
          (typeof candidate === "string" && asFiniteNumber(candidate) !== null),
      );
      const match = (rowValue: unknown): boolean => {
        if (finiteNumSet && typeof rowValue === "number" && Number.isFinite(rowValue)) {
          return finiteNumSet.has(rowValue);
        }
        if (!(rowValue instanceof Date)) {
          if (exactSet?.has(rowValue)) return true;
          if (lowerStringSet && typeof rowValue === "string" && lowerStringSet.has(rowValue.toLowerCase())) {
            return true;
          }
          if (!hasDate && allStrings && !anyNumericCandidate && typeof rowValue === "string" && asFiniteNumber(rowValue) === null) {
            return false;
          }
        }
        return value.some((candidate) => valuesEqual(rowValue, candidate, ignoreCase));
      };
      return operator === "in"
        ? (row) => {
            const rowValue = getPathValue(row, segments);
            return !isNullish(rowValue) && match(rowValue);
          }
        : (row) => {
            const rowValue = getPathValue(row, segments);
            return !isNullish(rowValue) && !match(rowValue);
          };
    }

    case "contains": {
      if (typeof value !== "string") return () => false;
      const needle = ignoreCase ? value.toLowerCase() : value;
      return (row) => {
        const rowValue = getPathValue(row, segments);
        if (typeof rowValue !== "string") return false;
        return (ignoreCase ? rowValue.toLowerCase() : rowValue).includes(needle);
      };
    }
    case "doesNotContain": {
      if (typeof value !== "string") return (row) => !isNullish(getPathValue(row, segments));
      const needle = ignoreCase ? value.toLowerCase() : value;
      return (row) => {
        const rowValue = getPathValue(row, segments);
        if (isNullish(rowValue)) return false;
        if (typeof rowValue !== "string") return true;
        return !(ignoreCase ? rowValue.toLowerCase() : rowValue).includes(needle);
      };
    }
    case "startsWith": {
      if (typeof value !== "string") return () => false;
      const needle = ignoreCase ? value.toLowerCase() : value;
      return (row) => {
        const rowValue = getPathValue(row, segments);
        if (typeof rowValue !== "string") return false;
        return (ignoreCase ? rowValue.toLowerCase() : rowValue).startsWith(needle);
      };
    }
    case "endsWith": {
      if (typeof value !== "string") return () => false;
      const needle = ignoreCase ? value.toLowerCase() : value;
      return (row) => {
        const rowValue = getPathValue(row, segments);
        if (typeof rowValue !== "string") return false;
        return (ignoreCase ? rowValue.toLowerCase() : rowValue).endsWith(needle);
      };
    }
  }
}

/**
 * Compiles a filter tree once into a row predicate so hot loops avoid
 * re-splitting field paths, lowercasing needles, and scanning `in`/`notIn`
 * arrays on every row. Internal helper — not re-exported from `src/index.ts`.
 */
export function compileFilter<TRow>(
  filter: CompositeFilterDescriptor | FilterDescriptor | null | undefined,
): (row: TRow) => boolean {
  if (!filter) return () => true;
  if (isCompositeFilterDescriptor(filter)) {
    const children = filter.filters.map((child) => compileFilter<TRow>(child));
    if (filter.logic === "and") {
      if (children.length === 0) return () => true;
      return (row) => {
        for (let i = 0; i < children.length; i++) {
          if (!children[i]!(row)) return false;
        }
        return true;
      };
    }
    if (children.length === 0) return () => false;
    return (row) => {
      for (let i = 0; i < children.length; i++) {
        if (children[i]!(row)) return true;
      }
      return false;
    };
  }
  return compileLeaf<TRow>(filter);
}

/**
 * Evaluates a filter tree (leaf or composite, or `null`/`undefined` for "no
 * filter") against a single row. Used by `<DataGrid>` in `"client"` mode;
 * `"server"` mode never calls this — it trusts the caller already applied
 * the equivalent filter server-side.
 */
export function evaluateFilter<TRow>(
  row: TRow,
  filter: CompositeFilterDescriptor | FilterDescriptor | null | undefined,
): boolean {
  if (!filter) return true;
  if (isCompositeFilterDescriptor(filter)) {
    return filter.logic === "and"
      ? filter.filters.every((child) => evaluateFilter(row, child))
      : filter.filters.some((child) => evaluateFilter(row, child));
  }
  return evaluateLeaf(row, filter);
}
