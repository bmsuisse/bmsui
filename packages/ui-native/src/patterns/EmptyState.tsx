import type { ReactNode } from "react";
import { View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { getI18n, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { Button } from "../primitives/button";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

export interface EmptyStateProps {
  title: ReactNode;
  /** Secondary line: why it's empty or what to do next. */
  description?: ReactNode;
  /** Shown in a round muted tile above the title (an icon element or a glyph). Omit for text only. */
  icon?: ReactNode;
  /** A reset or "New …" button under the text. */
  action?: ReactNode;
  /** `md` for a whole panel or list, `sm` for an empty card section. @default "md" */
  size?: "sm" | "md";
  /** Grow to fill a flex parent and center in it. */
  fill?: boolean;
  style?: StyleProp<ViewStyle>;
  /** @default "empty-state" */
  testID?: string;
}

/** "Nothing here" placeholder: optional icon, title, description and action. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  size = "md",
  fill = false,
  style,
  testID = "empty-state",
}: EmptyStateProps) {
  const { colors, space } = useTheme();
  const sm = size === "sm";
  const tile = sm ? 32 : 44;
  return (
    <View
      testID={testID}
      style={[
        {
          alignItems: "center",
          gap: space.xs,
          paddingHorizontal: sm ? space.lg : space.xl,
          paddingVertical: sm ? space.lg : 40,
        },
        fill ? { flex: 1, justifyContent: "center" } : null,
        style,
      ]}
    >
      {icon ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: tile,
            height: tile,
            marginBottom: space.xs,
            borderRadius: tile / 2,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.muted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {icon}
        </View>
      ) : null}
      {typeof title === "string" ? (
        <Text variant="label" style={{ textAlign: "center", fontWeight: "600" }}>
          {title}
        </Text>
      ) : (
        title
      )}
      {typeof description === "string" ? (
        <Text variant="muted" style={{ textAlign: "center" }}>
          {description}
        </Text>
      ) : (
        description
      )}
      {action ? <View style={{ marginTop: sm ? space.sm : space.md, flexDirection: "row", gap: space.sm }}>{action}</View> : null}
    </View>
  );
}

export interface FilteredEmptyStateLabels {
  title: string;
  description: string;
  reset: string;
}

export const filteredEmptyStateLabelsFor = ({ t }: IntegratedI18n): FilteredEmptyStateLabels => ({
  title: t("filteredEmptyState.title"),
  description: t("filteredEmptyState.description"),
  reset: t("filteredEmptyState.reset"),
});

export const defaultFilteredEmptyStateLabels: FilteredEmptyStateLabels = /* @__PURE__ */ filteredEmptyStateLabelsFor(
  /* @__PURE__ */ getI18n("en", false),
);

export interface FilteredEmptyStateProps extends Omit<EmptyStateProps, "title" | "description" | "action"> {
  /** Clears search and filters. */
  onReset: () => void;
  labels?: Partial<FilteredEmptyStateLabels>;
}

/** Empty state for a filtered list: nothing matches, with a Reset button (`${testID}-reset`). Pass `icon={null}` to hide the glyph. */
export function FilteredEmptyState({
  onReset,
  labels,
  icon = <Text variant="muted">{"∅"}</Text>,
  size,
  testID = "empty-state",
  ...props
}: FilteredEmptyStateProps) {
  const l = useLabels(filteredEmptyStateLabelsFor, labels);
  return (
    <EmptyState
      {...props}
      testID={testID}
      icon={icon}
      size={size}
      title={l.title}
      description={l.description}
      action={
        <Button variant="outline" size={size === "sm" ? "xs" : "sm"} onPress={onReset} testID={`${testID}-reset`}>
          {l.reset}
        </Button>
      }
    />
  );
}
