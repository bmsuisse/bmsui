import { ActivityIndicator, Pressable } from "react-native";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";

export type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "default" | "xs" | "sm" | "lg" | "icon";

export interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  /** @default "default" */
  variant?: ButtonVariant;
  /** @default "default" */
  size?: ButtonSize;
  /** Shows a spinner and ignores presses; the button keeps its size. */
  loading?: boolean;
  /** A string is rendered as the label; anything else (icon + text) as is. */
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

const HEIGHT: Record<ButtonSize, number> = { xs: 28, sm: 32, default: 40, lg: 48, icon: 40 };

/** Themed pressable. A minimum touch target is kept through `hitSlop` when the visual height is smaller. */
export function Button({
  variant = "default",
  size = "default",
  loading = false,
  disabled,
  children,
  style,
  accessibilityState,
  ...props
}: ButtonProps) {
  const { colors, radius, space, fontSize, touchTarget } = useTheme();
  const inactive = Boolean(disabled) || loading;
  const solid = {
    default: { bg: colors.primary, fg: colors.primaryForeground },
    secondary: { bg: colors.muted, fg: colors.foreground },
    destructive: { bg: colors.destructive, fg: colors.destructiveForeground },
    outline: { bg: colors.background, fg: colors.foreground },
    ghost: { bg: "transparent", fg: colors.foreground },
    link: { bg: "transparent", fg: colors.primary },
  }[variant];
  const height = HEIGHT[size];
  const slop = Math.max(0, Math.ceil((touchTarget - height) / 2));

  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={inactive}
      accessibilityState={{ ...accessibilityState, disabled: inactive, busy: loading }}
      hitSlop={slop}
      style={({ pressed }) => [
        {
          height,
          minWidth: size === "icon" ? height : undefined,
          paddingHorizontal: size === "icon" ? 0 : size === "xs" || size === "sm" ? space.sm : space.lg,
          borderRadius: radius.md,
          borderWidth: variant === "outline" ? 1 : 0,
          borderColor: colors.input,
          backgroundColor: solid.bg,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: space.sm,
          opacity: inactive ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={solid.fg} /> : null}
      {typeof children === "string" ? (
        <Text
          style={{
            color: solid.fg,
            fontSize: size === "xs" || size === "sm" ? fontSize.xs : fontSize.sm,
            fontWeight: "500",
            textDecorationLine: variant === "link" ? "underline" : "none",
          }}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}
