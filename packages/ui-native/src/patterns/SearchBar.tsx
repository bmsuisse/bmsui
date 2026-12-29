import type { ReactNode, Ref, ComponentRef } from "react";
import { ActivityIndicator, Pressable, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";
import { toErrorInfo } from "../lib/errorState";
import type { ErrorInput } from "../lib/errorState";
import { useIntegratedI18n } from "../i18n/locale";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

export interface SearchBarProps extends Omit<TextInputProps, "value" | "onChangeText" | "onChange"> {
  value: string;
  onChange: (value: string) => void;
  /** Swaps the leading search icon for a spinner while a search request is in flight. */
  loading?: boolean;
  /** A failed search request. Marks the field invalid and shows the message below it. */
  error?: ErrorInput;
  /** Shows a Retry action in the error line. */
  onRetry?: () => void;
  /** Called when the clear (×) button is pressed. Defaults to `onChange("")`. `false` hides the button. */
  onClear?: (() => void) | false;
  /** Accessible label for the clear button. @default "Clear search" */
  clearLabel?: string;
  /** Extra buttons inside the pill after the clear button (camera, voice input …). */
  actions?: ReactNode;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** A magnifier drawn from two Views, so no icon font is needed. */
function SearchGlyph({ color }: { color: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 16, height: 16 }}>
      <View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 2, borderColor: color }} />
      <View
        style={{
          position: "absolute",
          right: 0,
          bottom: 1,
          width: 2,
          height: 6,
          borderRadius: 1,
          backgroundColor: color,
          transform: [{ rotate: "-45deg" }],
        }}
      />
    </View>
  );
}

/**
 * Pill-shaped search field: leading icon (a spinner while `loading`), a clear button once there is a value, and
 * an optional `actions` slot. Has no result list of its own; the caller renders the results.
 */
export function SearchBar({
  value,
  onChange,
  loading,
  error,
  onRetry,
  onClear,
  clearLabel: clearLabelProp,
  actions,
  ref,
  style,
  testID,
  ...props
}: SearchBarProps) {
  const { t } = useIntegratedI18n();
  const { colors, tones, radius, space, fontSize } = useTheme();
  const clearLabel = clearLabelProp ?? t("searchBar.clear");
  const info = toErrorInfo(error, t("errorState.unknown"));
  const isEditable = props.readOnly !== undefined ? !props.readOnly : props.editable !== false;
  const showClear = onClear !== false && value.length > 0 && isEditable;

  return (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          minHeight: 44,
          paddingHorizontal: space.md,
          gap: space.sm,
          borderWidth: 1,
          borderRadius: radius.pill,
          borderColor: info ? colors.destructive : colors.input,
          backgroundColor: colors.background,
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.mutedForeground} testID={testID ? `${testID}-loading` : undefined} />
        ) : (
          <SearchGlyph color={info ? colors.destructive : colors.mutedForeground} />
        )}
        <TextInput
          ref={ref}
          accessibilityRole="search"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          placeholderTextColor={colors.mutedForeground}
          aria-invalid={info ? true : undefined}
          {...props}
          testID={testID}
          value={value}
          onChangeText={onChange}
          style={[{ flex: 1, color: colors.foreground, fontSize: fontSize.md, paddingVertical: space.sm }, style]}
        />
        {showClear ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={clearLabel}
            hitSlop={8}
            onPress={() => (onClear ? onClear() : onChange(""))}
            testID={testID ? `${testID}-clear` : undefined}
          >
            <Text style={{ color: colors.mutedForeground, fontSize: fontSize.lg }}>×</Text>
          </Pressable>
        ) : null}
        {actions}
      </View>
      {info ? (
        <View style={{ flexDirection: "row", gap: space.sm, marginTop: space.xs, marginLeft: space.md }}>
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ color: tones.error.foreground, fontSize: fontSize.xs, flexShrink: 1 }}
          >
            {info.message ?? info.title ?? t("errorState.unknown")}
          </Text>
          {onRetry ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onRetry}>
              <Text style={{ color: colors.primary, fontSize: fontSize.xs, textDecorationLine: "underline" }}>
                {t("errorState.retry")}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
