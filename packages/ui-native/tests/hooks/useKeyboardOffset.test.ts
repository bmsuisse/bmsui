import { act, renderHook } from "@testing-library/react-native";
import { Keyboard } from "react-native";
import { useKeyboardOffset } from "../../src/hooks/useKeyboardOffset";

afterEach(() => jest.restoreAllMocks());

describe("useKeyboardOffset", () => {
  it("follows the keyboard height and cleans up", async () => {
    const listeners: Record<string, (event: never) => void> = {};
    const remove = jest.fn();
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, fn: (event: never) => void) => {
      listeners[name] = fn;
      return { remove };
    }) as never);
    const { result, unmount } = await renderHook(() => useKeyboardOffset());
    expect(result.current).toBe(0);
    await act(async () => listeners.keyboardDidShow!({ endCoordinates: { height: 300 } } as never));
    expect(result.current).toBe(300);
    await act(async () => listeners.keyboardDidHide!(undefined as never));
    expect(result.current).toBe(0);
    await unmount();
    expect(remove).toHaveBeenCalledTimes(2);
  });
});
