import { Text } from "./text";
import type { TextProps } from "./text";

/** Field caption. For a tappable caption next to a control, use the `label` prop of `Checkbox`/`RadioGroupItem`. */
export function Label(props: Omit<TextProps, "variant">) {
  return <Text variant="label" {...props} />;
}
