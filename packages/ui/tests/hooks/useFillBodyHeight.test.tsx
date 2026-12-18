import { act, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFillBodyHeight } from "../../src/hooks/useFillBodyHeight";

let observers: Array<{ cb: () => void; disconnect: ReturnType<typeof vi.fn> }> = [];
let boxHeight = 600;

beforeEach(() => {
  observers = [];
  boxHeight = 600;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect = vi.fn();
      constructor(public cb: () => void) {
        observers.push(this);
      }
      observe() {}
      unobserve() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ height: boxHeight, width: 100, top: 0, left: 0, right: 100, bottom: boxHeight, x: 0, y: 0, toJSON() {} }) as DOMRect,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Probe({ opts }: { opts?: Parameters<typeof useFillBodyHeight>[0] }) {
  const { ref, height } = useFillBodyHeight<HTMLDivElement>(opts);
  return (
    <div ref={ref} data-testid="box">
      {String(height)}
    </div>
  );
}

describe("useFillBodyHeight", () => {
  it("returns the fallback until a wrapper is attached", () => {
    const { result } = renderHook(() => useFillBodyHeight({ fallback: 321 }));
    expect(result.current.height).toBe(321);
  });

  it("measures the wrapper and re-measures when it resizes", () => {
    const { getByTestId } = render(<Probe />);
    expect(getByTestId("box")).toHaveTextContent("600");
    boxHeight = 744.4;
    act(() => observers.at(-1)!.cb());
    expect(getByTestId("box")).toHaveTextContent("744");
  });

  it("never goes below `min` (a squeezed body must still render rows)", () => {
    boxHeight = 40;
    const { getByTestId } = render(<Probe opts={{ min: 160 }} />);
    expect(getByTestId("box")).toHaveTextContent("160");
  });

  it("ignores a 0px measurement (hidden wrapper) and keeps the last value", () => {
    const { getByTestId } = render(<Probe />);
    boxHeight = 0;
    act(() => observers.at(-1)!.cb());
    expect(getByTestId("box")).toHaveTextContent("600");
  });

  it("returns undefined and observes nothing while disabled", () => {
    const { getByTestId } = render(<Probe opts={{ enabled: false }} />);
    expect(getByTestId("box")).toHaveTextContent("undefined");
    expect(observers).toHaveLength(0);
  });

  it("disconnects the observer on unmount", () => {
    const { unmount } = render(<Probe />);
    const obs = observers.at(-1)!;
    unmount();
    expect(obs.disconnect).toHaveBeenCalled();
  });
});
