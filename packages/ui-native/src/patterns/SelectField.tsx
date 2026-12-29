import { useState } from "react";
import { FlatList, Modal, Pressable, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useIntegratedI18n } from "../i18n/locale";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps {
  options: SelectOption[];
  /** The selected option's `value`, or `""`/`null` for none. */
  value: string | null;
  onValueChange: (value: string) => void;
  /** Shown while nothing is selected, and as the title of the list. */
  placeholder?: string;
  disabled?: boolean;
  /** Red border (set by `FormField` while it has an error). */
  invalid?: boolean;
  /** Accessible name of the trigger (set by `FormField` from its label). */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** Bottom padding of the list, e.g. the safe-area inset. @default 0 */
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Options-based single-select picker (the `Select` compound API of the web package is in `primitives/select`): a trigger that opens a bottom list in a `Modal` (Android back and the backdrop close it).
 * Selecting an enabled option calls `onValueChange` and closes. No search in v1.
 */
export function SelectField({
  options,
  value,
  onValueChange,
  placeholder = "",
  disabled = false,
  invalid = false,
  accessibilityLabel,
  accessibilityHint,
  bottomInset = 0,
  style,
  testID,
}: SelectFieldProps) {
  const { t } = useIntegratedI18n();
  const { colors, radius, space, fontSize, touchTarget } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="combobox"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ expanded: open, disabled }}
        accessibilityValue={{ text: selected?.label }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        testID={testID}
        style={[
          {
            minHeight: touchTarget,
            paddingHorizontal: space.md,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: space.sm,
            borderWidth: 1,
            borderRadius: radius.md,
            borderColor: invalid ? colors.destructive : colors.input,
            backgroundColor: colors.background,
            opacity: disabled ? 0.5 : 1,
          },
          style,
        ]}
      >
        <Text style={{ flexShrink: 1, color: selected ? colors.foreground : colors.mutedForeground }}>
          {selected?.label ?? placeholder}
        </Text>
        <Text style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>▾</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            style={{ flex: 1 }}
            onPress={close}
            testID={testID ? `${testID}-backdrop` : undefined}
          />
          <View
            style={{
              maxHeight: "70%",
              paddingBottom: bottomInset,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              backgroundColor: colors.popover,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: space.lg }}>
              <Text variant="title" style={{ flexShrink: 1 }}>
                {placeholder}
              </Text>
              <Pressable accessibilityRole="button" accessibilityLabel={t("common.close")} hitSlop={12} onPress={close}>
                <Text style={{ fontSize: fontSize.lg, color: colors.mutedForeground }}>×</Text>
              </Pressable>
            </View>
            <FlatList
              data={options}
              keyExtractor={(option) => option.value}
              extraData={value}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: isSelected, disabled: Boolean(item.disabled) }}
                    disabled={item.disabled}
                    onPress={() => {
                      onValueChange(item.value);
                      close();
                    }}
                    style={{
                      minHeight: touchTarget,
                      paddingHorizontal: space.lg,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      opacity: item.disabled ? 0.4 : 1,
                    }}
                  >
                    <Text style={{ flexShrink: 1, fontWeight: isSelected ? "600" : "400" }}>{item.label}</Text>
                    {isSelected ? <Text style={{ color: colors.primary }}>✓</Text> : null}
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}
