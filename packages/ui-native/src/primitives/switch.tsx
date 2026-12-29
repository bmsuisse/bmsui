import { Switch as RNSwitch } from "react-native";
import type { SwitchProps as RNSwitchProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";

export interface SwitchProps extends Omit<RNSwitchProps, "value" | "onValueChange"> {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** `sm` scales the native switch down to 80 %. @default "default" */
  size?: "sm" | "default";
}

/** The platform switch, coloured from the theme (primary when on). */
export function Switch({ checked, onCheckedChange, size = "default", style, ...props }: SwitchProps) {
  const { colors } = useTheme();
  return (
    <RNSwitch
      accessibilityRole="switch"
      trackColor={{ false: colors.input, true: colors.primary }}
      thumbColor="#ffffff"
      ios_backgroundColor={colors.input}
      {...props}
      value={checked}
      onValueChange={onCheckedChange}
      style={[size === "sm" ? { transform: [{ scale: 0.8 }] } : null, style]}
    />
  );
}
