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

const OverlayContext = createContext<OverlayState | null>(null);

export function useOverlay(): OverlayState {
  const state = useContext(OverlayContext);
  if (!state) throw new Error("Overlay parts (Trigger, Content, Close, …) must be rendered inside their root component.");
  return state;
}

/** Controlled (`open`) or uncontrolled (`defaultOpen`) open state, shared with the parts below. */
export function OverlayRoot({ open, defaultOpen = false, onOpenChange, children }: OverlayRootProps) {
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
  return <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>;
}

export interface OverlayActionProps extends Omit<PressableProps, "children"> {
  /** Use the single child element as the pressable (e.g. a `Button`) instead of wrapping it. */
  asChild?: boolean;
  children?: ReactNode;
}

/** Trigger and Close: a pressable that runs `action` with the open state. */
export function OverlayAction({
  action,
  asChild = false,
  children,
  onPress,
  ...rest
}: OverlayActionProps & { action: (state: OverlayState) => void }) {
  const state = useOverlay();
  const press = (event: GestureResponderEvent) => {
    onPress?.(event);
    action(state);
  };
  if (asChild && isValidElement(children)) {
    const child = children as ReactElement<{ onPress?: (event: GestureResponderEvent) => void }>;
    return cloneElement(child, {
      onPress: (event: GestureResponderEvent) => {
        child.props.onPress?.(event);
        press(event);
      },
    });
  }
  return (
    <Pressable accessibilityRole="button" {...rest} onPress={press}>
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
