import { View } from "react-native";
import { Button } from "../../primitives/button";
import type { ButtonProps } from "../../primitives/button";
import { useTheme } from "../../theme/BmsThemeProvider";
import { renderIcon } from "../visual";
import type { NativeIcon } from "../visual";

/** One segment of a {@link ButtonGroup}. */
export interface ButtonGroupOption<T extends string = string> {
  value: T;
  label: string;
  /** A node, or a component that receives `color` and `size` (16). */
  icon?: NativeIcon;
}

export interface ButtonGroupProps<T extends string = string> {
  options: ButtonGroupOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** Forwarded to every segment's `Button`. @default "default" */
  size?: ButtonProps["size"];
  disabled?: boolean;
  /** Accessible name of the group (`aria-label` on the web). The group has the `toolbar` role; segments are buttons with a `selected` state. */
  accessibilityLabel?: string;
  testID?: string;
}

/** A row of mutually exclusive, connected buttons (single-select), built on the native `Button`; segments share their borders. */
export function ButtonGroup<T extends string = string>({
  options,
  value,
  onValueChange,
  size = "default",
  disabled,
  accessibilityLabel,
  testID,
}: ButtonGroupProps<T>) {
  const { colors, radius } = useTheme();
  const last = options.length - 1;
  return (
    <View accessibilityRole="toolbar" accessibilityLabel={accessibilityLabel} testID={testID} style={{ flexDirection: "row", alignSelf: "flex-start", maxWidth: "100%", minWidth: 0 }}>
      {options.map((option, index) => {
        const selected = option.value === value;
        return (
          <Button
            key={option.value}
            variant={selected ? "default" : "outline"}
            size={size}
            disabled={disabled}
            accessibilityState={{ selected }}
            testID={testID ? `${testID}-option-${option.value}` : undefined}
            onPress={() => onValueChange(option.value)}
            style={{
              flexShrink: 1,
              minWidth: 0,
              overflow: "hidden",
              borderRadius: 0,
              borderTopLeftRadius: index === 0 ? radius.md : 0,
              borderBottomLeftRadius: index === 0 ? radius.md : 0,
              borderTopRightRadius: index === last ? radius.md : 0,
              borderBottomRightRadius: index === last ? radius.md : 0,
              marginLeft: index > 0 ? -1 : 0,
              zIndex: selected ? 1 : 0,
            }}
          >
            {option.icon != null ? renderIcon(option.icon, selected ? colors.primaryForeground : colors.foreground, 16) : null}
            {option.label}
          </Button>
        );
      })}
    </View>
  );
}
