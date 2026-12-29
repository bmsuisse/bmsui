import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { PressableProps, ScrollViewProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { useControllable } from "../hooks/useControllable";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";
import { TextNode } from "./textNode";

export type TabsVariant = "pill" | "underline" | "chips";
export type TabsCountTone = "danger" | "warning";

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
  variant: TabsVariant;
}

const TabsContext = /* @__PURE__ */ createContext<TabsContextValue | null>(null);

function useTabs(): TabsContextValue {
  const context = useContext(TabsContext);
  if (!context) throw new Error("Tabs parts must be rendered inside <Tabs>");
  return context;
}

export interface TabsProps extends ViewProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** @default "pill" */
  variant?: TabsVariant;
}

/** Tabs with the web API: `Tabs` > `TabsList` > `TabsTrigger`s, and one `TabsContent` per value. */
export function Tabs({ value: valueProp, defaultValue = "", onValueChange, variant = "pill", children, ...props }: TabsProps) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const context = useMemo(() => ({ value, setValue, variant }), [value, setValue, variant]);
  return (
    <TabsContext.Provider value={context}>
      <View {...props}>{children}</View>
    </TabsContext.Provider>
  );
}

/** The row of triggers; scrolls sideways when they do not fit. */
export function TabsList({ style, contentContainerStyle, children, ...props }: ScrollViewProps) {
  const { colors, radius, space } = useTheme();
  const { variant } = useTabs();
  const frame: Record<TabsVariant, ViewStyle> = {
    pill: { alignSelf: "flex-start", maxWidth: "100%", padding: 3, borderRadius: radius.lg, backgroundColor: colors.muted },
    underline: { borderBottomWidth: 1, borderBottomColor: colors.border },
    chips: {},
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      {...props}
      style={[{ flexGrow: 0 }, frame[variant], style]}
      contentContainerStyle={[{ alignItems: "center", gap: variant === "pill" ? 0 : space.sm }, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  );
}

export interface TabsTriggerProps extends Omit<PressableProps, "children" | "style"> {
  value: string;
  /** A number in a small pill after the label (open items, unread…). `0` is shown. */
  count?: number;
  /** Colours the count pill. */
  countTone?: TabsCountTone;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** One tab; pressing it selects its `value`. */
export function TabsTrigger({ value, count, countTone, disabled = false, children, style, onPress, ...props }: TabsTriggerProps) {
  const { colors, tones, radius, space, fontSize, touchTarget } = useTheme();
  const tabs = useTabs();
  const active = tabs.value === value;
  const countColors =
    countTone === "danger"
      ? { bg: tones.error.background, fg: tones.error.foreground }
      : countTone === "warning"
        ? { bg: tones.warning.background, fg: tones.warning.foreground }
        : { bg: colors.muted, fg: colors.mutedForeground };
  const variantStyle: ViewStyle =
    tabs.variant === "pill"
      ? { borderRadius: radius.md, backgroundColor: active ? colors.background : "transparent" }
      : tabs.variant === "underline"
        ? { borderBottomWidth: 2, borderBottomColor: active ? colors.primary : "transparent" }
        : {
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: active ? colors.primary : colors.border,
            backgroundColor: active ? colors.primary : "transparent",
          };
  const labelColor = active ? (tabs.variant === "chips" ? colors.primaryForeground : colors.foreground) : colors.mutedForeground;
  return (
    <Pressable
      accessibilityRole="tab"
      {...props}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={(event) => {
        tabs.setValue(value);
        onPress?.(event);
      }}
      style={[
        {
          minHeight: tabs.variant === "pill" ? 34 : touchTarget,
          paddingHorizontal: space.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: space.xs,
          opacity: disabled ? 0.5 : 1,
        },
        variantStyle,
        style,
      ]}
    >
      <TextNode style={{ color: labelColor, fontWeight: active ? "600" : "500", fontSize: fontSize.sm }}>{children}</TextNode>
      {count === undefined ? null : (
        <View style={{ minWidth: 18, paddingHorizontal: 6, borderRadius: radius.pill, backgroundColor: countColors.bg, alignItems: "center" }}>
          <Text style={{ color: countColors.fg, fontSize: fontSize.xs }}>{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

export interface TabsContentProps extends ViewProps {
  value: string;
}

/** The panel of one tab; only the active one is mounted. */
export function TabsContent({ value, ...props }: TabsContentProps) {
  return useTabs().value === value ? <View {...props} /> : null;
}
