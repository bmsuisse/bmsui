import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/** `font-[weight:var(--x)]` (themed weights) is a weight, not a font family, to the merge. */
const twMerge = /* @__PURE__ */ extendTailwindMerge({
  extend: { classGroups: { "font-weight": [{ font: [(value: string) => value.startsWith("[weight:")] }] } },
});

/** Merges conditional class names, then dedupes conflicting Tailwind utility classes. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
