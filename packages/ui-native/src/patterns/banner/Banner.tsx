import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, StyleProp, ViewProps, ViewStyle } from "react-native";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import type { Theme } from "../../theme/theme";
import { withAlpha } from "../visual";

export type BannerTone = "neutral" | "info" | "warning" | "brand" | "danger";

export interface BannerLabels {
  dismiss: string;
}

export const bannerLabelsFor = ({ t }: IntegratedI18n): BannerLabels => ({
  dismiss: t("banner.dismiss"),
});

export const defaultBannerLabels: BannerLabels = /* @__PURE__ */ bannerLabelsFor(/* @__PURE__ */ getI18n("en", false));

interface BannerColors {
  bg: string;
  fg: string;
  border: string;
}

/** The web tone palette (sky-100, amber-400, red-700 …) as hex; neutral and brand follow the theme. */
function bannerColors(theme: Theme, tone: BannerTone): BannerColors {
  const dark = theme.scheme === "dark";
  switch (tone) {
    case "info":
      return dark ? { bg: "#082f49", fg: "#e0f2fe", border: "#0c4a6e" } : { bg: "#e0f2fe", fg: "#0c4a6e", border: "#bae6fd" };
    case "warning":
      return { bg: "#fbbf24", fg: "#451a03", border: "#f59e0b" };
    case "brand":
      return { bg: theme.colors.primary, fg: theme.colors.primaryForeground, border: dark ? theme.colors.border : "transparent" };
    case "danger":
      return dark ? { bg: "#991b1b", fg: "#ffffff", border: "#991b1b" } : { bg: "#b91c1c", fg: "#ffffff", border: "#991b1b" };
    default:
      return { bg: theme.colors.muted, fg: theme.colors.foreground, border: theme.colors.border };
  }
}

const BannerForeground = /* @__PURE__ */ createContext<string | null>(null);

export interface BannerProps extends Omit<ViewProps, "children" | "accessibilityRole"> {
  /** Message. Wraps on narrow screens. */
  children?: ReactNode;
  /** `neutral` (default), `info`, `warning`, `brand`, `danger`. */
  tone?: BannerTone;
  /** Leading icon (decorative). */
  icon?: ReactNode;
  /** Buttons after the message; see `BannerAction` for the matching look. */
  actions?: ReactNode;
  /** Shows a x button that calls this. The banner does not hide itself: set `open={false}`. */
  onDismiss?: () => void;
  labels?: Partial<BannerLabels>;
  /**
   * Whether the bar is shown. The live-region wrapper stays mounted either way and only its content toggles, so a screen reader
   * announces the content when it appears. @default true
   */
  open?: boolean;
  /** `status` (polite, default) or `alert` (assertive) for urgent errors. */
  role?: "status" | "alert";
  /** Accepted for web parity; the bar appears without a fade on native. */
  animated?: boolean;
  /** Accepted for web parity; pass the device's top inset as `topInset` instead (e.g. from `react-native-safe-area-context`). */
  safeArea?: boolean;
  /** Extra top padding in dp for the notch/status bar. @default 0 */
  topInset?: number;
  style?: StyleProp<ViewStyle>;
}

/** A slim full-width bar for the app shell: offline, new version, impersonation, test environment, expired session. */
export function Banner({
  children,
  tone = "neutral",
  icon,
  actions,
  onDismiss,
  labels,
  open = true,
  role = "status",
  animated: _animated,
  safeArea: _safeArea,
  topInset = 0,
  style,
  ...props
}: BannerProps) {
  const theme = useTheme();
  const l = useLabels(bannerLabelsFor, labels);
  const c = bannerColors(theme, tone);
  return (
    <View
      {...props}
      accessibilityRole={role === "alert" ? "alert" : undefined}
      accessibilityLiveRegion={role === "alert" ? "assertive" : "polite"}
    >
      {open ? (
        <BannerForeground.Provider value={c.fg}>
          <View
            testID="banner-bar"
            style={[
              {
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                columnGap: theme.space.md,
                rowGap: theme.space.xs,
                paddingHorizontal: theme.space.lg,
                paddingTop: theme.space.sm + topInset,
                paddingBottom: theme.space.sm,
                borderBottomWidth: 1,
                borderBottomColor: c.border,
                backgroundColor: c.bg,
              },
              style,
            ]}
          >
            <View style={{ flexShrink: 1, flexDirection: "row", alignItems: "flex-start", gap: theme.space.sm }}>
              {icon != null ? (
                <View accessibilityElementsHidden importantForAccessibility="no" style={{ marginTop: 2 }}>
                  {icon}
                </View>
              ) : null}
              <TextNode style={{ flexShrink: 1, color: c.fg, fontSize: theme.fontSize.sm, fontWeight: "500" }}>{children}</TextNode>
            </View>
            {actions != null || onDismiss ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space.xs }}>
                {actions}
                {onDismiss ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={l.dismiss}
                    onPress={onDismiss}
                    hitSlop={Math.max(0, (theme.touchTarget - 32) / 2)}
                    testID="banner-dismiss"
                    style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" }}
                  >
                    <Text style={{ color: c.fg, fontSize: theme.fontSize.lg, lineHeight: 20 }}>×</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}
          </View>
        </BannerForeground.Provider>
      ) : null}
    </View>
  );
}

export interface BannerActionProps extends Omit<PressableProps, "children" | "style"> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** A pill button that reads on every `Banner` tone (tinted with the banner's own text colour). */
export function BannerAction({ children, style, disabled, accessibilityState, ...props }: BannerActionProps) {
  const theme = useTheme();
  const fg = useContext(BannerForeground) ?? theme.colors.foreground;
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
      hitSlop={Math.max(0, (theme.touchTarget - 32) / 2)}
      style={[
        {
          minHeight: 32,
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: theme.space.md,
          borderRadius: theme.radius.pill,
          borderWidth: 1,
          borderColor: withAlpha(fg, 0.4),
          opacity: disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      <TextNode style={{ color: fg, fontSize: theme.fontSize.xs, fontWeight: "600" }}>{children}</TextNode>
    </Pressable>
  );
}
