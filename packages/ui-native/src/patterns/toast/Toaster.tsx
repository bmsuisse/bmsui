import { useEffect, useRef, useSyncExternalStore } from "react";
import { Animated, Pressable, View } from "react-native";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { Text } from "../../primitives/text";
import { useTheme } from "../../theme/BmsThemeProvider";
import { DEFAULT_TOAST_DURATION, TOAST_EXIT_MS, dismissToast, getServerToasts, getToasts, subscribeToasts } from "./toastStore";
import type { ToastItem, ToastTone } from "./toastStore";

export interface ToasterLabels {
  /** Accessible name of the toast region. */
  region: string;
  dismiss: string;
}

export const toasterLabelsFor = ({ t }: IntegratedI18n): ToasterLabels => ({
  region: t("toaster.region"),
  dismiss: t("toaster.dismiss"),
});

export const defaultToasterLabels: ToasterLabels = /* @__PURE__ */ toasterLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface ToasterProps {
  /** @default "bottom" */
  position?: "top" | "bottom";
  /** Distance to the screen edge in dp; pass the safe-area inset plus any tab bar height. @default 16 */
  inset?: number;
  /** Default lifetime in ms for toasts without their own `duration`: one number, or per tone. `Infinity` keeps them until dismissed. */
  duration?: number | Partial<Record<ToastTone, number>>;
  labels?: Partial<ToasterLabels>;
  /** Fade/slide toasts in and out. @default true */
  animated?: boolean;
}

const ENTER_MS = 200;
const GLYPHS: Record<ToastTone, string> = { info: "i", success: "✓", warning: "▲", error: "✕" };

const resolveDuration = (t: ToastItem, fallback: ToasterProps["duration"]): number =>
  t.duration ?? (typeof fallback === "number" ? fallback : (fallback?.[t.tone] ?? DEFAULT_TOAST_DURATION[t.tone]));

/** Renders the toasts queued with `toast(...)`. Mount once near the app root, above the navigation. */
export function Toaster({ position = "bottom", inset = 16, duration, labels, animated = true }: ToasterProps) {
  const toasts = useSyncExternalStore(subscribeToasts, getToasts, getServerToasts);
  const l = useLabels(toasterLabelsFor, labels);
  const { space } = useTheme();
  return (
    <View
      pointerEvents="box-none"
      accessibilityLabel={l.region}
      accessibilityLiveRegion="polite"
      style={[
        {
          position: "absolute",
          left: 0,
          right: 0,
          paddingHorizontal: space.lg,
          gap: space.sm,
          zIndex: 100,
          elevation: 100,
        },
        position === "top" ? { top: inset, flexDirection: "column-reverse" } : { bottom: inset },
      ]}
    >
      {toasts.map((item) => (
        <ToastCard
          key={item.id}
          toast={item}
          duration={resolveDuration(item, duration)}
          dismissLabel={l.dismiss}
          fromTop={position === "top"}
          animated={animated}
        />
      ))}
    </View>
  );
}

function ToastCard({
  toast,
  duration,
  dismissLabel,
  fromTop,
  animated,
}: {
  toast: ToastItem;
  duration: number;
  dismissLabel: string;
  fromTop: boolean;
  animated: boolean;
}) {
  const { colors, tones, radius, space, fontSize } = useTheme();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(animated ? 0 : 1)).current;
  const shown = !toast.leaving;
  const timed = Number.isFinite(duration) && duration > 0;

  useEffect(() => {
    if (!animated) return;
    const animation = Animated.timing(progress, {
      toValue: shown ? 1 : 0,
      duration: shown ? ENTER_MS : TOAST_EXIT_MS,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [animated, shown, progress]);

  useEffect(() => {
    if (!timed || toast.leaving) return;
    const handle = setTimeout(() => dismissToast(toast.id), duration);
    return () => clearTimeout(handle);
  }, [timed, duration, toast.id, toast.leaving]);

  const accent = tones[toast.tone];
  const offset = reduced ? 0 : fromTop ? -8 : 8;
  return (
    <Animated.View
      testID="toast"
      accessibilityRole={toast.tone === "error" ? "alert" : undefined}
      pointerEvents={toast.leaving ? "none" : "auto"}
      style={{
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] }) }],
        flexDirection: "row",
        alignItems: "flex-start",
        gap: space.sm,
        padding: space.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.popover,
        elevation: 6,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      }}
    >
      <Text accessibilityElementsHidden style={{ color: accent.border, fontWeight: "700", marginTop: 1 }}>
        {GLYPHS[toast.tone]}
      </Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.popoverForeground, fontSize: fontSize.sm, fontWeight: "500" }}>{toast.message}</Text>
        {toast.description ? <Text variant="small">{toast.description}</Text> : null}
      </View>
      {toast.action ? (
        <Pressable
          testID="toast-action"
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            toast.action?.onClick();
            dismissToast(toast.id);
          }}
        >
          <Text style={{ color: colors.primary, fontSize: fontSize.sm, fontWeight: "600" }}>{toast.action.label}</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel={dismissLabel} hitSlop={8} onPress={() => dismissToast(toast.id)}>
        <Text variant="muted" accessibilityElementsHidden>
          ✕
        </Text>
      </Pressable>
    </Animated.View>
  );
}
