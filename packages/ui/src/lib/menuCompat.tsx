import { Menu } from "@base-ui/react/menu";
import type { BaseUIEvent } from "@base-ui/react/types";
import { useRender } from "@base-ui/react/use-render";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  checkedState,
  DismissProvider,
  useAutoFocus,
  openState,
  type RadixDismissProps,
  type RadixFocusProps,
  type RadixPositionProps,
  radixVars,
  slot,
  splitPosition,
  useControllable,
  useDismissBridge,
  useDismissCallbacks,
} from "./radixCompat";
import { useIsomorphicLayoutEffect } from "./useIsomorphicLayoutEffect";

// Radix's DropdownMenu/ContextMenu API on Base UI's Menu, shared by both primitives (ui 0.32.0).

interface LevelOptions {
  loop: boolean;
  disabled: boolean;
}
interface Level {
  open: boolean;
  setOptions: (update: (options: LevelOptions) => LevelOptions) => void;
}
const LevelContext = /* @__PURE__ */ createContext<Level>({ open: false, setOptions: () => {} });

/** Open state of a menu or submenu; parts below read it for Radix's `data-state`. */
export function useMenuLevel(open: boolean | undefined, defaultOpen = false, onOpenChange?: (open: boolean) => void) {
  const [isOpen, setOpen] = useControllable(open, defaultOpen, onOpenChange);
  const dismiss = useDismissBridge((next: boolean, _details: { reason: string; event: Event; cancel: () => void }) =>
    setOpen(next),
  );
  const [options, setOptions] = useState<LevelOptions>({ loop: false, disabled: false });
  const levelValue = useMemo(() => ({ open: isOpen, setOptions }), [isOpen]);
  return {
    rootProps: { open: isOpen, onOpenChange: dismiss.onOpenChange, loopFocus: options.loop, disabled: options.disabled },
    provide: (children: ReactNode) => (
      <DismissProvider value={dismiss.ref}>
        <LevelContext.Provider value={levelValue}>{children}</LevelContext.Provider>
      </DismissProvider>
    ),
  };
}

export const useMenuOpen = () => useContext(LevelContext).open;

/** Radix put `loop` on the content and `disabled` on the context trigger; Base UI wants both on the root. */
export function useLevelOption<K extends keyof LevelOptions>(key: K, value: LevelOptions[K]) {
  const { setOptions } = useContext(LevelContext);
  useIsomorphicLayoutEffect(
    () => setOptions((options) => (options[key] === value ? options : { ...options, [key]: value })),
    [key, value, setOptions],
  );
}

type PortalOptions = { container?: HTMLElement | null; forceMount?: true };
const PortalContext = /* @__PURE__ */ createContext<PortalOptions>({});

/** The content parts portal themselves; this only hands them `container` / `forceMount`. */
export function MenuPortal({ children, ...options }: PortalOptions & { children?: ReactNode }) {
  return <PortalContext.Provider value={options}>{children}</PortalContext.Provider>;
}

export type MenuContentProps = ComponentPropsWithoutRef<"div"> &
  RadixPositionProps &
  RadixDismissProps &
  Pick<RadixFocusProps, "onCloseAutoFocus"> & { loop?: boolean; forceMount?: true };

export const MenuContent = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuContentProps & { cssPrefix: string }>(
  function MenuContent(
    {
      cssPrefix,
      loop = false,
      forceMount,
      onCloseAutoFocus,
      onEscapeKeyDown,
      onPointerDownOutside,
      onFocusOutside,
      onInteractOutside,
      ...props
    },
    ref,
  ) {
    const open = useMenuOpen();
    const portal = useContext(PortalContext);
    useLevelOption("loop", loop);
  useDismissCallbacks({ onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside });
    const autoFocus = useAutoFocus({ onCloseAutoFocus }, ref);
    const { position, rest } = splitPosition(props);
    return (
      <Menu.Portal container={portal.container} keepMounted={forceMount ?? portal.forceMount}>
        <Menu.Positioner {...position} style={radixVars(cssPrefix)}>
          <Menu.Popup data-state={openState(open)} {...autoFocus} {...rest} />
        </Menu.Positioner>
      </Menu.Portal>
    );
  },
);

type ClickEvent = BaseUIEvent<MouseEvent<HTMLDivElement>>;
type ItemBase = Omit<ComponentPropsWithoutRef<"div">, "onSelect"> & {
  disabled?: boolean;
  /** Radix: runs on click / Enter; `event.preventDefault()` keeps the menu open. */
  onSelect?: (event: Event) => void;
  textValue?: string;
};

// Radix order: the item's onClick, then a cancelable "menu.itemSelect" on the item, then the toggle.
function selectOnClick(onClick: ItemBase["onClick"], onSelect: ItemBase["onSelect"], toggle?: () => void) {
  return (event: ClickEvent) => {
    onClick?.(event);
    if (event.defaultPrevented) return event.preventBaseUIHandler();
    const select = new CustomEvent("menu.itemSelect", { bubbles: true, cancelable: true });
    if (onSelect) event.currentTarget.addEventListener("menu.itemSelect", onSelect, { once: true });
    event.currentTarget.dispatchEvent(select);
    toggle?.();
    if (select.defaultPrevented) event.preventBaseUIHandler();
  };
}

