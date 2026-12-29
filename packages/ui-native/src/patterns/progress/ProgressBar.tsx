import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Animated, Easing, View } from "react-native";
import type { LayoutChangeEvent, ViewProps } from "react-native";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import type { Theme } from "../../theme/theme";
import { accentColor, withAlpha } from "../visual";

export type ProgressTone = "default" | "success" | "warning" | "error";

const HEIGHT = { sm: 4, md: 8, lg: 12 } as const;

export function clampPercent(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

const defaultFormat = (value: number, max: number): string => `${Math.round(clampPercent(value, max))}%`;

/** Fill per tone: the brand accent for `default`, 500-level palette shades for the rest (the web values). */
function fillColor(theme: Theme, tone: ProgressTone): string {
  return { default: accentColor(theme), success: "#10b981", warning: "#f59e0b", error: "#ef4444" }[tone];
}

export interface ProgressBarProps extends Omit<ViewProps, "children"> {
  /** Current value, `0`..`max`. `null`/`undefined` = indeterminate (sliding bar, no value text). */
  value?: number | null;
  /** @default 100 */
  max?: number;
  /** Text above the bar, left. Also the bar's accessible name unless `accessibilityLabel` is given. */
  label?: ReactNode;
  /** Show the formatted value above the bar, right. @default true when `label` is set */
  showValue?: boolean;
  /** Formats the value text and the spoken value. @default percent, e.g. `"42%"` */
  formatValue?: (value: number, max: number) => string;
  /**
   * Fill colour. Left unset it is `default`, except with a `marker`: then `success` when the value is at or above the
   * marker and `warning` below it. An explicit tone always wins.
   * @default "default"
   */
  tone?: ProgressTone;
  /** Bar height: `sm` 4dp, `md` 8dp (default), `lg` 12dp. */
  size?: "sm" | "md" | "lg";
  /** A benchmark drawn as a vertical line across the bar, on the same `0`..`max` scale as `value`. Ignored while indeterminate. */
  marker?: number | null;
  /** Text under the bar, next to the marker line, e.g. `"Team avg 62%"`. Also the bar's accessibility hint. */
  markerLabel?: ReactNode;
}

function plainText(node: ReactNode): string | undefined {
  return typeof node === "string" || typeof node === "number" ? String(node) : undefined;
}

/**
 * Horizontal progress bar (`accessibilityRole="progressbar"`). Pass `value` for a task with a known end, omit it for an
 * unknown one (a native-driven sliding segment; static under reduced motion). Set `marker` to compare with a benchmark.
 */
export function ProgressBar({
  value,
  max = 100,
  label,
  showValue,
  formatValue = defaultFormat,
  tone,
  size = "md",
  marker,
  markerLabel,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: ProgressBarProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const indeterminate = value == null;
  const percent = indeterminate ? 0 : clampPercent(value, max);
  const valueText = indeterminate ? undefined : formatValue(value, max);
  const withValue = (showValue ?? label != null) && !indeterminate;
  const markerAt = !indeterminate && marker != null && Number.isFinite(marker) ? marker : null;
  const markerPercent = markerAt == null ? 0 : clampPercent(markerAt, max);
  const resolved: ProgressTone = tone ?? (markerAt == null || value == null ? "default" : value >= markerAt ? "success" : "warning");
  const withMarkerLabel = markerAt != null && markerLabel != null;
  const color = fillColor(theme, resolved);
  const height = HEIGHT[size];

  const [width, setWidth] = useState(0);
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!indeterminate || reduced || width === 0) return;
    slide.setValue(0);
    const loop = Animated.loop(
      Animated.timing(slide, { toValue: 1, duration: 1400, easing: Easing.bezier(0.65, 0, 0.35, 1), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [indeterminate, reduced, width, slide]);

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);
  const segment = width * 0.4;

  return (
    <View {...props} style={[{ width: "100%", gap: 6 }, style]}>
      {label != null || withValue ? (
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: theme.space.md }}>
          <TextNode style={{ flexShrink: 1, color: theme.colors.foreground, fontSize: theme.fontSize.xs, fontWeight: "500" }} numberOfLines={1}>
            {label}
          </TextNode>
          {withValue ? (
            <TextNode style={{ color: theme.colors.mutedForeground, fontSize: theme.fontSize.xs, fontVariant: ["tabular-nums"] }}>{valueText}</TextNode>
          ) : null}
        </View>
      ) : null}
      <View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={accessibilityLabel ?? plainText(label)}
          accessibilityHint={accessibilityHint ?? (withMarkerLabel ? plainText(markerLabel) : undefined)}
          accessibilityValue={indeterminate ? { min: 0, max } : { min: 0, max, now: Math.min(max, Math.max(0, value)), text: valueText }}
          accessibilityState={{ busy: indeterminate }}
          onLayout={onLayout}
          testID="progress-track"
          style={{ height, overflow: "hidden", borderRadius: theme.radius.pill, backgroundColor: withAlpha(theme.colors.foreground, 0.1) }}
        >
          {indeterminate ? (
            <Animated.View
              testID="progress-indeterminate"
              style={{
                height,
                width: segment,
                borderRadius: theme.radius.pill,
                backgroundColor: color,
                opacity: reduced ? 0.6 : 1,
                transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-segment, width] }) }],
              }}
            />
          ) : (
            <View testID="progress-fill" style={{ height, width: `${percent}%`, borderRadius: theme.radius.pill, backgroundColor: color }} />
          )}
        </View>
        {markerAt != null ? (
          <View
            accessibilityElementsHidden
            importantForAccessibility="no"
            pointerEvents="none"
            testID="progress-marker"
            style={{
              position: "absolute",
              top: -2,
              bottom: -2,
              left: `${markerPercent}%`,
              width: 2,
              marginLeft: -1,
              borderRadius: 1,
              backgroundColor: theme.colors.foreground,
              borderWidth: 0.5,
              borderColor: theme.colors.background,
            }}
          />
        ) : null}
      </View>
      {withMarkerLabel ? (
        // Starts at the marker in the left half and ends at it in the right half, so the text never leaves the bar.
        <View
          testID="progress-marker-label"
          style={markerPercent < 50 ? { paddingLeft: `${markerPercent}%`, alignItems: "flex-start" } : { paddingRight: `${100 - markerPercent}%`, alignItems: "flex-end" }}
        >
          <TextNode style={{ color: theme.colors.mutedForeground, fontSize: 11, fontVariant: ["tabular-nums"] }}>{markerLabel}</TextNode>
        </View>
      ) : null}
    </View>
  );
}
