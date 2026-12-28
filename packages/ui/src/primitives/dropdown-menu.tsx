import { Menu } from "@base-ui/react/menu";
import { CheckIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode } from "react";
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
  useMenuLevel,
  useMenuOpen,
} from "../lib/menuCompat";
import { MOTION_CHECK_ENTER, popupEnterMotion } from "../lib/motion";
import { openState, slot } from "../lib/radixCompat";
import { cn } from "../lib/utils";

export function DropdownMenu({
  open,
  defaultOpen,
  onOpenChange,
  modal = true,
  dir: _dir,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  dir?: "ltr" | "rtl";
  children?: ReactNode;
}) {
  const { rootProps, provide } = useMenuLevel(open, defaultOpen, onOpenChange);
  return (
    <Menu.Root {...rootProps} modal={modal}>
      {provide(children)}
    </Menu.Root>
  );
}

export const DropdownMenuTrigger = /* @__PURE__ */ forwardRef<
  HTMLButtonElement,
  ComponentPropsWithoutRef<"button"> & { asChild?: boolean }
>(function DropdownMenuTrigger({ asChild, children, ...props }, ref) {
    return (
      <Menu.Trigger
      ref={ref}
      data-state={openState(useMenuOpen())}
      {...props}
      {...slot(asChild, children, { button: true })}
    />
    );
  });

export const DropdownMenuGroup = MenuGroup;
export const DropdownMenuPortal = MenuPortal;
export const DropdownMenuSub = MenuSub;
export const DropdownMenuRadioGroup = MenuRadioGroup;

export const DropdownMenuContent = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuContentProps>(
  function DropdownMenuContent({ className, sideOffset = 4, collisionPadding = 8, ...props }, ref) {
    return (
      <MenuContent
        ref={ref}
        cssPrefix="dropdown-menu"
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-50 max-h-[var(--available-height,calc(100dvh-2rem))] min-w-[8rem] max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none",
          popupEnterMotion("--radix-dropdown-menu-content-transform-origin"),
          className,
        )}
        {...props}
      />
    );
  },
);

export const DropdownMenuItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuItemProps & { danger?: boolean }>(
  function DropdownMenuItem({ className, danger, ...props }, ref) {
    return (
      <MenuItem
        ref={ref}
        className={cn(
          "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors duration-100 focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 motion-reduce:transition-none",
          danger && "text-red-700 dark:text-red-300 focus:bg-destructive/10 focus:text-red-700 dark:focus:text-red-300",
          className,
        )}
        {...props}
      />
    );
  },
);

export const DropdownMenuCheckboxItem = /* @__PURE__ */ forwardRef<HTMLDivElement, MenuCheckboxItemProps>(
  function DropdownMenuCheckboxItem({ className, ...props }, ref) {
    return (
      <MenuCheckboxItem
        ref={ref}
        indicator={<CheckIcon className={cn("h-4 w-4", MOTION_CHECK_ENTER)} />}
        className={cn(
          "relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors duration-100 focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 motion-reduce:transition-none",
          className,
        )}
        {...props}
      />
    );
  },
);

export const DropdownMenuRadioItem = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Omit<ComponentPropsWithoutRef<typeof MenuRadioItem>, "indicator">
>(function DropdownMenuRadioItem({ className, ...props }, ref) {
    return (
      <MenuRadioItem
      ref={ref}
      indicator={<span className={cn("block h-2 w-2 rounded-full bg-current", MOTION_CHECK_ENTER)} />}
      className={cn(
        "relative flex cursor-default select-none items-center gap-2 rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors duration-100 focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
    );
  });

export const DropdownMenuSeparator = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuSeparator>>(
  function DropdownMenuSeparator({ className, ...props }, ref) {
    return (
      <MenuSeparator ref={ref} className={cn("-mx-1 my-1 h-px bg-muted", className)} {...props} />
    );
  },
);

export const DropdownMenuLabel = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuLabel>>(
  function DropdownMenuLabel({ className, ...props }, ref) {
    return (
      <MenuLabel ref={ref} className={cn("px-2 py-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />
    );
  },
);

export const DropdownMenuShortcut = ({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) => (
  <span className={cn("ml-auto text-xs tracking-widest text-muted-foreground", className)} {...props} />
);

export const DropdownMenuSubTrigger = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<typeof MenuSubTrigger>>(
  function DropdownMenuSubTrigger({ className, children, ...props }, ref) {
    return (
      <MenuSubTrigger
        ref={ref}
        className={cn(
          "flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors duration-100 focus:bg-accent focus:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground motion-reduce:transition-none",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronRightIcon className="ml-auto h-4 w-4" />
      </MenuSubTrigger>
    );
  },
);

export const DropdownMenuSubContent = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  Omit<MenuContentProps, "side" | "align">
>(function DropdownMenuSubContent({ className, ...props }, ref) {
    return (
      <MenuContent
      ref={ref}
      cssPrefix="dropdown-menu"
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 max-h-[var(--available-height,calc(100dvh-2rem))] min-w-[8rem] max-w-[calc(100vw-1rem)] overflow-x-hidden overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none",
        popupEnterMotion("--radix-dropdown-menu-content-transform-origin"),
        className,
      )}
      {...props}
    />
    );
  });
