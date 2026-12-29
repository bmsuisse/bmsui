import { View } from "react-native";
import type { ViewProps } from "react-native";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import type { StatusTone } from "../status-badge/StatusBadge";

export interface ScoreThreshold {
  /** Lowest percentage (0–100) that gets this tone. */
  min: number;
  tone: StatusTone;
}

/** 85 % and up is `success`, everything below `warning`. */
export const defaultScoreThresholds: ScoreThreshold[] = [
  { min: 85, tone: "success" },
  { min: 0, tone: "warning" },
];

/** Picks the tone of the highest threshold whose `min` the percentage reaches (order of `thresholds` doesn't matter). */
export function resolveScoreTone(percent: number, thresholds: ScoreThreshold[] = defaultScoreThresholds): StatusTone {
  let best: ScoreThreshold | undefined;
  for (const threshold of thresholds) {
    if (percent >= threshold.min && (!best || threshold.min > best.min)) best = threshold;
  }
  return best?.tone ?? "neutral";
}

export interface ScoreBadgeProps extends Omit<ViewProps, "children"> {
  /** The score. `null`/`undefined` renders nothing. */
  value: number | null | undefined;
  /** Value that means 100 %. Pass `1` for 0–1 scores. @default 100 */
  max?: number;
  thresholds?: ScoreThreshold[];
  /** Forces a tone and skips the thresholds. */
  tone?: StatusTone;
  /** Text for the (rounded, 0–100) percentage. @default `${percent}%` */
  format?: (percent: number) => string;
  /** Leading colour dot (decorative). @default true */
  showDot?: boolean;
  size?: "sm" | "md";
}

/** A match / confidence score as a tinted pill ("92%"). */
export function ScoreBadge({
  value,
  max = 100,
  thresholds,
  tone,
  format = (percent) => `${percent}%`,
  showDot = true,
  size = "md",
  style,
  ...props
}: ScoreBadgeProps) {
  const { tones, radius, space } = useTheme();
  if (value == null || Number.isNaN(value) || max <= 0) return null;
  // Rounded and clamped first so the colour always agrees with the number shown.
  const percent = Math.min(100, Math.max(0, Math.round((value / max) * 100)));
  const colors = tones[tone ?? resolveScoreTone(percent, thresholds)];
  return (
    <View
      {...props}
      style={[
        {
          alignSelf: "flex-start",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          paddingHorizontal: size === "sm" ? space.sm : space.sm + 2,
          paddingVertical: size === "sm" ? 0 : 2,
          borderRadius: radius.pill,
          backgroundColor: colors.background,
        },
        style,
      ]}
    >
      {showDot ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.foreground }}
        />
      ) : null}
      <TextNode style={{ color: colors.foreground, fontSize: size === "sm" ? 10.5 : 11, fontWeight: "600" }}>
        {format(percent)}
      </TextNode>
    </View>
  );
}
