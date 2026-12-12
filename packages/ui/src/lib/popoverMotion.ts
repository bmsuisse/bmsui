import { popupEnterMotion } from "./motion";
import { cn } from "./utils";

/**
 * Class for a popover that holds a calendar. Enter: fade + scale from the trigger side (using the
 * positioner's transform origin). When `animated` is `false`, explicitly disables `PopoverContent`'s
 * default entrance motion.
 */
export const popoverMotion = (animated: boolean): string =>
  cn(
    "w-auto p-0",
    animated
      ? popupEnterMotion("--radix-popover-content-transform-origin")
      : "transition-none starting:scale-100 starting:opacity-100",
  );