export type MenuItemProps = ItemBase & { asChild?: boolean };

export const MenuItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuItemProps>(
  function MenuItem({ asChild, children, onClick, onSelect, textValue, ...props }, ref) {
    return (
      <Menu.Item
        ref={ref}
        label={textValue}
        onClick={selectOnClick(onClick, onSelect)}
        {...props}
        {...slot(asChild, children)}
      />
    );
  },
);

const indicatorBox = "absolute left-2 flex h-3.5 w-3.5 items-center justify-center";

export type MenuCheckboxItemProps = ItemBase & {
  checked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
};

export const MenuCheckboxItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuCheckboxItemProps & { indicator: ReactNode }>(
  function MenuCheckboxItem({ indicator, checked = false, onCheckedChange, children, onClick, onSelect, textValue, ...props }, ref) {
    return (
      <Menu.CheckboxItem
        ref={ref}
        label={textValue}
        checked={checked === true}
        closeOnClick
        aria-checked={checked === "indeterminate" ? "mixed" : checked}
        data-state={checkedState(checked)}
        onClick={selectOnClick(onClick, onSelect, () => onCheckedChange?.(checked === "indeterminate" || !checked))}
        {...props}
      >
        <span className={indicatorBox}>{checked !== false && <span data-state={checkedState(checked)}>{indicator}</span>}</span>
        {children}
      </Menu.CheckboxItem>
    );
  },
);

const RadioContext = /* @__PURE__ */ createContext<{ value?: string; onValueChange?: (value: string) => void }>({});

export const MenuRadioGroup = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Omit<ComponentPropsWithoutRef<"div">, "defaultValue"> & {
    value?: string;
    onValueChange?: (value: string) => void;
    asChild?: boolean;
  }
>(function MenuRadioGroup({ value, onValueChange, asChild, children, ...props }, ref) {
    const radioValue = useMemo(() => ({ value, onValueChange }), [value, onValueChange]);
    return (
      <RadioContext.Provider value={radioValue}>
      {/* Kept controlled: Radix's group never changes its own value. */}
      <Menu.RadioGroup ref={ref} value={value ?? null} {...props} {...slot(asChild, children)} />
    </RadioContext.Provider>
    );
  });

export const MenuRadioItem = /* @__PURE__ */ forwardRef<HTMLDivElement, ItemBase & { value: string; indicator: ReactNode }>(
  function MenuRadioItem({ indicator, value, children, onClick, onSelect, textValue, ...props }, ref) {
    const group = useContext(RadioContext);
    const checked = group.value === value;
    return (
      <Menu.RadioItem
        ref={ref}
        value={value}
        label={textValue}
        closeOnClick
        data-state={checkedState(checked)}
        onClick={selectOnClick(onClick, onSelect, () => group.onValueChange?.(value))}
        {...props}
      >
        <span className={indicatorBox}>{checked && <span data-state="checked">{indicator}</span>}</span>
        {children}
      </Menu.RadioItem>
    );
  },
);

export function MenuSub({
  open,
  defaultOpen,
  onOpenChange,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: ReactNode;
}) {
  const { rootProps, provide } = useMenuLevel(open, defaultOpen, onOpenChange);
  // Radix closes the whole menu on Escape in a submenu; Base UI only the submenu by default.
  return (
    <Menu.SubmenuRoot closeParentOnEsc {...rootProps}>
      {provide(children)}
    </Menu.SubmenuRoot>
  );
}

export const MenuSubTrigger = /* @__PURE__ */ forwardRef<HTMLDivElement, Omit<ItemBase, "onSelect">>(function MenuSubTrigger({ textValue, ...props }, ref) {
                                                                                       return (
                                                                                         <Menu.SubmenuTrigger ref={ref} label={textValue} data-state={openState(useMenuOpen())} {...props} />
                                                                                       );
                                                                                     });

type PartProps = ComponentPropsWithoutRef<"div"> & { asChild?: boolean };

export const MenuGroup = /* @__PURE__ */ forwardRef<HTMLDivElement, PartProps>(function MenuGroup({ asChild, children, ...props }, ref) {
                                                                 return (
                                                                   <Menu.Group ref={ref} {...props} {...slot(asChild, children)} />
                                                                 );
                                                               });

export const MenuSeparator = /* @__PURE__ */ forwardRef<HTMLDivElement, PartProps>(function MenuSeparator({ asChild, children, ...props }, ref) {
                                                                     return (
                                                                       <Menu.Separator ref={ref} {...props} {...slot(asChild, children)} />
                                                                     );
                                                                   });

/** A plain caption like Radix's (Base UI's GroupLabel only works inside a Group). */
export const MenuLabel = /* @__PURE__ */ forwardRef<HTMLDivElement, PartProps>(function MenuLabel({ asChild, children, ...props }, ref) {
                                                                 return (
                                                                   useRender({
      defaultTagName: "div",
      render: asChild ? (children as ReactElement) : undefined,
      ref,
      props: asChild ? props : { ...props, children },
    })
                                                                 );
                                                               },
);
