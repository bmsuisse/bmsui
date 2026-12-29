import type { ReactNode } from "react";
import { Text } from "./text";
import type { TextProps } from "./text";

/** Wraps a string or number in a themed `Text`; any other node (icon, custom element) is rendered as is. */
export function TextNode({ children, ...props }: TextProps & { children?: ReactNode }) {
  return typeof children === "string" || typeof children === "number" ? <Text {...props}>{children}</Text> : <>{children}</>;
}
