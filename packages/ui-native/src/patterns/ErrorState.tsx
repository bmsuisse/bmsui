import { useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { View } from "react-native";
import { getI18n, useIntegratedI18n, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { toErrorInfo } from "../lib/errorState";
import type { ErrorInput } from "../lib/errorState";
import { Button } from "../primitives/button";
import type { ButtonProps } from "../primitives/button";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

export interface ErrorStateLabels {
  title: string;
  retry: string;
  showDetails: string;
}

export const errorStateLabelsFor = ({ t }: IntegratedI18n): ErrorStateLabels => ({
  title: t("errorState.title"),
  retry: t("errorState.retry"),
  showDetails: t("errorState.showDetails"),
});

export const defaultErrorStateLabels: ErrorStateLabels = /* @__PURE__ */ errorStateLabelsFor(
  /* @__PURE__ */ getI18n("en", false),
);

/** Extra props for the Retry button (`testID`, a larger `size`, ...). `onPress` and the label stay under `onRetry`/`labels`. */
export type RetryButtonProps = Omit<ButtonProps, "onPress" | "children">;

export interface ErrorStateProps {
  error: ErrorInput;
  /** Shows a Retry button when set. */
  onRetry?: () => void;
  retryProps?: RetryButtonProps;
  /** `block` is a centered panel for a content area, `compact` a left-aligned tinted box for cards. @default "block" */
  variant?: "block" | "compact";
  labels?: Partial<ErrorStateLabels>;
  style?: StyleProp<ViewStyle>;
  /** @default "error-state" */
  testID?: string;
}

/** Content-area error: title, message, collapsible details and Retry. Renders nothing when `error` is empty. */
export function ErrorState({
  error,
  onRetry,
  retryProps,
  variant = "block",
  labels,
  style,
  testID = "error-state",
}: ErrorStateProps) {
  const i18n = useIntegratedI18n();
  const l = useLabels(errorStateLabelsFor, labels);
  const { colors, tones, radius, space } = useTheme();
  const [showDetails, setShowDetails] = useState(false);
  const info = toErrorInfo(error, i18n.t("errorState.unknown"));
  if (!info) return null;
  const compact = variant === "compact";
  const align = compact ? "flex-start" : "center";
  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[
        compact
          ? {
              padding: space.md,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: tones.error.border,
              backgroundColor: tones.error.background,
            }
          : { minHeight: 128, width: "100%", padding: space.xl, justifyContent: "center" },
        { alignItems: align, gap: space.xs },
        style,
      ]}
    >
      <Text style={{ color: compact ? tones.error.foreground : colors.destructive, fontSize: compact ? 16 : 32 }}>
        {"⚠"}
      </Text>
      <Text
        variant="label"
        style={[{ fontWeight: "600" }, compact ? { color: tones.error.foreground } : { textAlign: "center" }]}
      >
        {info.title ?? l.title}
      </Text>
      {info.message ? (
        <Text variant="muted" style={compact ? { color: tones.error.foreground } : { textAlign: "center" }}>
          {info.message}
        </Text>
      ) : null}
      {info.details ? (
        <>
          <Button variant="link" size="xs" onPress={() => setShowDetails((value) => !value)}>
            {l.showDetails}
          </Button>
          {showDetails ? (
            <Text
              variant="small"
              selectable
              testID={`${testID}-details`}
              style={{ padding: space.sm, borderRadius: radius.sm, backgroundColor: colors.muted }}
            >
              {info.details}
            </Text>
          ) : null}
        </>
      ) : null}
      {onRetry ? (
        <Button variant="outline" size="sm" {...retryProps} onPress={onRetry} style={[{ marginTop: space.sm }, retryProps?.style]}>
          {l.retry}
        </Button>
      ) : null}
    </View>
  );
}

export interface InlineErrorProps {
  error: ErrorInput;
  onRetry?: () => void;
  retryProps?: RetryButtonProps;
  labels?: Partial<Pick<ErrorStateLabels, "title" | "retry">>;
  /** Let a long message wrap instead of truncating to one line. @default false */
  wrap?: boolean;
  style?: StyleProp<ViewStyle>;
  /** @default "inline-error" */
  testID?: string;
}

/** One-line error for tight spaces and stale-data banners: "⚠ message · Retry". */
export function InlineError({
  error,
  onRetry,
  retryProps,
  labels,
  wrap = false,
  style,
  testID = "inline-error",
}: InlineErrorProps) {
  const i18n = useIntegratedI18n();
  const l = useLabels(errorStateLabelsFor, labels);
  const { tones, space } = useTheme();
  const info = toErrorInfo(error, i18n.t("errorState.unknown"));
  if (!info) return null;
  return (
    <View
      testID={testID}
      accessibilityRole="alert"
      style={[{ flexDirection: "row", alignItems: wrap ? "flex-start" : "center", gap: space.sm }, style]}
    >
      <Text variant="small" style={{ color: tones.error.foreground }}>
        {"⚠"}
      </Text>
      <Text
        variant="small"
        numberOfLines={wrap ? undefined : 1}
        style={{ flexShrink: 1, color: tones.error.foreground }}
      >
        {info.message ?? info.title ?? l.title}
      </Text>
      {onRetry ? (
        <Button variant="link" size="xs" {...retryProps} onPress={onRetry}>
          {l.retry}
        </Button>
      ) : null}
    </View>
  );
}
