import { renderHook } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { useAnnounce } from "../../src/hooks/useAnnounce";

afterEach(() => jest.restoreAllMocks());

describe("useAnnounce", () => {
  it("speaks the message and stays referentially stable", async () => {
    const spy = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
    const { result, rerender } = await renderHook(() => useAnnounce());
    const first = result.current;
    await rerender({});
    expect(result.current).toBe(first);
    result.current("3 results");
    expect(spy).toHaveBeenCalledWith("3 results");
  });
});
