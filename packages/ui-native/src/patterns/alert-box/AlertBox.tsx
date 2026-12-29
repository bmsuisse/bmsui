import { View } from "react-native";
import type { ViewProps } from "react-native";
import type { ReactNode } from "react";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";

export type AlertBoxVariant = "error" | "warning" | "info" | "success";

export interface AlertBoxProps extends ViewProps {
  variant: AlertBoxVariant;
  /** Optional bold heading line above the body. */
  title?: string;
  /** Body text or content. A string is styled as text. */
  children: ReactNode;
  /** Replaces the default glyph; `null` hides it. */
  icon?: ReactNode;
}

const GLYPHS: Record<AlertBoxVariant, string> = { error: "!", warning: "▲", info: "i", success: "✓" };

/** An inline notice in the tone of `variant`; `error` is announced as an alert. */
export function AlertBox({ variant, title, children, icon, style, ...props }: AlertBoxProps) {
  const { tones, radius, space, fontSize } = useTheme();
  const colors = tones[variant];
  const resolvedIcon = icon === undefined ? <Text style={{ color: colors.foreground, fontWeight: "700" }}>{GLYPHS[variant]}</Text> : icon;
  return (
    <View
      accessibilityRole={variant === "error" ? "alert" : undefined}
      {...props}
      style={[
        {
          flexDirection: "row",
          alignItems: "flex-start",
          gap: space.sm,
          padding: space.md,
          borderWidth: 1,
          borderRadius: radius.md,
          borderColor: colors.border,
          backgroundColor: colors.background,
        },
        style,
      ]}
    >
      {resolvedIcon}
      <View style={{ flex: 1, gap: 2 }}>
        {title ? <Text style={{ color: colors.foreground, fontSize: fontSize.sm, fontWeight: "600" }}>{title}</Text> : null}
        <TextNode style={{ color: colors.foreground, fontSize: fontSize.sm }}>{children}</TextNode>
      </View>
    </View>
  );
}
