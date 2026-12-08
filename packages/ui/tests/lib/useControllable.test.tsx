import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useControllable } from "../../src/lib/radixCompat";

describe("useControllable", () => {
  it("keeps one setter identity across renders with a new onChange", () => {
    const { result, rerender } = renderHook(({ onChange }) => useControllable<boolean>(undefined, false, onChange), {
      initialProps: { onChange: () => {} },
    });
    const first = result.current[1];
    rerender({ onChange: () => {} });
    expect(result.current[1]).toBe(first);
  });

  it("calls the latest onChange and only updates its own state when uncontrolled", () => {
    const a = vi.fn();
    const b = vi.fn();
    const { result, rerender } = renderHook(({ value, onChange }) => useControllable<boolean>(value, false, onChange), {
      initialProps: { value: undefined as boolean | undefined, onChange: a },
    });
    rerender({ value: undefined, onChange: b });
    act(() => result.current[1](true));
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledWith(true);
    expect(result.current[0]).toBe(true);

    rerender({ value: false, onChange: b });
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(false);
    expect(b).toHaveBeenCalledTimes(2);
  });
});
