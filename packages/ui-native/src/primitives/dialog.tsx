import { Modal, Pressable, StyleSheet, View } from "react-native";
import type { ViewProps } from "react-native";
import type { ReactNode } from "react";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useKeyboardOffset } from "../hooks/useKeyboardOffset";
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

/** Root of a dialog: holds the open state (`open`/`onOpenChange`, or `defaultOpen`). Renders nothing itself. */
export function Dialog(props: OverlayRootProps) {
  return <OverlayRoot family="dialog" {...props} />;
}

export function DialogTrigger(props: OverlayActionProps) {
  return <OverlayAction family="dialog" {...props} action={({ open, setOpen }) => setOpen(!open)} />;
}

export function DialogClose(props: OverlayActionProps) {
  return <OverlayAction family="dialog" {...props} action={({ setOpen }) => setOpen(false)} />;
}

export interface DialogContentProps extends ViewProps {
  /** `false` ignores backdrop taps and Android back, e.g. while a request is pending. @default true */
  dismissable?: boolean;
  /** A floating close button (only while `dismissable`). @default true */
  showCloseButton?: boolean;
  /** The backdrop is `${testID}-backdrop`, the modal `${testID}-modal`. @default "dialog" */
  testID?: string;
  /** @internal Which overlay root provides the open state (`Popover` reuses this component). */
  family?: OverlayFamily;
}

/** The centered modal of a `Dialog`, lifted above the keyboard. */
export function DialogContent({
  family = "dialog",
  dismissable = true,
  showCloseButton = true,
  testID = "dialog",
  style,
  children,
  ...rest
}: DialogContentProps) {
  const { colors, radius, space } = useTheme();
  const keyboard = useKeyboardOffset();
  const { open, setOpen } = useOverlay(family);
  const reduced = useReducedMotion();
  const close = () => {
    if (dismissable) setOpen(false);
  };
  return (
    <Modal testID={`${testID}-modal`} transparent animationType={reduced ? "none" : "fade"} visible={open} onRequestClose={close} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: space.lg,
          paddingBottom: space.lg + keyboard,
          backgroundColor: colors.overlay,
        }}
      >
        <Pressable testID={`${testID}-backdrop`} accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <View
          {...rest}
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          style={[
            {
              width: "100%",
              maxWidth: 420,
              maxHeight: "85%",
              gap: space.md,
              padding: space.lg,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.popover,
            },
            style,
          ]}
        >
          {showCloseButton && dismissable ? <FloatingClose testID={testID} onPress={close} /> : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

export const DialogHeader = OverlayHeaderRow;
export const DialogTitle = OverlayTitle;
export const DialogDescription = OverlayDescription;
export const DialogBody = OverlayBody;
export const DialogFooter = OverlayFooter;

export interface DialogPanelProps {
  open: boolean;
  /** Called with `false` on backdrop tap and Android back (unless `dismissable` is `false`). */
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Action row under the content, right-aligned. */
  footer?: ReactNode;
  /** `false` ignores backdrop taps and Android back, e.g. while a request is pending. @default true */
  dismissable?: boolean;
  /** The backdrop is `${testID}-backdrop`. @default "dialog" */
  testID?: string;
}

/** A `Dialog` from props instead of parts: title, description, content and footer. Fully controlled. */
export function DialogPanel({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  dismissable = true,
  testID = "dialog",
}: DialogPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent testID={testID} dismissable={dismissable} showCloseButton={false}>
        <OverlayHeader title={title} dismissable={dismissable} onClose={() => onOpenChange(false)} testID={testID} />
        {description ? <DialogDescription>{description}</DialogDescription> : null}
        {children ? <DialogBody>{children}</DialogBody> : null}
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}
