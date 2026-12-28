import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import type { ReactElement, ReactNode } from "react";
import { MOTION_REVEAL_ENTER } from "../../lib/motion";
import { cn } from "../../lib/utils";

export type AlertBoxVariant = "error" | "warning" | "info" | "success";

export interface AlertBoxProps {
  /** Determines the color scheme and the default icon. */
  variant: AlertBoxVariant;
  /** Optional bold heading line shown above the body content. */
  title?: string;
  /** Body text/content. Always rendered. */
  children: ReactNode;
  className?: string;
  /**
   * Overrides the default variant icon entirely. Pass `null` to hide the
   * icon. Defaults to a variant-specific heroicons icon.
   */
  icon?: ReactNode;
}

// `error` borders/background reuse the shared `destructive` theme token, but the text
// color is a fixed red rather than `text-destructive` because that token is tuned for
// solid button fills, not small text on a tinted background, and fails WCAG AA contrast
// there. `warning`/`info`/`success` have no equivalent tokens in @bmsuisse/ui's theme (it
// only defines background/foreground/primary/muted/popover/accent/destructive/border/
// input/ring), so these three variants use fixed Tailwind palette colors instead of theme
// tokens. A consumer app with different brand colors will need to override these via
// `className`.
const variantStyles: Record<AlertBoxVariant, string> = {
  error: "border-destructive bg-destructive/10 text-red-800 dark:text-red-300",
  warning: "border-amber-500 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  info: "border-sky-500 bg-sky-500/10 text-sky-800 dark:text-sky-300",
  success: "border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
};

const defaultIcons: Record<AlertBoxVariant, ReactElement> = {
  error: <ExclamationCircleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />,
  warning: <ExclamationTriangleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />,
  info: <InformationCircleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />,
  success: <CheckCircleIcon className="h-4 w-4 shrink-0" aria-hidden="true" />,
};

export const AlertBox = ({ variant, title, children, className, icon }: AlertBoxProps): ReactElement => {
  const resolvedIcon = icon === undefined ? defaultIcons[variant] : icon;

  return (
    <div className={cn("min-w-0 max-w-full rounded-md border p-3 text-sm", variantStyles[variant], MOTION_REVEAL_ENTER, className)}>
      <div className="flex min-w-0 flex-row items-start gap-2">
        {resolvedIcon != null && <span className="mt-0.5 shrink-0">{resolvedIcon}</span>}
        <div className="flex min-w-0 flex-1 flex-col gap-1 break-words [overflow-wrap:anywhere]">
          {title && <p className="font-bold">{title}</p>}
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
};
