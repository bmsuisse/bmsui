import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedValue } from "../../src/hooks/useDebouncedValue";

describe("useDebouncedValue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("trails changes by the delay and resets the timer on each change", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 100), { initialProps: { v: "a" } });
    expect(result.current).toBe("a");
    rerender({ v: "ab" });
    act(() => void vi.advanceTimersByTime(60));
    rerender({ v: "abc" });
    act(() => void vi.advanceTimersByTime(60));
    expect(result.current).toBe("a");
    act(() => void vi.advanceTimersByTime(60));
    expect(result.current).toBe("abc");
  });

  it("passes the value straight through while disabled", () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 100, false), { initialProps: { v: 1 } });
    rerender({ v: 2 });
    expect(result.current).toBe(2);
  });

  it("does not replay an old value when re-enabled after changes made while disabled", () => {
    const { result, rerender } = renderHook(({ v, on }) => useDebouncedValue(v, 100, on), {
      initialProps: { v: "A", on: false },
    });
    rerender({ v: "B", on: false });
    rerender({ v: "B", on: true });
    expect(result.current).toBe("B");
  });
});
