import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { ViewProps } from "react-native";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { withAlpha } from "../visual";

export type PageHeaderBadge = "alpha" | "beta" | "dev";

export interface PageHeaderLabels {
  /** Accessible name of the back button. */
  back: string;
}

export const pageHeaderLabelsFor = ({ t }: IntegratedI18n): PageHeaderLabels => ({
  back: t("pageHeader.back"),
});

export const defaultPageHeaderLabels: PageHeaderLabels = /* @__PURE__ */ pageHeaderLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface PageHeaderProps extends Omit<ViewProps, "children"> {
  title: ReactNode;
  /** One line under the title: what this page is for. */
  description?: ReactNode;
  /** Buttons/controls on the right. They wrap below the title on narrow screens. */
  actions?: ReactNode;
  /** Small pill after the title: `"alpha"`, `"beta"`, `"dev"` or any node. */
  badge?: PageHeaderBadge | ReactNode;
  /** Renders a back arrow before the title that calls this. */
  onBack?: () => void;
  /** Row under the title, usually a `Tabs` list or a row of chips. */
  tabs?: ReactNode;
  /** Bottom hairline under the header (or under the tabs row). @default false */
  divider?: boolean;
  labels?: Partial<PageHeaderLabels>;
  /** Accepted for web parity (the sliding tab pill); no effect on native. */
  animated?: boolean;
}

// violet-500 / sky-500 / amber-500 tints with the web's light text; the dark variants are the lighter 300 shades.
const BADGE = {
  alpha: { color: "#8b5cf6", light: "#6d28d9", dark: "#c4b5fd" },
  beta: { color: "#0ea5e9", light: "#0369a1", dark: "#7dd3fc" },
  dev: { color: "#f59e0b", light: "#92400e", dark: "#fcd34d" },
} as const;

function isBadgeKey(value: unknown): value is PageHeaderBadge {
  return value === "alpha" || value === "beta" || value === "dev";
}

/** The top of a screen: back arrow, title (+ badge), description, actions and an optional tabs row. No breadcrumbs on native. */
export function PageHeader({
  title,
  description,
  actions,
  badge,
  onBack,
  tabs,
  divider = false,
  labels,
  animated: _animated,
  style,
  ...props
}: PageHeaderProps) {
  const theme = useTheme();
  const l = useLabels(pageHeaderLabelsFor, labels);
  const hairline = { borderBottomWidth: 1, borderBottomColor: theme.colors.border } as const;
  const badgeStyle = isBadgeKey(badge) ? BADGE[badge] : null;
  return (
    <View
      {...props}
      style={[
        { gap: theme.space.md },
        divider && !tabs ? { ...hairline, paddingBottom: theme.space.lg } : null,
        style,
      ]}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", columnGap: theme.space.lg, rowGap: theme.space.md }}>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 200, flexDirection: "row", alignItems: "flex-start", gap: theme.space.sm }}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={l.back}
              onPress={onBack}
              hitSlop={Math.ceil((theme.touchTarget - 32) / 2)}
              testID="page-header-back"
              style={{ width: 32, height: 32, marginLeft: -6, borderRadius: theme.radius.md, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: theme.colors.mutedForeground, fontSize: theme.fontSize.lg }}>←</Text>
            </Pressable>
          ) : null}
          <View style={{ flexShrink: 1, gap: 2 }}>
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: theme.space.sm, rowGap: 4 }}>
              <View accessible accessibilityRole="header" testID="page-header-title" style={{ flexShrink: 1 }}>
                <TextNode numberOfLines={2} style={{ color: theme.colors.foreground, fontSize: theme.fontSize.xl, fontWeight: "600" }}>
                  {title}
                </TextNode>
              </View>
              {badge ? (
                badgeStyle ? (
                  <View
                    testID="page-header-badge"
                    style={{
                      height: 20,
                      paddingHorizontal: 6,
                      justifyContent: "center",
                      borderRadius: theme.radius.pill,
                      borderWidth: 1,
                      borderColor: withAlpha(badgeStyle.color, 0.3),
                      backgroundColor: withAlpha(badgeStyle.color, 0.1),
                    }}
                  >
                    <Text style={{ color: theme.scheme === "dark" ? badgeStyle.dark : badgeStyle.light, fontSize: 10, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase" }}>
                      {badge as string}
                    </Text>
                  </View>
                ) : (
                  <View testID="page-header-badge">
                    <TextNode>{badge}</TextNode>
                  </View>
                )
              ) : null}
            </View>
            {description ? (
              <View testID="page-header-description">
                <TextNode style={{ color: theme.colors.mutedForeground, fontSize: theme.fontSize.sm }}>{description}</TextNode>
              </View>
            ) : null}
          </View>
        </View>
        {actions ? (
          <View testID="page-header-actions" style={{ maxWidth: "100%", minHeight: 32, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: theme.space.sm }}>
            {actions}
          </View>
        ) : null}
      </View>
      {tabs ? (
        <View testID="page-header-tabs" style={divider ? { ...hairline, paddingBottom: 7 } : undefined}>
          {tabs}
        </View>
      ) : null}
    </View>
  );
}
