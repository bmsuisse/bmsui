import type { ReactNode } from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { DialogContent } from "./dialog";
import type { DialogContentProps } from "./dialog";
import { OverlayAction, OverlayRoot } from "./overlay";
import type { OverlayActionProps, OverlayRootProps } from "./overlay";

// The web Popover as a small centered card in a modal layer: a phone has no room for an anchored popup.

/** Root of a popover: holds the open state (`open`/`onOpenChange`, or `defaultOpen`). */
export function Popover(props: OverlayRootProps) {
  return <OverlayRoot family="popover" {...props} />;
}

export function PopoverTrigger(props: OverlayActionProps) {
  return <OverlayAction family="popover" {...props} action={({ open, setOpen }) => setOpen(!open)} />;
}

export interface PopoverContentProps extends Omit<DialogContentProps, "showCloseButton" | "family"> {
  /** Accepted for web compatibility; the card is always centered. */
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
}

/** The popover card. Backdrop tap and Android back close it. @default testID "popover" */
export function PopoverContent({
  align: _align,
  side: _side,
  sideOffset: _sideOffset,
  testID = "popover",
  style,
  ...rest
}: PopoverContentProps) {
  const { space } = useTheme();
  return (
    <DialogContent
      {...rest}
      family="popover"
      testID={testID}
      showCloseButton={false}
      style={[{ maxWidth: 320, padding: space.md, gap: space.sm }, style]}
    />
  );
}

export interface PopoverAnchorProps extends ViewProps {
  /** Render the single child element as the anchor instead of a wrapping `View`. */
  asChild?: boolean;
  children?: ReactNode;
}

/** Web compatibility: marks where the popover points to. Natively the card is centered, so this only renders its child. */
export function PopoverAnchor({ asChild = false, children, ...rest }: PopoverAnchorProps) {
  if (asChild) return <>{children}</>;
  return <View {...rest}>{children}</View>;
}
