import { ChevronDownIcon } from "@heroicons/react/16/solid";
import { type ElementType, type ReactNode, forwardRef, useState } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../../primitives/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../primitives/dropdown-menu";
import { LoadingSpinner } from "../loading-spinner/LoadingSpinner";

export interface DropdownButtonItem {
  id: string;
  label: ReactNode;
  onSelect: () => void;
  icon?: ElementType;
  disabled?: boolean;
  danger?: boolean;
}

export interface DropdownButtonProps {
  /** Label of the trigger button. */
  children: ReactNode;
  /** The alternatives in the menu. Empty renders nothing. */
  items: DropdownButtonItem[];
  variant?: "default" | "outline" | "secondary";
  size?: "xs" | "sm" | "default" | "lg";
  /** Leading icon of the trigger, e.g. a pencil on "Edit". */
  icon?: ElementType;
  /** Spinner in the trigger; the menu cannot be opened meanwhile. */
  loading?: boolean;
  disabled?: boolean;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
  /** On the trigger button; each item gets `${testid}-item-${item.id}`. */
  "data-testid"?: string;
}

/**
 * One button with a chevron that opens a menu of alternatives ("Edit" -> "Edit details", "Edit
 * prices"); there is no separate primary action (use `SplitButton` for that). The menu is a
 * `DropdownMenu`: Enter/Space/ArrowDown on the button opens it, Escape closes it and focus returns
 * to the button. The ref goes to the trigger `<button>`.
 */
export const DropdownButton = forwardRef<HTMLButtonElement, DropdownButtonProps>(
  (
    {
      children,
      items,
      variant = "default",
      size = "default",
      icon: Icon,
      loading = false,
      disabled = false,
      side = "bottom",
      align = "start",
      className,
      "data-testid": testId,
    },
    ref,
  ) => {
    const [open, setOpen] = useState(false);
    // A loading or disabled button cannot open the menu, and one that gets blocked while open closes it.
    const blocked = loading || disabled;
    if (items.length === 0) return null;
    return (
      <DropdownMenu open={open && !blocked} onOpenChange={(next) => setOpen(next && !blocked)}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={ref}
            type="button"
            variant={variant}
            size={size}
            disabled={disabled}
            aria-busy={loading || undefined}
            aria-disabled={loading || undefined}
            // Loading blocks interaction without the dimmed `disabled` look, so the spinner stays readable.
            className={cn("max-w-full min-w-0 aria-disabled:pointer-events-none", className)}
            data-testid={testId}
          >
            {loading ? <LoadingSpinner className="[&_svg]:text-current" /> : null}
            {Icon && !loading ? <Icon aria-hidden="true" /> : null}
            <span className="min-w-0 truncate">{children}</span>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side={side} align={align}>
          {items.map(({ id, label, onSelect, icon: ItemIcon, disabled: itemDisabled, danger }) => (
            <DropdownMenuItem
              key={id}
              disabled={itemDisabled}
              danger={danger}
              onSelect={onSelect}
              data-testid={testId ? `${testId}-item-${id}` : undefined}
            >
              {ItemIcon ? <ItemIcon aria-hidden="true" className="size-4 shrink-0" /> : null}
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  },
);
DropdownButton.displayName = "DropdownButton";
