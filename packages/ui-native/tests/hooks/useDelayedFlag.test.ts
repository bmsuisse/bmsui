import { act, renderHook } from "@testing-library/react-native";
import { useDelayedFlag } from "../../src/hooks/useDelayedFlag";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("useDelayedFlag", () => {
  it("turns true only after the delay", async () => {
    const { result } = await renderHook(() => useDelayedFlag(true, 100));
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(99);
    });
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it("is true at once for delay 0", async () => {
    const { result } = await renderHook(() => useDelayedFlag(true, 0));
    expect(result.current).toBe(true);
  });

  it("uses a default delay of 150ms", async () => {
    const { result } = await renderHook(() => useDelayedFlag(true));
    await act(async () => {
      jest.advanceTimersByTime(149);
    });
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it("never shows when deactivated before the delay, and resets when deactivated", async () => {
    const { result, rerender } = await renderHook((active: boolean) => useDelayedFlag(active, 100), {
      initialProps: true,
    });
    await rerender(false);
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(result.current).toBe(false);
    await rerender(true);
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    expect(result.current).toBe(true);
    await rerender(false);
    expect(result.current).toBe(false);
  });
});
