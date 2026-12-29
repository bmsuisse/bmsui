import { Pressable, View } from "react-native";
import type { PressableProps } from "react-native";
import type { ReactNode } from "react";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";
import { TextNode } from "./textNode";

export interface CheckboxProps extends Omit<PressableProps, "children" | "style" | "onPress"> {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Shows a dash and reports `mixed` to screen readers; a press then sets `checked` to `true`. */
  indeterminate?: boolean;
  /** Red outline. */
  invalid?: boolean;
  /** Text next to the box; the whole row is the touch target. */
  label?: ReactNode;
}

/** A 22 dp checkbox with an optional tappable label. */
export function Checkbox({
  checked,
  onCheckedChange,
  indeterminate = false,
  invalid = false,
  label,
  disabled,
  accessibilityState,
  ...props
}: CheckboxProps) {
  const { colors, radius, space } = useTheme();
  const filled = checked || indeterminate;
  return (
    <Pressable
      accessibilityRole="checkbox"
      {...props}
      disabled={disabled}
      onPress={() => onCheckedChange?.(indeterminate ? true : !checked)}
      accessibilityState={{ ...accessibilityState, checked: indeterminate ? "mixed" : checked, disabled: Boolean(disabled) }}
      hitSlop={8}
      style={{ flexDirection: "row", alignItems: "center", gap: space.sm, opacity: disabled ? 0.5 : 1 }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: invalid ? colors.destructive : filled ? colors.primary : colors.input,
          backgroundColor: filled ? colors.primary : colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {filled ? (
          <Text accessibilityElementsHidden style={{ color: colors.primaryForeground, fontSize: 14, fontWeight: "700" }}>
            {indeterminate ? "–" : "✓"}
          </Text>
        ) : null}
      </View>
      <TextNode variant="label">{label}</TextNode>
    </Pressable>
  );
}
