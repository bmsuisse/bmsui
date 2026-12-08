import { type ButtonHTMLAttributes, type ComponentType, forwardRef, type SVGProps } from "react";
import { cn } from "../../lib/utils";

export interface FabProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Accessible name; also shown next to the icon when `extended`. */
  label: string;
  /** Icon + label pill ("+ New task") instead of a round icon button. */
  extended?: boolean;
  /** Sit above a `BottomNavigation` (72px + safe area) instead of the screen's bottom edge. */
  aboveBottomNavigation?: boolean;
}

/**
 * Floating action button: the one primary action of a phone screen, fixed to the
 * bottom right ("Record a visit", "+ Appointment"). Pass `className="static"` to
 * place it yourself. For the action inside the tab bar use `BottomNavigationAction`.
 */
export const Fab = forwardRef<HTMLButtonElement, FabProps>(function Fab(
  { icon: Icon, label, extended = false, aboveBottomNavigation = false, className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={extended ? undefined : label}
      className={cn(
        "fixed right-4 z-40 flex h-14 shrink-0 touch-manipulation items-center justify-center gap-2 rounded-[var(--radius-pill,9999px)] bg-primary text-primary-foreground shadow-lg outline-none transition-[background-color,scale] hover:bg-primary/90 active:scale-95 motion-reduce:transition-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50",
        // ponytail: fixed 72px = BottomNavigation's minimum height; large text or `hideFrom` breakpoints need a className override.
        aboveBottomNavigation
          ? "bottom-[calc(72px_+_env(safe-area-inset-bottom)_+_1rem)]"
          : "bottom-[calc(env(safe-area-inset-bottom)_+_1rem)]",
        extended ? "max-w-[calc(100vw-2rem)] px-5 text-sm font-semibold" : "w-14",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" strokeWidth={2} className="size-6" />
      {extended && <span className="min-w-0 truncate">{label}</span>}
    </button>
  );
});
Fab.displayName = "Fab";
