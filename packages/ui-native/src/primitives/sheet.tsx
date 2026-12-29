import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Animated, Modal, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import type { ViewProps } from "react-native";
import { useKeyboardOffset } from "../hooks/useKeyboardOffset";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useTheme } from "../theme/BmsThemeProvider";
import {
  FloatingClose,
  OverlayAction,
  OverlayBody,
  OverlayDescription,
  OverlayFooter,
  OverlayHeaderRow,
  OverlayRoot,
  OverlayTitle,
  useOverlay,
} from "./overlay";
import type { OverlayActionProps, OverlayFamily, OverlayRootProps } from "./overlay";
import { OverlayHeader } from "./overlayHeader";

const DURATION = 250;

/** Root of a bottom sheet: holds the open state (`open`/`onOpenChange`, or `defaultOpen`). Renders nothing itself. */
export function Sheet(props: OverlayRootProps) {
  return <OverlayRoot family="sheet" {...props} />;
}

export function SheetTrigger(props: OverlayActionProps) {
  return <OverlayAction family="sheet" {...props} action={({ open, setOpen }) => setOpen(!open)} />;
}

export function SheetClose(props: OverlayActionProps) {
  return <OverlayAction family="sheet" {...props} action={({ setOpen }) => setOpen(false)} />;
}

/** Web compatibility: a sheet always renders in its own modal layer, so there is nothing to portal. */
export function SheetPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

export interface SheetContentProps extends ViewProps {
  /** @internal Which overlay root provides the open state (`DropdownMenu` reuses this component). */
  family?: OverlayFamily;
  /** Accepted for web compatibility; the native sheet always slides up from the bottom. */
  side?: "top" | "bottom" | "left" | "right";
  /** Extra space under the sheet, e.g. the home-indicator inset from `react-native-safe-area-context`. @default 0 */
  bottomInset?: number;
  /** `false` ignores backdrop taps and Android back. @default true */
  dismissable?: boolean;
  /** A floating close button (only while `dismissable`). @default true */
  showCloseButton?: boolean;
  /** Lift the sheet above the software keyboard. @default true */
  keyboardAware?: boolean;
  /** The backdrop is `${testID}-backdrop`, the modal `${testID}-modal`. @default "sheet" */
  testID?: string;
}

/** The bottom sheet of a `Sheet`: slides up (instantly with reduced motion), stays above the keyboard. */
export function SheetContent({
  side: _side,
  family = "sheet",
  bottomInset = 0,
  dismissable = true,
  showCloseButton = true,
  keyboardAware = true,
  testID = "sheet",
  style,
  children,
  ...rest
}: SheetContentProps) {
  const { colors, radius, space } = useTheme();
  const keyboard = useKeyboardOffset();
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const { open, setOpen } = useOverlay(family);
  const [mounted, setMounted] = useState(open);
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    if (open) setMounted(true);
    if (reduced) {
      progress.setValue(open ? 1 : 0);
      if (!open) setMounted(false);
      return;
    }
    const animation = Animated.timing(progress, { toValue: open ? 1 : 0, duration: DURATION, useNativeDriver: true });
    animation.start(({ finished }) => {
      if (finished && !open) setMounted(false);
    });
    return () => animation.stop();
  }, [open, reduced, progress]);

  const close = () => {
    if (dismissable) setOpen(false);
  };

  return (
    <Modal testID={`${testID}-modal`} transparent animationType="none" visible={mounted} onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end", paddingBottom: keyboardAware ? keyboard : 0 }}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: progress }]}
        />
        <Pressable testID={`${testID}-backdrop`} accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <Animated.View
          {...rest}
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          style={[
            {
              maxHeight: "90%",
              gap: space.md,
              padding: space.lg,
              paddingBottom: space.lg + bottomInset,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              borderWidth: 1,
              borderBottomWidth: 0,
              borderColor: colors.border,
              backgroundColor: colors.popover,
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
            },
            style,
          ]}
        >
          {showCloseButton && dismissable ? <FloatingClose testID={testID} onPress={close} /> : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

export const SheetHeader = OverlayHeaderRow;
export const SheetTitle = OverlayTitle;
export const SheetDescription = OverlayDescription;
export const SheetBody = OverlayBody;
export const SheetFooter = OverlayFooter;

export interface SheetPanelProps {
  open: boolean;
  /** Called with `false` on backdrop tap and Android back (unless `dismissable` is `false`). */
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Action row under the content. */
  footer?: ReactNode;
  /** Extra space under the sheet, e.g. the home-indicator inset from `react-native-safe-area-context`. @default 0 */
  bottomInset?: number;
  /** `false` ignores backdrop taps and Android back. @default true */
  dismissable?: boolean;
  /** The backdrop is `${testID}-backdrop`. @default "sheet" */
  testID?: string;
}

/** A `Sheet` from props instead of parts: title, description, content and footer. Fully controlled. */
export function SheetPanel({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  bottomInset = 0,
  dismissable = true,
  testID = "sheet",
}: SheetPanelProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent testID={testID} bottomInset={bottomInset} dismissable={dismissable} showCloseButton={false}>
        <OverlayHeader title={title} dismissable={dismissable} onClose={() => onOpenChange(false)} testID={testID} />
        {description ? <SheetDescription>{description}</SheetDescription> : null}
        {children ? <SheetBody>{children}</SheetBody> : null}
        {footer ? <SheetFooter>{footer}</SheetFooter> : null}
      </SheetContent>
    </Sheet>
  );
}
