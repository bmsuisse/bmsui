import { useSyncExternalStore } from "react";

export interface VisualViewportRect {
  height: number;
  /** Distance from the top of the layout viewport; non-zero while Safari pans the page for the keyboard. */
  offsetTop: number;
}

function read(): VisualViewportRect | null {
  if (typeof window === "undefined" || !window.visualViewport) return null;
  return { height: window.visualViewport.height, offsetTop: window.visualViewport.offsetTop };
}

// useSyncExternalStore needs a referentially stable snapshot while nothing changed.
let cached: VisualViewportRect | null = null;

function getSnapshot(): VisualViewportRect | null {
  const next = read();
  if (cached && next && cached.height === next.height && cached.offsetTop === next.offsetTop) return cached;
  cached = next;
  return next;
}

const getServerSnapshot = (): VisualViewportRect | null => null;

function subscribe(onChange: () => void): () => void {
  const viewport = typeof window === "undefined" ? null : window.visualViewport;
  if (!viewport) return () => {};
  let rafId = 0;
  const schedule = () => {
    if (rafId) return;
    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        onChange();
      });
    } else {
      onChange();
    }
  };
  viewport.addEventListener("resize", schedule, { passive: true });
  viewport.addEventListener("scroll", schedule, { passive: true });
  return () => {
    if (rafId && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
    viewport.removeEventListener("resize", schedule);
    viewport.removeEventListener("scroll", schedule);
  };
}

/**
 * The visual viewport's height and offset (it shrinks and pans while the on-screen keyboard is up), or `null` where
 * unsupported. `null` on the server and while hydrating server markup.
 */
export function useVisualViewport(): VisualViewportRect | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** The visual viewport's height (it shrinks while the on-screen keyboard is up), or `null` where unsupported. */
export function useVisualViewportHeight(): number | null {
  return useVisualViewport()?.height ?? null;
}
