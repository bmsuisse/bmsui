import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { useVisualViewport, useVisualViewportHeight } from "../../src/hooks/useVisualViewportHeight";

function mockViewport(): { vv: { height: number; offsetTop: number }; fire: () => void } {
  const listeners = new Set<() => void>();
  const vv = {
    height: 700,
    offsetTop: 0,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  Object.defineProperty(window, "visualViewport", { configurable: true, value: vv });
  return { vv, fire: () => listeners.forEach((l) => l()) };
}

afterEach(() => {
  Reflect.deleteProperty(window, "visualViewport");
});

describe("useVisualViewport", () => {
  it("is null where unsupported", () => {
    expect(renderHook(() => useVisualViewportHeight()).result.current).toBeNull();
  });

  it("tracks resize events and keeps the same object while nothing changed", () => {
    const { vv, fire } = mockViewport();
    const { result } = renderHook(() => useVisualViewport());
    expect(result.current).toEqual({ height: 700, offsetTop: 0 });
    const first = result.current;
    act(() => fire());
    expect(result.current).toBe(first);
    vv.height = 400;
    act(() => fire());
    expect(result.current).toEqual({ height: 400, offsetTop: 0 });
  });

  it("server-renders null even where the client has a visual viewport", () => {
    mockViewport();
    function Probe(): React.ReactElement {
      return <p>{String(useVisualViewportHeight())}</p>;
    }
    expect(renderToString(<Probe />)).toContain("null");
  });
});
