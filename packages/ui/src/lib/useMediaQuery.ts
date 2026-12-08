import { useCallback, useSyncExternalStore } from "react";

const getServerSnapshot = (): boolean => false;

/**
 * Tracks whether a `matchMedia` query currently matches, updating on change.
 * Used to switch between desktop/mobile layouts (see `ResponsivePanel`).
 * `false` on the server and while hydrating server markup, the real match afterwards (no hydration mismatch);
 * `false` where `matchMedia` is missing.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void): (() => void) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(
    (): boolean => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(query).matches,
    [query],
  );
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
