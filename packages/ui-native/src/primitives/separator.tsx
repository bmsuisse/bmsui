import { View } from "react-native";
import type { ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";

export interface SeparatorProps extends ViewProps {
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Purely visual: hidden from assistive technology. @default true */
  decorative?: boolean;
}

/** A hairline in the border colour. */
export function Separator({ orientation = "horizontal", decorative = true, style, ...props }: SeparatorProps) {
  const { colors } = useTheme();
  return (
    <View
      {...(decorative ? { accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const } : {})}
      {...props}
      style={[
        orientation === "horizontal"
          ? { height: 1, alignSelf: "stretch" }
          : { width: 1, alignSelf: "stretch" },
        { backgroundColor: colors.border },
        style,
      ]}
    />
  );
}
