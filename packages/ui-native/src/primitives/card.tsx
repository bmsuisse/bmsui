import { View } from "react-native";
import type { ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";
import type { TextProps } from "./text";

export function Card({ style, ...props }: ViewProps) {
  const { colors, radius } = useTheme();
  return (
    <View
      {...props}
      style={[
        { borderWidth: 1, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.background },
        style,
      ]}
    />
  );
}

export function CardHeader({ style, ...props }: ViewProps) {
  const { space } = useTheme();
  return <View {...props} style={[{ padding: space.lg, gap: space.xs }, style]} />;
}

export function CardTitle(props: Omit<TextProps, "variant">) {
  return <Text variant="title" accessibilityRole="header" {...props} />;
}

export function CardDescription(props: Omit<TextProps, "variant">) {
  return <Text variant="muted" {...props} />;
}

export function CardContent({ style, ...props }: ViewProps) {
  const { space } = useTheme();
  return <View {...props} style={[{ paddingHorizontal: space.lg, paddingBottom: space.lg }, style]} />;
}

export function CardFooter({ style, ...props }: ViewProps) {
  const { space } = useTheme();
  return (
    <View
      {...props}
      style={[
        { flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.lg, paddingBottom: space.lg },
        style,
      ]}
    />
  );
}
