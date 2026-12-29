import { Pressable, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import type { ReactNode } from "react";
import { getI18n, useIntegratedI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { accentColor, renderIcon, withAlpha } from "../visual";
import type { NativeIcon } from "../visual";

export type ChipSize = "sm" | "md";
export type ChipTone = "neutral" | "primary";

export interface ChipLabels {
  /** Accessible name of the remove (x) button; the chip's own text is appended. */
  remove: string;
  /** Accessible name of the remove button for a chip with text; default `"{remove} {text}"`. Use it when the word order differs. */
  removeItem?: (text: string) => string;
}

export const chipLabelsFor = ({ t }: IntegratedI18n): ChipLabels => ({
  remove: t("chip.remove"),
});

export const defaultChipLabels: ChipLabels = /* @__PURE__ */ chipLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface ChipProps {
  children: ReactNode;
  /** Filled primary look; on a pressable chip this is the toggle state (`accessibilityState.selected`). */
  selected?: boolean;
  /** Dashed border, for "add" or optional values. */
  dashed?: boolean;
  /** `md` (default, 32dp) or `sm` (20dp, for lists and metadata rows). Touch targets grow to 44dp through `hitSlop`. */
  size?: ChipSize;
  /** `primary` renders like `selected` without implying a toggle state. */
  tone?: ChipTone;
  /** Leading icon (decorative): a node, or a component that receives `color` and `size`. */
  icon?: NativeIcon;
  /** Makes the chip a toggle button. (`onClick` on the web.) */
  onPress?: () => void;
  /** Shows a x button. */
  onRemove?: () => void;
  /** Overrides `labels.remove`. */
  removeLabel?: string;
  labels?: Partial<ChipLabels>;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * A pill for a value, a filter or a choice. Static by default; with `onPress` it is a toggle button; with `onRemove` it
 * carries a x (an active filter) and is not itself pressable.
 */
export function Chip({
  children,
  selected = false,
  dashed = false,
  size = "md",
  tone = "neutral",
  icon,
  onPress,
  onRemove,
  removeLabel,
  labels,
  disabled = false,
  style,
  testID,
}: ChipProps) {
  const theme = useTheme();
  const l = useLabels(chipLabelsFor, labels);
  const { t } = useIntegratedI18n();
  // Not part of the built-in labels: a caller who spreads `defaultChipLabels` and rewords only `remove` keeps "<remove> <text>".
  const removeItem = labels?.removeItem ?? (labels?.remove === undefined ? (text: string) => t("chip.removeItem", { text }) : undefined);
  const on = selected || tone === "primary";
  const accent = accentColor(theme);
  const fg = on ? accent : theme.colors.mutedForeground;
  const small = size === "sm";
  const body = (
    <>
      {icon != null ? (
        <View accessibilityElementsHidden importantForAccessibility="no">
          {renderIcon(icon, fg, small ? 12 : 14)}
        </View>
      ) : null}
      <TextNode style={{ flexShrink: 1, color: fg, fontSize: small ? 11 : theme.fontSize.xs, fontWeight: "500" }} numberOfLines={1}>
        {children}
      </TextNode>
    </>
  );
  const box: ViewStyle = {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    flexShrink: 1,
    height: small ? 20 : 32,
    gap: small ? 4 : 6,
    paddingLeft: small ? 8 : 12,
    paddingRight: onRemove ? (small ? 4 : 6) : small ? 8 : 12,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderStyle: dashed ? "dashed" : "solid",
    borderColor: on ? withAlpha(accent, 0.3) : theme.colors.border,
    backgroundColor: on ? withAlpha(accent, 0.1) : theme.colors.muted,
    opacity: disabled ? 0.5 : 1,
  };
  const slop = Math.ceil((theme.touchTarget - (small ? 20 : 32)) / 2);

  if (onRemove) {
    const text = typeof children === "string" ? children : "";
    const dim = small ? 16 : 20;
    return (
      <View testID={testID} accessibilityState={{ disabled }} style={[box, style]}>
        {body}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={removeLabel ?? (text ? (removeItem ? removeItem(text) : `${l.remove} ${text}`) : l.remove)}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onRemove}
          hitSlop={Math.ceil((theme.touchTarget - dim) / 2)}
          testID={testID ? `${testID}-remove` : undefined}
          style={{ width: dim, height: dim, borderRadius: dim / 2, alignItems: "center", justifyContent: "center" }}
        >
          <Text style={{ color: fg, fontSize: small ? 12 : 14, lineHeight: small ? 14 : 16 }}>×</Text>
        </Pressable>
      </View>
    );
  }

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={slop}
        testID={testID}
        style={[box, style]}
      >
        {body}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={[box, style]}>
      {body}
    </View>
  );
}
