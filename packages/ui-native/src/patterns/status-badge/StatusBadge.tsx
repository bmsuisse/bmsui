import type { ViewProps } from "react-native";
import { Badge } from "../../primitives/badge";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import type { ToneName } from "../../theme/theme";

export type StatusTone = ToneName;

/** Built-in status vocabulary, matched case-insensitively against `status.toLowerCase()`. */
const DEFAULT_TONE_MAP: Record<string, StatusTone> = {
  active: "success",
  approved: "success",
  completed: "success",
  paid: "success",
  done: "success",
  pending: "warning",
  draft: "warning",
  in_review: "warning",
  inreview: "warning",
  rejected: "error",
  failed: "error",
  cancelled: "error",
  canceled: "error",
  overdue: "error",
  inactive: "neutral",
  archived: "neutral",
  new: "info",
};

/** Title-cases a raw status value and replaces underscores/hyphens with spaces, e.g. `"in_review"` -> `"In Review"`. */
export function deriveStatusLabel(status: string): string {
  return status
    .replace(/[_-]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/** Resolution order: explicit `tone` > caller's `toneMap` (case-insensitive) > built-in map > `neutral`. */
export function resolveStatusTone(status: string, tone?: StatusTone, toneMap?: Record<string, StatusTone>): StatusTone {
  if (tone) return tone;
  const key = status.toLowerCase();
  if (toneMap) {
    for (const [candidate, candidateTone] of Object.entries(toneMap)) {
      if (candidate.toLowerCase() === key) return candidateTone;
    }
  }
  // Own keys only: `"constructor"` or `"__proto__"` must not resolve through Object.prototype.
  return Object.prototype.hasOwnProperty.call(DEFAULT_TONE_MAP, key) ? (DEFAULT_TONE_MAP[key] as StatusTone) : "neutral";
}

export interface StatusBadgeProps extends Omit<ViewProps, "children"> {
  /** Raw status value from the caller's domain, e.g. `"pending"`, `"APPROVED"`, `"in_review"`. */
  status: string;
  /** Overrides the displayed text. Defaults to a title-cased derivation of `status`. */
  label?: string;
  /** Explicit tone; skips `toneMap` and the built-in map. */
  tone?: StatusTone;
  /** Caller-supplied status-to-tone mapping (case-insensitive keys). */
  toneMap?: Record<string, StatusTone>;
  /** `sm` is a compact pill for list rows. @default "md" */
  size?: "sm" | "md";
  /** Capitals with wider letter-spacing, for source/channel tags. @default false */
  uppercase?: boolean;
}

/** A status-to-colour pill; see the web `StatusBadge`. */
export function StatusBadge({ status, label, tone, toneMap, size = "md", uppercase = false, style, ...props }: StatusBadgeProps) {
  const { tones, space } = useTheme();
  const colors = tones[resolveStatusTone(status, tone, toneMap)];
  return (
    <Badge
      variant="outline"
      {...props}
      style={[
        { backgroundColor: colors.background, borderColor: "transparent" },
        size === "sm" ? { paddingHorizontal: space.sm, paddingVertical: 0 } : null,
        style,
      ]}
    >
      <TextNode
        style={{
          color: colors.foreground,
          fontSize: size === "sm" ? 10.5 : 12,
          fontWeight: uppercase ? "600" : "500",
          letterSpacing: uppercase ? 0.6 : 0,
          textTransform: uppercase ? "uppercase" : "none",
        }}
      >
        {label ?? deriveStatusLabel(status)}
      </TextNode>
    </Badge>
  );
}
