import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useVisualViewport, useVisualViewportHeight } from "../../src/hooks/useVisualViewportHeight";

function mockViewport(): {
  vv: { height: number; offsetTop: number };
  options: (boolean | AddEventListenerOptions | undefined)[];
  fire: () => void;
} {
  const listeners = new Set<() => void>();
  const options: (boolean | AddEventListenerOptions | undefined)[] = [];
  const vv = {
    height: 700,
    offsetTop: 0,
    addEventListener: (_: string, l: () => void, opts?: boolean | AddEventListenerOptions) => {
      listeners.add(l);
      options.push(opts);
    },
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  Object.defineProperty(window, "visualViewport", { configurable: true, value: vv });
  return { vv, options, fire: () => listeners.forEach((l) => l()) };
}

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, "visualViewport");
});

describe("useVisualViewport", () => {
  it("is null where unsupported", () => {
    expect(renderHook(() => useVisualViewportHeight()).result.current).toBeNull();
  });

  it("tracks resize events with passive listeners and rAF coalescing, keeping the same object while nothing changed", async () => {
    const { vv, options, fire } = mockViewport();
    const { result } = renderHook(() => useVisualViewport());
    expect(result.current).toEqual({ height: 700, offsetTop: 0 });
    expect(options.length).toBe(2);
    expect(options.every((opt) => typeof opt === "object" && opt?.passive === true)).toBe(true);
    const first = result.current;
    await act(async () => {
      fire();
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    });
    expect(result.current).toBe(first);
    vv.height = 400;
    await act(async () => {
      fire();
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    });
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
