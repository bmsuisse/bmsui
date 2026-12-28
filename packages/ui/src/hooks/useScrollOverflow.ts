import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";

/** Which edges of a scroll container have content hidden beyond them (physical sides, RTL-aware). */
export interface ScrollOverflow {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

export interface UseScrollOverflowResult<T extends HTMLElement> extends ScrollOverflow {
  /** Attach to the scrolling element. */
  ref: RefCallback<T>;
}

const NONE: ScrollOverflow = { top: false, bottom: false, left: false, right: false };
/** Sub-pixel scroll positions (zoom, fractional sizes) shouldn't flicker the fades. */
const TOLERANCE = 1;

function isRtl(el: HTMLElement): boolean {
  return el.ownerDocument.defaultView?.getComputedStyle(el).direction === "rtl";
}

/** Reads the overflow flags of `el` at its current scroll position. */
export function measureScrollOverflow(el: HTMLElement, rtl?: boolean): ScrollOverflow {
  const maxY = el.scrollHeight - el.clientHeight;
  const maxX = el.scrollWidth - el.clientWidth;
  const y = el.scrollTop;
  // In RTL, scrollLeft is 0 at the right edge and negative towards the left.
  const isRightToLeft = rtl ?? isRtl(el);
  const fromStart = Math.abs(el.scrollLeft);
  const start = fromStart > TOLERANCE;
  const end = fromStart < maxX - TOLERANCE;
  return {
    top: y > TOLERANCE,
    bottom: y < maxY - TOLERANCE,
    left: isRightToLeft ? end : start,
    right: isRightToLeft ? start : end,
  };
}

function same(a: ScrollOverflow, b: ScrollOverflow): boolean {
  return a.top === b.top && a.bottom === b.bottom && a.left === b.left && a.right === b.right;
}

/**
 * Tracks whether a scroll container has hidden content beyond each edge, to
 * show fade/shadow edges or "scroll for more" affordances only where there is
 * more. Re-measures on scroll, on resize of the container or its children
 * (`ResizeObserver`), and when children are added/removed. State only updates
 * when a flag flips, so scrolling doesn't re-render on every frame.
 *
 * @example
 * const { ref, top, bottom } = useScrollOverflow<HTMLDivElement>();
 * <div className="relative">
 *   {top && <div className="pointer-events-none absolute inset-x-0 top-0 h-4 bg-gradient-to-b from-background" />}
 *   <div ref={ref} className="max-h-80 overflow-y-auto">…</div>
 *   {bottom && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-background" />}
 * </div>
 */
export function useScrollOverflow<T extends HTMLElement = HTMLElement>(): UseScrollOverflowResult<T> {
  const [el, setEl] = useState<T | null>(null);
  const [state, setState] = useState<ScrollOverflow>(NONE);
  const current = useRef(state);

  const update = useCallback((target: HTMLElement, rtl?: boolean) => {
    const next = measureScrollOverflow(target, rtl);
    if (same(current.current, next)) return;
    current.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    if (!el) {
      if (!same(current.current, NONE)) {
        current.current = NONE;
        setState(NONE);
      }
      return;
    }
    // Cache writing direction so scroll ticks don't force `getComputedStyle`.
    let rtl = isRtl(el);
    const measure = () => update(el, rtl);
    const refreshDirAndMeasure = () => {
      rtl = isRtl(el);
      measure();
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });

    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(refreshDirAndMeasure) : null;
    if (resize) {
      resize.observe(el);
      for (const child of Array.from(el.children)) resize.observe(child);
    }
    const mutations =
      typeof MutationObserver === "function"
        ? new MutationObserver((records) => {
            let dirChanged = false;
            for (const record of records) {
              if (record.type === "attributes") {
                dirChanged = true;
                continue;
              }
              if (resize) {
                for (let i = 0; i < record.removedNodes.length; i++) {
                  const node = record.removedNodes[i];
                  if (node instanceof Element) resize.unobserve(node);
                }
                for (let i = 0; i < record.addedNodes.length; i++) {
                  const node = record.addedNodes[i];
                  if (node instanceof Element) resize.observe(node);
                }
              }
            }
            if (dirChanged) rtl = isRtl(el);
            measure();
          })
        : null;
    mutations?.observe(el, { childList: true, attributes: true, attributeFilter: ["dir"] });
    if (!resize) window.addEventListener("resize", refreshDirAndMeasure, { passive: true });

    return () => {
      el.removeEventListener("scroll", measure);
      resize?.disconnect();
      mutations?.disconnect();
      if (!resize) window.removeEventListener("resize", refreshDirAndMeasure);
    };
  }, [el, update]);

  return { ref: setEl as RefCallback<T>, ...state };
}
