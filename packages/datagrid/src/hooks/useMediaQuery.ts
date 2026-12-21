import { useCallback, useSyncExternalStore } from "react";

/** Below Tailwind's `md`: header popovers are cramped and keyboard-fragile on a phone, so filters get a modal and a one-month calendar. */
export const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

interface MediaQueryStore {
  mq: MediaQueryList;
  listeners: Set<() => void>;
  handleChange: () => void;
}

const stores = new Map<string, MediaQueryStore>();

function getStore(query: string): MediaQueryStore | undefined {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
  let store = stores.get(query);
  if (!store) {
    const mq = window.matchMedia(query);
    const listeners = new Set<() => void>();
    const handleChange = (): void => {
      for (const listener of listeners) listener();
    };
    store = { mq, listeners, handleChange };
    stores.set(query, store);
  }
  return store;
}

const noopUnsubscribe = (): void => {};
const getServerSnapshot = (): boolean => false;

/**
 * Tracks whether a `matchMedia` query currently matches, updating on change.
 * Shares one `matchMedia` subscription per query across consumers and returns
 * `false` on the server / during hydration (no hydration mismatch).
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const store = getStore(query);
      if (!store) return noopUnsubscribe;
      if (store.listeners.size === 0) store.mq.addEventListener("change", store.handleChange);
      store.listeners.add(listener);
      return () => {
        store.listeners.delete(listener);
        if (store.listeners.size === 0) {
          store.mq.removeEventListener("change", store.handleChange);
          stores.delete(query);
        }
      };
    },
    [query],
  );
  const getSnapshot = useCallback((): boolean => {
    const existing = stores.get(query);
    if (existing) return existing.mq.matches;
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia(query).matches;
  }, [query]);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
