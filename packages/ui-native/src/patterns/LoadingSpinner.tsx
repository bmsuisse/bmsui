import { ActivityIndicator, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "../primitives/text";

export interface LoadingSpinnerProps {
  /** @default "default" */
  size?: "sm" | "default" | "lg";
  /** Text next to the spinner; also the accessibility label. */
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Inline loading indicator with an optional label. */
export function LoadingSpinner({ size = "default", label, style, testID }: LoadingSpinnerProps) {
  const { colors, space } = useTheme();
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[{ flexDirection: "row", alignItems: "center", gap: space.sm }, style]}
    >
      <ActivityIndicator size={size === "lg" ? "large" : "small"} color={colors.mutedForeground} />
      {label ? <Text variant="muted">{label}</Text> : null}
    </View>
  );
}
