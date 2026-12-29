import { act, renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "../../src/hooks/useReducedMotion";

afterEach(() => jest.restoreAllMocks());

describe("useReducedMotion", () => {
  it("reads the initial setting and follows changes", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    let listener: (value: boolean) => void = () => {};
    const remove = jest.fn();
    jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation(((_: string, fn: (v: boolean) => void) => {
      listener = fn;
      return { remove };
    }) as never);
    const { result, unmount } = await renderHook(() => useReducedMotion());
    await act(async () => {});
    expect(result.current).toBe(true);
    await act(async () => listener(false));
    expect(result.current).toBe(false);
    await unmount();
    expect(remove).toHaveBeenCalled();
  });

  it("ignores a late answer after unmount", async () => {
    let resolve: (value: boolean) => void = () => {};
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockReturnValue(new Promise((r) => (resolve = r)));
    const { result, unmount } = await renderHook(() => useReducedMotion());
    await unmount();
    await act(async () => resolve(true));
    expect(result.current).toBe(false);
  });
});
