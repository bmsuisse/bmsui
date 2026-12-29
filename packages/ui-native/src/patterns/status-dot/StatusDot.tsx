import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import type { ViewProps } from "react-native";
import type { ReactNode } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { deriveStatusLabel, resolveStatusTone } from "../status-badge/StatusBadge";
import type { StatusTone } from "../status-badge/StatusBadge";
import { toneDotColor } from "../visual";

export interface StatusDotProps extends Omit<ViewProps, "children"> {
  /** Raw status value; picks the tone and, unless `label` is set, the text. */
  status?: string;
  /** Explicit tone; skips `toneMap` and the built-in status vocabulary. */
  tone?: StatusTone;
  toneMap?: Record<string, StatusTone>;
  /** Text next to the dot. Defaults to the title-cased `status`. */
  label?: ReactNode;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  /** Radiating ring for live states; static with reduced motion. */
  pulse?: boolean;
  /** @default "sm" */
  size?: "sm" | "md";
}

function PulseRing({ color, size }: { color: string; size: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 2000, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [progress]);
  return (
    <Animated.View
      testID="status-dot-pulse"
      style={{
        position: "absolute",
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        opacity: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.55, 0, 0] }),
        transform: [{ scale: progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 2.6, 2.6] }) }],
      }}
    />
  );
}

/** A coloured dot with a status label: live/idle/failed at a glance, for lists and headers. */
export function StatusDot({ status, tone, toneMap, label, hideLabel = false, pulse = false, size = "sm", style, ...props }: StatusDotProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const resolved = resolveStatusTone(status ?? "", tone, toneMap);
  const text = label ?? (status ? deriveStatusLabel(status) : null);
  const dot = size === "md" ? 10 : 8;
  const color = toneDotColor(theme, resolved);
  return (
    <View {...props} accessible style={[{ flexDirection: "row", alignItems: "center", gap: 6 }, style]}>
      <View accessibilityElementsHidden importantForAccessibility="no" style={{ width: dot, height: dot, alignItems: "center", justifyContent: "center" }}>
        {pulse && !reduced ? <PulseRing color={color} size={dot} /> : null}
        <View testID="status-dot" style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: color }} />
      </View>
      {text != null ? (
        <View testID="status-dot-label" style={hideLabel ? { position: "absolute", width: 1, height: 1, opacity: 0 } : undefined}>
          <TextNode style={{ fontSize: theme.fontSize.xs, color: theme.colors.foreground }}>{text}</TextNode>
        </View>
      ) : null}
    </View>
  );
}
