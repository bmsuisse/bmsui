import { act, renderHook } from "@testing-library/react-native";
import { useControllable } from "../../src/hooks/useControllable";

describe("useControllable", () => {
  it("keeps its own state when uncontrolled and reports changes", async () => {
    const onChange = jest.fn();
    const { result } = await renderHook(() => useControllable<string>(undefined, "a", onChange));
    expect(result.current[0]).toBe("a");
    await act(async () => result.current[1]("b"));
    expect(result.current[0]).toBe("b");
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("follows the value when controlled and only reports", async () => {
    const onChange = jest.fn();
    const { result, rerender } = await renderHook(({ v }: { v: string }) => useControllable<string>(v, "a", onChange), {
      initialProps: { v: "x" },
    });
    await act(async () => result.current[1]("y"));
    expect(result.current[0]).toBe("x");
    expect(onChange).toHaveBeenCalledWith("y");
    await rerender({ v: "y" });
    expect(result.current[0]).toBe("y");
  });

  it("works without onChange", async () => {
    const { result } = await renderHook(() => useControllable<boolean>(undefined, false));
    await act(async () => result.current[1](true));
    expect(result.current[0]).toBe(true);
  });
});
