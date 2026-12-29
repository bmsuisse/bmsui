import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** The height in dp the software keyboard currently covers (0 while hidden); lift bottom-anchored UI by it. */
export function useKeyboardOffset(): number {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (event) => setOffset(event.endCoordinates.height));
    const hide = Keyboard.addListener("keyboardDidHide", () => setOffset(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return offset;
}
