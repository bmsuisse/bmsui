import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useDelayedFlag } from "../hooks/useDelayedFlag";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useIntegratedI18n } from "../i18n/locale";
import { Skeleton } from "../primitives/skeleton";
import { useTheme } from "../theme/BmsThemeProvider";
import { LoadingSpinner } from "./LoadingSpinner";

export interface LoadingStateProps {
  /** `skeleton` shows placeholder lines, `spinner` a centered spinner. @default "skeleton" */
  variant?: "skeleton" | "spinner";
  /** Skeleton line count. @default 3 */
  lines?: number;
  /** @default "Loading…" (translated) */
  label?: string;
  /** Wait this long before showing anything; 0 shows immediately. @default 150 */
  delayMs?: number;
  style?: StyleProp<ViewStyle>;
  /** @default "loading-state" */
  testID?: string;
}

/** Initial-load placeholder for a content area; invisible for `delayMs` so fast responses don't flash. */
export function LoadingState({
  variant = "skeleton",
  lines = 3,
  label: labelProp,
  delayMs = 150,
  style,
  testID = "loading-state",
}: LoadingStateProps) {
  const { t } = useIntegratedI18n();
  const { space } = useTheme();
  const label = labelProp ?? t("loadingState.label");
  const visible = useDelayedFlag(true, delayMs);
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={[
        { width: "100%", gap: space.sm, padding: space.xs, opacity: visible ? 1 : 0 },
        variant === "spinner" ? { minHeight: 128, alignItems: "center", justifyContent: "center" } : null,
        style,
      ]}
    >
      {variant === "spinner" ? (
        <LoadingSpinner size="lg" />
      ) : (
        Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} style={{ width: index === lines - 1 && lines > 1 ? "66%" : "100%" }} />
        ))
      )}
    </View>
  );
}

/** Thin indeterminate bar for a refetch over already visible data; place it first inside a container. */
export function RefreshBar({ active }: { active: boolean }) {
  const { t } = useIntegratedI18n();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active || reduced) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.3, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [active, reduced, opacity]);

  if (!active) return null;
  return (
    <View
      testID="refresh-bar"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t("loadingState.refreshing")}
      style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, zIndex: 30, backgroundColor: colors.muted }}
    >
      <Animated.View style={{ width: "33%", height: 2, backgroundColor: colors.primary, opacity }} />
    </View>
  );
}
