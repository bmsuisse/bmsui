import { useCallback, useState } from "react";

/**
 * A value that is controlled when `value` is given, else kept in state from `defaultValue`.
 * `onChange` fires for both; the setter is stable only while `value`/`onChange` are.
 */
export function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange?: (next: T) => void,
): [T, (next: T) => void] {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const set = useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [controlled ? value : inner, set];
}
