import { cloneElement, createContext, isValidElement, useCallback, useContext, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Pressable, ScrollView, View } from "react-native";
import type { GestureResponderEvent, PressableProps, ScrollViewProps, ViewProps } from "react-native";
import { useIntegratedI18n } from "../i18n/locale";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";
import type { TextProps } from "./text";
import { TextNode } from "./textNode";

// Internal building blocks of Dialog, Sheet, DropdownMenu and Popover: one open-state context and shared parts. Not exported.

export interface OverlayRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Accepted for web compatibility; overlays are always modal on a phone. */
  modal?: boolean;
  /** Accepted for web compatibility. */
  dir?: "ltr" | "rtl";
  children?: ReactNode;
}

export interface OverlayState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

/** One context per family, so a `DialogClose` inside a `Popover` still closes the dialog. */
export type OverlayFamily = "dialog" | "sheet" | "menu" | "popover";

const CONTEXTS: Record<OverlayFamily, React.Context<OverlayState | null>> = {
  dialog: createContext<OverlayState | null>(null),
  sheet: createContext<OverlayState | null>(null),
  menu: createContext<OverlayState | null>(null),
  popover: createContext<OverlayState | null>(null),
};

export function useOverlay(family: OverlayFamily): OverlayState {
  const state = useContext(CONTEXTS[family]);
  if (!state) throw new Error("Overlay parts (Trigger, Content, Close, …) must be rendered inside their root component.");
  return state;
}

/** Controlled (`open`) or uncontrolled (`defaultOpen`) open state, shared with the parts below. */
export function OverlayRoot({
  family,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: OverlayRootProps & { family: OverlayFamily }) {
  const [inner, setInner] = useState(defaultOpen);
  const controlled = open !== undefined;
  const current = controlled ? open : inner;
  const setOpen = useCallback(
    (next: boolean) => {
      if (!controlled) setInner(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange],
  );
  const value = useMemo(() => ({ open: current, setOpen }), [current, setOpen]);
  const Context = CONTEXTS[family];
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export interface OverlayActionProps extends Omit<PressableProps, "children"> {
  /** Use the single child element as the pressable (e.g. a `Button`) instead of wrapping it. */
  asChild?: boolean;
  children?: ReactNode;
}

/** Trigger and Close: a pressable that runs `action` with the open state. A disabled one does nothing, with or without `asChild`. */
export function OverlayAction({
  family,
  action,
  asChild = false,
  children,
  onPress,
  ...rest
}: OverlayActionProps & { family: OverlayFamily; action: (state: OverlayState) => void }) {
  const state = useOverlay(family);
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ onPress?: (event: GestureResponderEvent) => void; disabled?: boolean }>;
    const disabled = Boolean(rest.disabled) || Boolean(child.props.disabled);
    return cloneElement(child, {
      ...(rest.testID !== undefined ? { testID: rest.testID } : {}),
      ...(rest.accessibilityLabel !== undefined ? { accessibilityLabel: rest.accessibilityLabel } : {}),
      disabled,
      onPress: (event: GestureResponderEvent) => {
        if (disabled) return;
        child.props.onPress?.(event);
        onPress?.(event);
        action(state);
      },
    } as Partial<typeof child.props>);
  }
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onPress={(event) => {
        onPress?.(event);
        action(state);
      }}
    >
      <TextNode variant="label">{children}</TextNode>
    </Pressable>
  );
}

export const OverlayHeaderRow = ({ style, ...props }: ViewProps) => {
  const { space } = useTheme();
  return <View {...props} style={[{ gap: space.xs }, style]} />;
};

export const OverlayTitle = (props: Omit<TextProps, "variant">) => (
  <Text variant="title" accessibilityRole="header" {...props} />
);

export const OverlayDescription = (props: Omit<TextProps, "variant">) => <Text variant="muted" {...props} />;

export const OverlayBody = ({ style, ...props }: ScrollViewProps) => (
  <ScrollView keyboardShouldPersistTaps="handled" {...props} style={[{ flexGrow: 0 }, style]} />
);

export const OverlayFooter = ({ style, ...props }: ViewProps) => {
  const { space } = useTheme();
  return <View {...props} style={[{ flexDirection: "row", justifyContent: "flex-end", gap: space.sm }, style]} />;
};

/** The floating × of `showCloseButton`; the touch target is the theme minimum. */
export function FloatingClose({ onPress, testID }: { onPress: () => void; testID: string }) {
  const { touchTarget, space } = useTheme();
  const { t } = useIntegratedI18n();
  return (
    <Pressable
      testID={`${testID}-close`}
      accessibilityRole="button"
      accessibilityLabel={t("common.close")}
      onPress={onPress}
      style={{
        position: "absolute",
        top: space.xs,
        right: space.xs,
        zIndex: 1,
        minWidth: touchTarget,
        minHeight: touchTarget,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text variant="title" importantForAccessibility="no" accessibilityElementsHidden>
        ×
      </Text>
    </Pressable>
  );
}
