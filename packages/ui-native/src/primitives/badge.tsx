import { View } from "react-native";
import type { ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { TextNode } from "./textNode";

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline" | "warning";

export interface BadgeProps extends ViewProps {
  /** @default "default" */
  variant?: BadgeVariant;
  /** A string is rendered as the label. */
  children?: React.ReactNode;
}

/** A pill with a short label. */
export function Badge({ variant = "default", style, children, ...props }: BadgeProps) {
  const { colors, tones, radius, space, fontSize } = useTheme();
  const look = {
    default: { bg: colors.primary, fg: colors.primaryForeground, border: "transparent" },
    secondary: { bg: colors.muted, fg: colors.mutedForeground, border: "transparent" },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground, border: "transparent" },
    outline: { bg: "transparent", fg: colors.foreground, border: colors.input },
    warning: { bg: tones.warning.background, fg: tones.warning.foreground, border: "transparent" },
  }[variant];
  return (
    <View
      {...props}
      style={[
        {
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: space.xs,
          paddingHorizontal: space.sm + 2,
          paddingVertical: 2,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: look.border,
          backgroundColor: look.bg,
        },
        style,
      ]}
    >
      <TextNode style={{ color: look.fg, fontSize: fontSize.xs, fontWeight: "500" }}>{children}</TextNode>
    </View>
  );
}
