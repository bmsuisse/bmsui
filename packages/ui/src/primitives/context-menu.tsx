import { ContextMenu as ContextMenuPrimitive } from "@base-ui/react/context-menu";
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode, Ref } from "react";
import { forwardRef } from "react";
import {
  MenuCheckboxItem,
  type MenuCheckboxItemProps,
  MenuContent,
  type MenuContentProps,
  MenuGroup,
  MenuItem,
  type MenuItemProps,
  MenuLabel,
  MenuPortal,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
  useLevelOption,
  useMenuLevel,
  useMenuOpen,
} from "../lib/menuCompat";
import { MOTION_CHECK_ENTER, popupEnterMotion } from "../lib/motion";
import { openState, slot } from "../lib/radixCompat";
import { cn } from "../lib/utils";

/**
 * ContextMenu: the menu that opens on right-click (and long-press on
 * touch) over `ContextMenuTrigger`. Same look as `DropdownMenu`. Never make it
 * the only way to reach an action: touch and keyboard users need a visible
 * control too (a "⋯" `DropdownMenu` with the same items).
 */
export function ContextMenu({
  onOpenChange,
  modal: _modal,
  dir: _dir,
  children,
}: {
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  dir?: "ltr" | "rtl";
  children?: ReactNode;
}) {
  const { rootProps, provide } = useMenuLevel(undefined, false, onOpenChange);
  return <ContextMenuPrimitive.Root {...rootProps}>{provide(children)}</ContextMenuPrimitive.Root>;
}

export const ContextMenuTrigger = /* @__PURE__ */ forwardRef<
  HTMLSpanElement,
  ComponentPropsWithoutRef<"span"> & { asChild?: boolean; disabled?: boolean }
>(function ContextMenuTrigger({ asChild, disabled = false, children, ...props }, ref) {
  useLevelOption("disabled", disabled);
  return (
    <ContextMenuPrimitive.Trigger
      ref={ref as Ref<HTMLDivElement>}
      data-state={openState(useMenuOpen())}
      data-disabled={disabled ? "" : undefined}
      {...(props as ComponentPropsWithoutRef<"div">)}
      {...(asChild ? slot(true, children) : { render: <span />, children })}
    />
  );
});

export const ContextMenuGroup = MenuGroup;
export const ContextMenuPortal = MenuPortal;
export const ContextMenuSub = MenuSub;
export const ContextMenuRadioGroup = MenuRadioGroup;

const SURFACE = `z-50 max-h-[var(--available-height,calc(100dvh-2rem))] min-w-[8rem] max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto rounded-md border border-foreground/10 bg-popover p-1 text-popover-foreground shadow-md outline-none dark:border-border ${popupEnterMotion("--radix-context-menu-content-transform-origin")}`;
const ROW =
  "relative flex cursor-default select-none items-center gap-2 rounded-sm text-sm outline-none transition-colors duration-100 focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 motion-reduce:transition-none";

export const ContextMenuContent = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Omit<MenuContentProps, "side" | "sideOffset" | "align">
>(function ContextMenuContent({ className, collisionPadding = 8, ...props }, ref) {
    return (
      <MenuContent
      ref={ref}
      cssPrefix="context-menu"
      data-slot="context-menu-content"
      collisionPadding={collisionPadding}
      className={cn(SURFACE, className)}
      {...props}
    />
    );
  });

export const ContextMenuItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuItemProps & { danger?: boolean }>(
  function ContextMenuItem({ className, danger, ...props }, ref) {
    return (
      <MenuItem
        ref={ref}
        className={cn(
          ROW,
          "px-2 py-1.5",
          danger && "text-red-700 dark:text-red-300 focus:bg-destructive/10 focus:text-red-700 dark:focus:text-red-300",
          className,
        )}
        {...props}
      />
    );
  },
);

export const ContextMenuCheckboxItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuCheckboxItemProps>(
  function ContextMenuCheckboxItem({ className, ...props }, ref) {
    return (
      <MenuCheckboxItem
        ref={ref}
        indicator={<CheckIcon className={cn("h-4 w-4", MOTION_CHECK_ENTER)} />}
        className={cn(ROW, "py-1.5 pl-8 pr-2", className)}
        {...props}
      />
    );
  },
);

export const ContextMenuRadioItem = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Omit<ComponentPropsWithoutRef<typeof MenuRadioItem>, "indicator">
>(function ContextMenuRadioItem({ className, ...props }, ref) {
    return (
      <MenuRadioItem
      ref={ref}
      indicator={<span className={cn("block h-2 w-2 rounded-full bg-current", MOTION_CHECK_ENTER)} />}
      className={cn(ROW, "py-1.5 pl-8 pr-2", className)}
      {...props}
    />
    );
  });

export const ContextMenuSeparator = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuSeparator>>(
  function ContextMenuSeparator({ className, ...props }, ref) {
    return (
      <MenuSeparator ref={ref} className={cn("-mx-1 my-1 h-px bg-foreground/10 dark:bg-border", className)} {...props} />
    );
  },
);

export const ContextMenuLabel = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuLabel>>(
  function ContextMenuLabel({ className, ...props }, ref) {
    return (
      <MenuLabel ref={ref} className={cn("px-2 py-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />
    );
  },
);

export const ContextMenuShortcut = ({ className, ...props }: HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn("ml-auto pl-4 text-xs tracking-widest text-muted-foreground", className)} {...props} />
);

export const ContextMenuSubTrigger = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuSubTrigger>>(
  function ContextMenuSubTrigger({ className, children, ...props }, ref) {
    return (
      <MenuSubTrigger
        ref={ref}
        className={cn(ROW, "px-2 py-1.5 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground", className)}
        {...props}
      >
        {children}
        <ChevronRightIcon aria-hidden="true" className="ml-auto h-4 w-4" />
      </MenuSubTrigger>
    );
  },
);

export const ContextMenuSubContent = /* @__PURE__ */ forwardRef<HTMLDivElement, Omit<MenuContentProps, "side" | "align">>(
  function ContextMenuSubContent({ className, collisionPadding = 8, ...props }, ref) {
    return (
      <MenuContent
        ref={ref}
        cssPrefix="context-menu"
        data-slot="context-menu-sub-content"
        collisionPadding={collisionPadding}
        className={cn(SURFACE, className)}
        {...props}
      />
    );
  },
);
