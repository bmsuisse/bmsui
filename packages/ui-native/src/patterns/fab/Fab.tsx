import { Pressable } from "react-native";
import type { PressableProps, StyleProp, ViewStyle } from "react-native";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { renderIcon } from "../visual";
import type { NativeIcon } from "../visual";

/** Height of `BottomNavigation` (72dp), which `aboveBottomNavigation` clears. */
export const BOTTOM_NAVIGATION_HEIGHT = 72;

export interface FabProps extends Omit<PressableProps, "children" | "style"> {
  /** A node, or a component that receives `color` and `size`. */
  icon: NativeIcon;
  /** Accessible name; also shown next to the icon when `extended`. */
  label: string;
  /** Icon + label pill ("+ New task") instead of a round icon button. */
  extended?: boolean;
  /** Sit above a `BottomNavigation` (72dp + `bottomInset`) instead of the screen's bottom edge. */
  aboveBottomNavigation?: boolean;
  /** The device's bottom safe-area inset in dp; the button floats 16dp above it. @default 0 */
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
}

/** Floating action button: the one primary action of a phone screen, bottom right. Pass `style={{ position: "relative", ... }}` to place it yourself. */
export function Fab({
  icon,
  label,
  extended = false,
  aboveBottomNavigation = false,
  bottomInset = 0,
  disabled,
  accessibilityState,
  style,
  ...props
}: FabProps) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...props}
      disabled={disabled}
      accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
      style={[
        {
          position: "absolute",
          right: 16,
          bottom: bottomInset + 16 + (aboveBottomNavigation ? BOTTOM_NAVIGATION_HEIGHT : 0),
          height: 56,
          minWidth: 56,
          maxWidth: "90%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          paddingHorizontal: extended ? 20 : 0,
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
          opacity: disabled ? 0.5 : 1,
          elevation: 6,
          shadowColor: "#000000",
          shadowOpacity: 0.25,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
        },
        style,
      ]}
    >
      {renderIcon(icon, colors.primaryForeground, 24, 2)}
      {extended ? (
        <TextNode numberOfLines={1} style={{ flexShrink: 1, color: colors.primaryForeground, fontSize: 14, fontWeight: "600" }}>
          {label}
        </TextNode>
      ) : null}
    </Pressable>
  );
}
