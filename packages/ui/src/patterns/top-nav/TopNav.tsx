import type { ComponentPropsWithoutRef, ElementType, ReactElement, ReactNode } from "react";
import { useScrollOverflow } from "../../hooks/useScrollOverflow";
import { cn } from "../../lib/utils";
import type { NavIconProps } from "../sidebar/NavItem";

export interface TopNavProps {
  /** Names the `<nav>` landmark. Give it when the page has more than one navigation. */
  "aria-label"?: string;
  /** Before the items and outside the `<nav>` landmark, e.g. a logo or product name. */
  start?: ReactNode;
  /** After the items, pushed to the far edge and outside the landmark, e.g. search or a user menu. */
  end?: ReactNode;
  /** `TopNavItem`s. */
  children: ReactNode;
  className?: string;
}

/**
 * Horizontal app navigation: a bar of icon + label items, the current page marked in the nav accent.
 * For apps whose shell is a top bar instead of a `Sidebar`; on phones use `BottomNavigation`. Items
 * that don't fit scroll sideways instead of wrapping. Colors come from the `--sidebar` (bar) and
 * `--nav-primary` (current item) tokens, so a brand can theme them like the sidebar.
 */
export function TopNav({ start, end, children, className, "aria-label": ariaLabel }: TopNavProps): ReactElement {
  const { ref, left, right } = useScrollOverflow<HTMLElement>();
  const mask =
    left || right
      ? `linear-gradient(to right, ${left ? "transparent, black 2rem" : "black"}, ${right ? "black calc(100% - 2rem), transparent" : "black"})`
      : undefined;
  return (
    <div className={cn("flex min-w-0 items-center gap-3 border-b bg-sidebar px-3", className)}>
      {start}
      <nav
        ref={ref}
        aria-label={ariaLabel}
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
        className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:thin]"
      >
        <ul className="flex w-max items-stretch gap-0.5">{children}</ul>
      </nav>
      {end}
    </div>
  );
}

export type TopNavItemProps<T extends ElementType = "a"> = {
  /** The element (or router `Link`) this renders as, e.g. `as={Link} to="/customers"`. @default "a" */
  as?: T;
  icon?: ElementType<NavIconProps>;
  label: ReactNode;
  /** Marks the current page (`aria-current="page"`, bold label, accent icon and an underline). The caller computes it from its own router. */
  active?: boolean;
  /** After the label, e.g. a count `Badge`. */
  badge?: ReactNode;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className">;

/** One destination in a `TopNav`. Polymorphic via `as`, like `NavItem`: a plain `<a>` by default or a router's `Link`. */
export function TopNavItem<T extends ElementType = "a">({
  as,
  icon: Icon,
  label,
  active = false,
  badge,
  className,
  ...rest
}: TopNavItemProps<T>): ReactElement {
  const Comp = (as ?? "a") as ElementType;
  return (
    <li className="flex">
      <Comp
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm [font-size:var(--nav-item-font-size,0.875rem)] font-[weight:var(--nav-item-font-weight,500)] transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          "after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-nav-primary after:opacity-0 after:transition-opacity",
          active
            ? "font-[weight:var(--nav-item-active-font-weight,600)] text-foreground after:opacity-100"
            : "text-foreground/70 hover:bg-muted/60 hover:text-foreground",
          className,
        )}
        {...rest}
      >
        {Icon && <Icon className={cn("size-5 shrink-0", active && "text-nav-primary")} strokeWidth={active ? 2 : 1.75} aria-hidden />}
        <span>{label}</span>
        {badge}
      </Comp>
    </li>
  );
}
