/**
 * Shared micro-animation helpers and Tailwind v4 class presets.
 *
 * Principles (Apple HIG + IBM Carbon Productive + Emil Kowalski / animations.dev):
 * - Productive speed: 100–200 ms; tactile press 100–150 ms, popups/dialogs/chips
 *   150 ms, larger reveals 200 ms.
 * - Compositor-first: animate opacity, scale, translate, rotate, color — never
 *   layout properties. Note Tailwind v4 compiles `scale-*`/`translate-*`/`rotate-*`
 *   to standalone CSS properties, so custom `transition-[...]` lists must name
 *   them explicitly (not `transform`).
 * - Origin-aware popups: scale from 95–97% (never 0) anchored to the trigger's
 *   transform-origin.
 * - Reduced motion: every preset removes spatial movement under
 *   `prefers-reduced-motion`, keeping at most an opacity fade or going instant.
 * - Zero dependencies: CSS transitions, Tailwind v4 `starting:`, `data-*`
 *   attributes, and the Web Animations API (degrades cleanly where unavailable,
 *   e.g. jsdom).
 */

export const EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";
export const EASE_IN = "cubic-bezier(0.4, 0, 1, 1)";

/** Backdrop scrim fade-in for dialogs. */
export const MOTION_OVERLAY_ENTER =
  "transition-opacity duration-150 ease-out starting:opacity-0 motion-reduce:transition-none";

/** Centered dialog entrance: subtle 97% -> 100% scale + fade (opacity-only under reduced motion). */
export const MOTION_DIALOG_ENTER =
  "transition-[opacity,scale,box-shadow] duration-150 ease-out starting:scale-[0.97] starting:opacity-0 motion-reduce:starting:scale-100 motion-reduce:transition-opacity";

/** Origin-aware entrance for floating surfaces (Popover, DropdownMenu, ContextMenu, Select, Tooltip). */
export function popupEnterMotion(
  originVar:
    | "--radix-popover-content-transform-origin"
    | "--radix-dropdown-menu-content-transform-origin"
    | "--radix-context-menu-content-transform-origin"
    | "--radix-select-content-transform-origin"
    | "--radix-tooltip-content-transform-origin",
  speed: "default" | "fast" = "default",
): string {
  const originClass =
    originVar === "--radix-popover-content-transform-origin"
      ? "origin-(--radix-popover-content-transform-origin)"
      : originVar === "--radix-dropdown-menu-content-transform-origin"
        ? "origin-(--radix-dropdown-menu-content-transform-origin)"
        : originVar === "--radix-context-menu-content-transform-origin"
          ? "origin-(--radix-context-menu-content-transform-origin)"
          : originVar === "--radix-select-content-transform-origin"
            ? "origin-(--radix-select-content-transform-origin)"
            : "origin-(--radix-tooltip-content-transform-origin)";
  const durationClass = speed === "fast" ? "duration-100" : "duration-150";
  return `${originClass} transition-[opacity,scale] ${durationClass} ease-out starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100 motion-reduce:transition-opacity`;
}

/** Pill/chip mount entrance: subtle 95% -> 100% scale + fade. */
export const MOTION_CHIP_ENTER =
  "transition-[color,background-color,border-color,opacity,scale] duration-150 ease-out starting:scale-95 starting:opacity-0 motion-reduce:starting:scale-100 motion-reduce:transition-none";

/** Inline reveal (validation error, alert banner, expanded group body): 4px drop + fade. */
export const MOTION_REVEAL_ENTER =
  "transition-[opacity,translate] duration-150 ease-out starting:-translate-y-1 starting:opacity-0 motion-reduce:starting:translate-y-0 motion-reduce:transition-opacity";

/** Checkmark / selection indicator pop-in. */
export const MOTION_CHECK_ENTER =
  "transition-[opacity,scale] duration-150 ease-out starting:scale-50 starting:opacity-0 motion-reduce:starting:scale-100 motion-reduce:transition-none";

/** Tactile active press feedback (2% scale down, disabled under reduced motion). */
export const MOTION_PRESS = "active:scale-[0.98] motion-reduce:active:scale-100";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

/** `el.animate(...)` when the Web Animations API exists, else `null`. */
export function animate(
  el: Element | null | undefined,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation | null {
  if (!el || typeof (el as HTMLElement).animate !== "function") return null;
  return (el as HTMLElement).animate(keyframes, options);
}
