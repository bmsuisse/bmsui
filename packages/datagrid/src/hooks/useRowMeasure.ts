import type { Virtualizer } from "@tanstack/react-virtual";
import { useCallback, useRef } from "react";

/** Row height assumed for rows not measured yet, until the first real row has been measured. */
const FALLBACK_ROW_HEIGHT = 40;
/** Rows measured before the estimate is taken from them. */
const SEED_SAMPLES = 5;

/**
 * The virtualizer's row-height estimate: an explicit `estimatedRowHeight` wins, otherwise the median
 * height of the first few plain rows that were measured (so a newly mounted row is already the right size and
 * doesn't trigger a second commit), otherwise `FALLBACK_ROW_HEIGHT`.
 */
export function useRowHeightEstimate(fixedHeight: number | undefined): {
  estimateSize: () => number;
  /** Learns the estimate from a mounted plain row; a no-op once known or when a fixed height was given. */
  seedFromRow: (el: Element) => void;
} {
  const seedRef = useRef<number | undefined>(undefined);
  const samplesRef = useRef<number[]>([]);
  const estimateSize = useCallback(() => fixedHeight ?? seedRef.current ?? FALLBACK_ROW_HEIGHT, [fixedHeight]);
  const seedFromRow = useCallback(
    (el: Element): void => {
      // The first row of a border-collapsed table is measured half a border shorter than the rest.
      if (fixedHeight !== undefined || seedRef.current !== undefined || el.getAttribute("data-index") === "0") return;
      const height = el.getBoundingClientRect().height;
      if (height <= 0) return;
      // The median of a few rows, so one unusually tall row (an error, a wrapped cell) doesn't set the estimate.
      const samples = samplesRef.current;
      samples.push(height);
      if (samples.length >= SEED_SAMPLES) seedRef.current = [...samples].sort((a, b) => a - b)[samples.length >> 1];
    },
    [fixedHeight],
  );
  return { estimateSize, seedFromRow };
}

/**
 * A `ref` callback that registers a row with the virtualizer. Its identity only changes with
 * `remeasureKey` (the rendered item list), not on every render: an inline arrow would detach and
 * re-attach every mounted row on every scroll commit, while a changed list (sort, filter, group
 * toggle) has to re-measure because the cached sizes are keyed by index.
 */
export function useMeasureRowRef(
  virtualizer: Virtualizer<HTMLDivElement, Element>,
  remeasureKey: unknown,
  seedFromRow?: (el: Element) => void,
): (el: Element | null) => void {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `remeasureKey` is the deliberate re-run trigger.
  return useCallback(
    (el: Element | null): void => {
      if (el) seedFromRow?.(el);
      virtualizer.measureElement(el);
    },
    [virtualizer, remeasureKey, seedFromRow],
  );
}
