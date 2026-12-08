import { useEffect, useState } from "react";

/**
 * Trails `value` by `delayMs`: while it keeps changing, the returned value stays
 * at the last settled one. With `enabled` false it returns `value` unchanged
 * (and drops any pending update), so callers can opt in only where it pays off.
 */
export function useDebouncedValue<T>(value: T, delayMs: number, enabled = true): T {
  const [settled, setSettled] = useState(value);
  // While disabled, keep `settled` current so re-enabling never replays an old value.
  if (!enabled && !Object.is(settled, value)) setSettled(value);
  useEffect(() => {
    if (!enabled || Object.is(settled, value)) return;
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, settled, delayMs, enabled]);
  return enabled ? settled : value;
}
