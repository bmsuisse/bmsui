import { useState } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { accentColor, renderIcon, withAlpha } from "../visual";
import type { NativeIcon } from "../visual";

export interface BottomNavigationItem {
  id: string;
  label: string;
  /** A node, or a component that receives `color`, `size` (26) and `strokeWidth`. */
  icon: NativeIcon;
  /** A number (capped by `maxBadge`), a short string, or `true` for a bare dot. */
  badge?: number | string | boolean;
  disabled?: boolean;
  /** Called when the item is pressed. (`onClick` on the web; there are no `href`/`renderLink` on native: navigate in the handler.) */
  onPress?: () => void;
  testID?: string;
}

export interface BottomNavigationLabels {
  /** Screen-reader text appended to a badge, e.g. "3 new". */
  badge: (badge: number | string) => string;
  /** Screen-reader text for a bare dot badge (`badge: true`). */
  dot: string;
  /** Visible text of a numeric badge above the cap, e.g. "99+". */
  overflow: (max: number) => string;
}

export const bottomNavigationLabelsFor = ({ t }: IntegratedI18n): BottomNavigationLabels => ({
  badge: (badge) => t("bottomNavigation.badge", { badge }),
  dot: t("bottomNavigation.dot"),
  overflow: (max) => t("bottomNavigation.overflow", { max }),
});

export const defaultBottomNavigationLabels: BottomNavigationLabels = /* @__PURE__ */ bottomNavigationLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface BottomNavigationProps extends Omit<ViewProps, "children" | "accessibilityRole" | "accessibilityLabel"> {
  items: BottomNavigationItem[];
  /** Id of the current destination (controlled). `null` = none; omit for uncontrolled. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  /** Centre slot between the items, typically a `BottomNavigationAction`. */
  action?: ReactNode;
  /** Largest number shown in a badge before it reads "99+". @default 99 */
  maxBadge?: number;
  labels?: Partial<BottomNavigationLabels>;
  /** Accessible name of the tab bar (`aria-label` on the web). */
  accessibilityLabel: string;
  /** The device's bottom safe-area inset in dp, added as padding. @default 0 */
  bottomInset?: number;
  /** Accepted for web parity; the active pill does not fade on native. */
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

function badgeText(badge: number | string | boolean | undefined, max: number, overflow: (max: number) => string): string | null {
  if (badge === undefined || badge === false || badge === 0 || badge === "") return null;
  if (badge === true) return "";
  if (typeof badge === "number") return badge > max ? overflow(max) : String(badge);
  return badge;
}

/** Phone tab bar: 2–5 destinations with icon, label and badge, an optional centre action, bottom-inset padding and 44dp+ tap targets. */
export function BottomNavigation({
  items,
  value,
  defaultValue = null,
  onValueChange,
  action,
  maxBadge = 99,
  labels,
  accessibilityLabel,
  bottomInset = 0,
  animated: _animated,
  style,
  ...props
}: BottomNavigationProps) {
  const theme = useTheme();
  const l = useLabels(bottomNavigationLabelsFor, labels);
  const [inner, setInner] = useState<string | null>(defaultValue);
  const current = value !== undefined ? value : inner;
  const half = Math.ceil(items.length / 2);
  const dense = items.length + (action != null ? 1 : 0) >= 5;
  const accent = accentColor(theme);

  const renderItem = (item: BottomNavigationItem) => {
    const active = item.id === current;
    const text = badgeText(item.badge, maxBadge, l.overflow);
    const disabled = Boolean(item.disabled);
    const spoken = text === null ? null : item.badge === true ? l.dot : l.badge(item.badge as number | string);
    return (
      <Pressable
        key={item.id}
        accessibilityRole="tab"
        accessibilityLabel={spoken === null ? item.label : `${item.label}, ${spoken}`}
        accessibilityState={{ selected: active, disabled }}
        disabled={disabled}
        onPress={() => {
          item.onPress?.();
          if (value === undefined) setInner(item.id);
          onValueChange?.(item.id);
        }}
        testID={item.testID}
        style={{
          flex: 1,
          minWidth: 0,
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 4,
          paddingHorizontal: 2,
          paddingTop: 8,
          paddingBottom: 6,
          opacity: disabled ? 0.5 : 1,
        }}
      >
        <View
          testID={item.testID ? `${item.testID}-pill` : undefined}
          style={{
            height: 32,
            width: 56,
            maxWidth: "100%",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: theme.radius.pill,
            backgroundColor: active ? withAlpha(accent, theme.scheme === "dark" ? 0.2 : 0.1) : "transparent",
          }}
        >
          <View accessibilityElementsHidden importantForAccessibility="no">
            {renderIcon(item.icon, active ? accent : theme.colors.mutedForeground, 26, active ? 2 : 1.6)}
          </View>
          {text === null ? null : text === "" ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no"
              testID="bottom-navigation-dot"
              style={{ position: "absolute", top: 0, left: "50%", marginLeft: 9, width: 10, height: 10, borderRadius: 5, backgroundColor: "#dc2626", borderWidth: 2, borderColor: theme.colors.background }}
            />
          ) : (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no"
              style={{
                position: "absolute",
                top: -4,
                left: "50%",
                marginLeft: 6,
                minWidth: 18,
                minHeight: 18,
                paddingHorizontal: 4,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: theme.radius.pill,
                backgroundColor: "#b91c1c",
                borderWidth: 2,
                borderColor: theme.colors.background,
              }}
            >
              <Text style={{ color: "#ffffff", fontSize: 11, lineHeight: 13, fontWeight: "600", fontVariant: ["tabular-nums"] }}>{text}</Text>
            </View>
          )}
        </View>
        <TextNode
          numberOfLines={1}
          style={{
            maxWidth: "100%",
            textAlign: "center",
            fontSize: dense ? 11 : 13,
            fontWeight: active ? "600" : "500",
            color: active ? theme.colors.foreground : theme.colors.mutedForeground,
          }}
        >
          {item.label}
        </TextNode>
      </Pressable>
    );
  };

  return (
    <View
      {...props}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          flexDirection: "row",
          alignItems: "stretch",
          minHeight: 72 + bottomInset,
          paddingBottom: bottomInset,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
          backgroundColor: theme.colors.background,
        },
        style,
      ]}
    >
      {items.slice(0, half).map(renderItem)}
      {action != null ? <View style={{ alignItems: "center", justifyContent: "center", paddingHorizontal: 8 }}>{action}</View> : null}
      {items.slice(half).map(renderItem)}
    </View>
  );
}

export interface BottomNavigationActionProps extends Omit<PressableProps, "children" | "style"> {
  /** A node, or a component that receives `color`, `size` (28) and `strokeWidth`. */
  icon: NativeIcon;
  /** Accessible name (the button is icon-only). */
  label: string;
  style?: StyleProp<ViewStyle>;
}

/** The round primary button for `BottomNavigation`'s centre `action` slot ("+", quick actions). */
export function BottomNavigationAction({ icon, label, disabled, accessibilityState, style, ...props }: BottomNavigationActionProps) {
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
          width: 52,
          height: 52,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius.pill,
          backgroundColor: colors.primary,
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {renderIcon(icon, colors.primaryForeground, 28, 2.25)}
    </Pressable>
  );
}
