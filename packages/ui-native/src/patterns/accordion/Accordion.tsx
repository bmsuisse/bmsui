import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { useControllable } from "../../hooks/useControllable";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";

export type AccordionVariant = "plain" | "card";

interface AccordionContextValue {
  isOpen: (value: string) => boolean;
  toggle: (value: string) => void;
  disabled: boolean;
  variant: AccordionVariant;
}

const AccordionContext = /* @__PURE__ */ createContext<AccordionContextValue | null>(null);
const ItemContext = /* @__PURE__ */ createContext<{ value: string; open: boolean; disabled: boolean } | null>(null);

function useAccordion(): AccordionContextValue {
  const context = useContext(AccordionContext);
  if (!context) throw new Error("Accordion parts must be rendered inside <Accordion>");
  return context;
}

function useItem(): { value: string; open: boolean; disabled: boolean } {
  const context = useContext(ItemContext);
  if (!context) throw new Error("AccordionTrigger and AccordionContent must be rendered inside <AccordionItem>");
  return context;
}

type AccordionValueProps =
  | {
      type: "single";
      value?: string;
      defaultValue?: string;
      onValueChange?: (value: string) => void;
      /** Allow closing the open item. @default false */
      collapsible?: boolean;
    }
  | {
      type: "multiple";
      value?: string[];
      defaultValue?: string[];
      onValueChange?: (value: string[]) => void;
    };

export type AccordionProps = Omit<ViewProps, "children"> &
  AccordionValueProps & {
    children?: ReactNode;
    disabled?: boolean;
    /** `plain` (default): hairlines between the items. `card`: one bordered box, divider between items. */
    variant?: AccordionVariant;
    /** Accepted for web parity; height changes are not animated on native in v1. */
    animated?: boolean;
  };

const asList = (value: string | string[] | undefined): string[] | undefined =>
  value === undefined ? undefined : Array.isArray(value) ? value : value ? [value] : [];

/** A stack of titled panels where the user opens one (`type="single"`, add `collapsible` to allow closing it) or several. */
export function Accordion(props: AccordionProps) {
  const { disabled = false, variant = "plain", animated: _animated, children, style, ...rest } = props;
  const { colors, radius } = useTheme();
  const {
    type,
    value: _value,
    defaultValue: _defaultValue,
    onValueChange: _onValueChange,
    ...viewProps
  } = rest as typeof rest & { collapsible?: boolean };
  const collapsible = props.type === "single" && Boolean(props.collapsible);
  const [open, setOpen] = useControllable<string[]>(asList(props.value), asList(props.defaultValue) ?? [], (next) => {
    if (props.type === "single") props.onValueChange?.(next[0] ?? "");
    else props.onValueChange?.(next);
  });
  const context = useMemo<AccordionContextValue>(
    () => ({
      isOpen: (value) => open.includes(value),
      toggle: (value) => {
        if (open.includes(value)) {
          if (type === "multiple") setOpen(open.filter((item) => item !== value));
          else if (collapsible) setOpen([]);
        } else setOpen(type === "multiple" ? [...open, value] : [value]);
      },
      disabled,
      variant,
    }),
    [open, setOpen, type, collapsible, disabled, variant],
  );
  const card = variant === "card";
  return (
    <AccordionContext.Provider value={context}>
      <View
        {...(viewProps as ViewProps)}
        style={[card ? { borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, overflow: "hidden" } : null, style]}
      >
        {card ? <View style={{ marginTop: -1 }}>{children}</View> : children}
      </View>
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends ViewProps {
  value: string;
  disabled?: boolean;
}

export function AccordionItem({ value, disabled: itemDisabled, style, ...props }: AccordionItemProps) {
  const { colors } = useTheme();
  const accordion = useAccordion();
  const open = accordion.isOpen(value);
  const disabled = Boolean(itemDisabled) || accordion.disabled;
  const context = useMemo(() => ({ value, open, disabled }), [value, open, disabled]);
  const border: ViewStyle =
    accordion.variant === "card"
      ? { borderTopWidth: 1, borderTopColor: colors.border }
      : { borderBottomWidth: 1, borderBottomColor: colors.border };
  return (
    <ItemContext.Provider value={context}>
      <View {...props} style={[border, style]} />
    </ItemContext.Provider>
  );
}

export interface AccordionTriggerProps extends Omit<PressableProps, "children" | "style"> {
  children?: ReactNode;
  /** One muted line under the title. */
  description?: ReactNode;
  /** Leading visual. */
  icon?: ReactNode;
  /** Trailing text or badge before the chevron. */
  meta?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function AccordionTrigger({ children, description, icon, meta, style, onPress, disabled: ownDisabled, ...props }: AccordionTriggerProps) {
  const { colors, space, fontSize, touchTarget } = useTheme();
  const accordion = useAccordion();
  const { value, open, disabled: itemDisabled } = useItem();
  const disabled = itemDisabled || Boolean(ownDisabled);
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      accessibilityState={{ expanded: open, disabled }}
      disabled={disabled}
      onPress={(event) => {
        accordion.toggle(value);
        onPress?.(event);
      }}
      style={[
        { minHeight: touchTarget, flexDirection: "row", alignItems: "center", gap: space.sm, paddingVertical: space.sm, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {icon}
      <View style={{ flex: 1 }}>
        <TextNode style={{ fontWeight: "500" }}>{children}</TextNode>
        {description === undefined || description === null ? null : <Text variant="small">{description}</Text>}
      </View>
      {meta === undefined || meta === null ? null : <TextNode variant="small">{meta}</TextNode>}
      <Text
        importantForAccessibility="no"
        accessibilityElementsHidden
        style={{ color: colors.mutedForeground, fontSize: fontSize.md, transform: [{ rotate: open ? "90deg" : "0deg" }] }}
      >
        ›
      </Text>
    </Pressable>
  );
}

export interface AccordionContentProps extends ViewProps {
  /** Keep mounted (hidden) while closed so form state inside survives. Costs memory. @default false */
  forceMount?: boolean;
}

export function AccordionContent({ forceMount = false, style, ...props }: AccordionContentProps) {
  const { space } = useTheme();
  const { open } = useItem();
  if (!open && !forceMount) return null;
  return <View {...props} style={[{ paddingBottom: space.md }, open ? null : { display: "none" }, style]} />;
}
