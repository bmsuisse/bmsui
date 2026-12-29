import { Text as RNText } from "react-native";
import type { TextProps as RNTextProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";

export type TextVariant = "body" | "muted" | "small" | "label" | "title";

export interface TextProps extends RNTextProps {
  /** @default "body" */
  variant?: TextVariant;
}

/** Themed `Text`: colour and size from the theme, `style` still wins. */
export function Text({ variant = "body", style, ...props }: TextProps) {
  const { colors, fontSize } = useTheme();
  const base =
    variant === "muted"
      ? { color: colors.mutedForeground, fontSize: fontSize.sm }
      : variant === "small"
        ? { color: colors.mutedForeground, fontSize: fontSize.xs }
        : variant === "label"
          ? { color: colors.foreground, fontSize: fontSize.sm, fontWeight: "500" as const }
          : variant === "title"
            ? { color: colors.foreground, fontSize: fontSize.lg, fontWeight: "600" as const }
            : { color: colors.foreground, fontSize: fontSize.md };
  return <RNText {...props} style={[base, style]} />;
}
