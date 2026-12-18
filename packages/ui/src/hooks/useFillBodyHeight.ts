import { type RefCallback, useEffect, useState } from "react";

export interface UseFillBodyHeightOptions {
  /** Height used until the first measurement lands. @default 480 */
  fallback?: number;
  /** Hard floor in px. The virtualizer derives its visible row range from the height, so a body squeezed to ~0px would render no rows. Keep it below the panel's own floor minus its toolbar/meta bands, or the panel clips the last row. @default 200 */
  min?: number;
  /** `false` (e.g. below the breakpoint where the table flows at natural height) returns `undefined`, so the grid sizes itself to its rows. @default true */
  enabled?: boolean;
}

export interface UseFillBodyHeightResult<T extends HTMLElement> {
  /** Callback ref for the measured wrapper (a `min-h-0 flex-1` box). */
  ref: RefCallback<T>;
  /** Wrapper height in px (at least `min`), or `undefined` while `enabled` is false. */
  height: number | undefined;
}

/**
 * Pixel height of "whatever space is left" for a table body.
 *
 * Virtualised grids (`DataGrid`'s `virtualize.maxBodyHeight` / `maxHeight`) take
 * a static pixel height and cannot be bound to a CSS flex child. Put the grid
 * in a `min-h-0 flex-1` wrapper inside a `TableShell fill` (or `fill="lg"`),
 * attach `ref` to the wrapper and feed `height` to the grid. The wrapper is
 * re-measured with a `ResizeObserver`.
 *
 * - `ref` is a callback ref, so the observer attaches when the wrapper mounts
 *   late (your own loading/empty early-returns render a different tree).
 * - Measure a wrapper whose size does not depend on the grid (definite-height
 *   parent chain), otherwise the grid's height feeds back into its own
 *   measurement.
 *
 * @example
 * const { ref, height } = useFillBodyHeight<HTMLDivElement>({ min: 160, enabled: isDesktop });
 * <TableShell fill="lg">
 *   <div ref={ref} className="min-h-0 flex-1">
 *     <DataGrid … maxHeight={height} />
 *   </div>
 * </TableShell>
 */
export function useFillBodyHeight<T extends HTMLElement = HTMLDivElement>({
  fallback = 480,
  min = 200,
  enabled = true,
}: UseFillBodyHeightOptions = {}): UseFillBodyHeightResult<T> {
  const [el, setEl] = useState<T | null>(null);
  const [measured, setMeasured] = useState(fallback);

  useEffect(() => {
    if (!el || !enabled) return;
    const update = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setMeasured(Math.max(Math.round(h), min));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el, enabled, min]);

  return { ref: setEl, height: enabled ? measured : undefined };
}
