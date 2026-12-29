import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { OverlayAction, OverlayRoot, useOverlay } from "./overlay";
import type { OverlayActionProps, OverlayRootProps } from "./overlay";
import { SheetBody, SheetContent } from "./sheet";
import type { SheetContentProps } from "./sheet";
import { Text } from "./text";
import type { TextProps } from "./text";
import { TextNode } from "./textNode";

// The web DropdownMenu as a bottom sheet list: a phone has no anchored popup. Sub-menus (DropdownMenuSub*) are not ported.

/** Root of a menu: holds the open state (`open`/`onOpenChange`, or `defaultOpen`). */
export function DropdownMenu(props: OverlayRootProps) {
  return <OverlayRoot family="menu" {...props} />;
}

export function DropdownMenuTrigger(props: OverlayActionProps) {
  return <OverlayAction family="menu" {...props} action={({ open, setOpen }) => setOpen(!open)} />;
}

/** Web compatibility: the menu always renders in its own modal layer. */
export function DropdownMenuPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

export interface DropdownMenuContentProps extends Omit<SheetContentProps, "showCloseButton" | "side" | "family"> {
  /** Accepted for web compatibility; the list always fills the bottom sheet. */
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
}

/** The menu list in a bottom sheet; backdrop tap and Android back close it. @default testID "dropdown-menu" */
export function DropdownMenuContent({
  align: _align,
  side,
  sideOffset: _sideOffset,
  testID = "dropdown-menu",
  children,
  ...rest
}: DropdownMenuContentProps) {
  return (
    <SheetContent accessibilityRole="menu" {...rest} family="menu" side={side} testID={testID} showCloseButton={false}>
      <SheetBody>{children}</SheetBody>
    </SheetContent>
  );
}

/** What `onSelect` receives; call `preventDefault()` to keep the menu open. */
export interface MenuSelectEvent {
  readonly defaultPrevented: boolean;
  preventDefault: () => void;
}

function createSelectEvent(): MenuSelectEvent & { defaultPrevented: boolean } {
  const event = {
    defaultPrevented: false,
    preventDefault() {
      event.defaultPrevented = true;
    },
  };
  return event;
}

/** Runs `onSelect`, then closes the menu unless the handler prevented it. */
function useSelect(onSelect?: (event: MenuSelectEvent) => void): () => void {
  const { setOpen } = useOverlay("menu");
  return () => {
    const event = createSelectEvent();
    onSelect?.(event);
    if (!event.defaultPrevented) setOpen(false);
  };
}

interface MenuRowProps extends Omit<PressableProps, "children" | "style" | "onPress" | "role"> {
  children?: ReactNode;
  role: "menuitem" | "checkbox" | "radio";
  checked?: boolean;
  destructive?: boolean;
  onPress: () => void;
}

function MenuRow({ children, role, checked, destructive = false, disabled = false, onPress, ...rest }: MenuRowProps) {
  const { colors, radius, space, touchTarget } = useTheme();
  return (
    <Pressable
      {...rest}
      accessibilityRole={role}
      accessibilityState={{ disabled, ...(role === "menuitem" ? {} : { checked }) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: touchTarget,
        flexDirection: "row",
        alignItems: "center",
        gap: space.sm,
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        backgroundColor: pressed ? colors.muted : "transparent",
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {role === "menuitem" ? null : (
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ width: space.lg }}>
          {checked ? (role === "radio" ? "●" : "✓") : ""}
        </Text>
      )}
      <TextNode variant="body" style={destructive ? { color: colors.destructive } : undefined}>
        {children}
      </TextNode>
    </Pressable>
  );
}

type RowBase = Omit<MenuRowProps, "role" | "checked" | "onPress" | "destructive">;

export interface DropdownMenuItemProps extends RowBase {
  /** Called on press; `event.preventDefault()` keeps the menu open. */
  onSelect?: (event: MenuSelectEvent) => void;
  variant?: "default" | "destructive";
}

export function DropdownMenuItem({ onSelect, variant = "default", ...rest }: DropdownMenuItemProps) {
  const select = useSelect(onSelect);
  return <MenuRow {...rest} role="menuitem" destructive={variant === "destructive"} onPress={select} />;
}

export interface DropdownMenuCheckboxItemProps extends RowBase {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  onSelect?: (event: MenuSelectEvent) => void;
}

export function DropdownMenuCheckboxItem({
  checked = false,
  onCheckedChange,
  onSelect,
  ...rest
}: DropdownMenuCheckboxItemProps) {
  const select = useSelect(onSelect);
  return (
    <MenuRow
      {...rest}
      role="checkbox"
      checked={checked}
      onPress={() => {
        onCheckedChange?.(!checked);
        select();
      }}
    />
  );
}

interface RadioState {
  value?: string;
  onValueChange?: (value: string) => void;
}

const RadioContext = createContext<RadioState | null>(null);

export interface DropdownMenuRadioGroupProps extends ViewProps {
  value?: string;
  onValueChange?: (value: string) => void;
}

export function DropdownMenuRadioGroup({ value, onValueChange, ...rest }: DropdownMenuRadioGroupProps) {
  return (
    <RadioContext.Provider value={{ value, onValueChange }}>
      <View accessibilityRole="radiogroup" {...rest} />
    </RadioContext.Provider>
  );
}

export interface DropdownMenuRadioItemProps extends RowBase {
  value: string;
  onSelect?: (event: MenuSelectEvent) => void;
}

export function DropdownMenuRadioItem({ value, onSelect, ...rest }: DropdownMenuRadioItemProps) {
  const group = useContext(RadioContext);
  const select = useSelect(onSelect);
  return (
    <MenuRow
      {...rest}
      role="radio"
      checked={group?.value === value}
      onPress={() => {
        group?.onValueChange?.(value);
        select();
      }}
    />
  );
}

export function DropdownMenuLabel(props: Omit<TextProps, "variant">) {
  const { space } = useTheme();
  return <Text variant="small" accessibilityRole="header" {...props} style={[{ paddingHorizontal: space.md, paddingVertical: space.xs }, props.style]} />;
}

export function DropdownMenuSeparator({ style, ...props }: ViewProps) {
  const { colors, space } = useTheme();
  return (
    <View
      importantForAccessibility="no"
      {...props}
      style={[{ height: 1, marginVertical: space.xs, backgroundColor: colors.border }, style]}
    />
  );
}

export function DropdownMenuGroup(props: ViewProps) {
  return <View {...props} />;
}

/** A muted hint at the end of an item row (`⌘K` on web; rarely useful on a phone). */
export function DropdownMenuShortcut({ style, ...props }: Omit<TextProps, "variant">) {
  return <Text variant="small" {...props} style={[{ marginLeft: "auto" }, style]} />;
}
