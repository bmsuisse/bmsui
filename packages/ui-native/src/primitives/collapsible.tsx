import { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { useControllable } from "../hooks/useControllable";
import { TextNode } from "./textNode";

interface CollapsibleContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
}

const CollapsibleContext = /* @__PURE__ */ createContext<CollapsibleContextValue | null>(null);

/** The state of the enclosing `Collapsible` (also used by `CollapsibleSection`). */
export function useCollapsible(): CollapsibleContextValue {
  const context = useContext(CollapsibleContext);
  if (!context) throw new Error("Collapsible parts must be rendered inside <Collapsible>");
  return context;
}

export interface CollapsibleProps extends ViewProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
}

/** One trigger shows or hides one region. For a titled section with chevron and count use `CollapsibleSection`. */
export function Collapsible({ open: openProp, defaultOpen = false, onOpenChange, disabled = false, ...props }: CollapsibleProps) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const context = useMemo(() => ({ open, setOpen, disabled }), [open, setOpen, disabled]);
  return (
    <CollapsibleContext.Provider value={context}>
      <View {...props} />
    </CollapsibleContext.Provider>
  );
}

export interface CollapsibleTriggerProps extends Omit<PressableProps, "children" | "style"> {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Toggles the enclosing `Collapsible`. Plain text children are wrapped in a themed `Text`. */
export function CollapsibleTrigger({ children, style, onPress, disabled: ownDisabled, ...props }: CollapsibleTriggerProps) {
  const { open, setOpen, disabled: groupDisabled } = useCollapsible();
  const disabled = groupDisabled || Boolean(ownDisabled);
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      accessibilityState={{ expanded: open, disabled }}
      disabled={disabled}
      onPress={(event) => {
        setOpen(!open);
        onPress?.(event);
      }}
      style={[{ opacity: disabled ? 0.6 : 1 }, style]}
    >
      <TextNode>{children}</TextNode>
    </Pressable>
  );
}

export interface CollapsibleContentProps extends ViewProps {
  /** Keep the content mounted (hidden) while closed, so form state inside survives. Costs memory. @default false */
  forceMount?: boolean;
}

/** The region; unmounted while closed unless `forceMount`. */
export function CollapsibleContent({ forceMount = false, style, ...props }: CollapsibleContentProps) {
  const { open } = useCollapsible();
  if (!open && !forceMount) return null;
  return <View {...props} style={[open ? null : { display: "none" }, style]} />;
}
