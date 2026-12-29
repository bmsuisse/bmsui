import { createElement } from "react";
import type { ComponentType, ReactNode } from "react";
import type { Theme, ToneName } from "../theme/theme";

/** What an icon component receives on native: the colour and size the host component wants. */
export interface NativeIconProps {
  color: string;
  size: number;
  strokeWidth?: number;
}

/** A rendered node, or a component (the web API passes an SVG component) that gets `color` and `size`. */
export type NativeIcon = ReactNode | ComponentType<NativeIconProps>;

export function renderIcon(icon: NativeIcon, color: string, size: number, strokeWidth?: number): ReactNode {
  return typeof icon === "function" ? createElement(icon, { color, size, strokeWidth }) : icon;
}

/** `color` with an alpha (0..1): hex `#rrggbb` gets two more digits, anything else is returned unchanged. */
export function withAlpha(color: string, alpha: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  return `${color}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}

/** The accent used for text and fills on a tinted surface: `primary` on light, `ring` on dark (web `text-primary dark:text-ring`). */
export function accentColor(theme: Theme): string {
  return theme.scheme === "dark" ? theme.colors.ring : theme.colors.primary;
}

/** Solid colour of a status dot: the tone's border colour, muted text colour for `neutral`. */
export function toneDotColor(theme: Theme, tone: ToneName): string {
  return tone === "neutral" ? theme.colors.mutedForeground : theme.tones[tone].border;
}
