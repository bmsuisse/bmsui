import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { FlatList, Modal, Pressable, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useIntegratedI18n } from "../../i18n/locale";
import { useKeyboardOffset } from "../../hooks/useKeyboardOffset";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { toErrorInfo } from "../../lib/errorState";
import type { ErrorInput } from "../../lib/errorState";
import { Text } from "../../primitives/text";
import { useTheme } from "../../theme/BmsThemeProvider";
import { SearchBar } from "../SearchBar";

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  /**
   * Groups this option under a bold header with the label from `groupLabels`. Options sharing a `group` must be contiguous
   * in `options`: a header is rendered the first time a group key is seen.
   */
  group?: string;
  /** Accepted for web parity (extra grid columns there); ignored on native. */
  data?: Record<string, ReactNode>;
}

interface ComboboxBaseProps {
  /** The full option list. Filtering happens client-side against `label`. */
  options: ComboboxOption[];
  /** Trigger text shown when nothing is selected, and the title of the list. @default "Select…" */
  placeholder?: string;
  /** Shows the search field above the list. `false` lists the options as they are. @default true */
  searchable?: boolean;
  /** @default "Search…" */
  searchPlaceholder?: string;
  /** Shown when the search term matches nothing. @default "No matches." */
  emptyMessage?: string;
  disabled?: boolean;
  /** Shows `loadingMessage` on the trigger and disables it: the options are still being fetched. */
  loading?: boolean;
  /** @default "Loading…" */
  loadingMessage?: string;
  /** The options fetch failed. The trigger stays openable and the list shows the message (with Retry when `onRetry` is set). */
  error?: ErrorInput;
  /** Re-runs the failed options fetch. */
  onRetry?: () => void;
  /** Shows a clear (x) button next to the trigger while a value is selected. @default true */
  clearable?: boolean;
  /** Display label for a group key. Falls back to the raw key. */
  groupLabels?: Record<string, string>;
  /**
   * Server-driven search: called with the raw text on every keystroke (and with `""` when the list opens), and `options` is
   * shown as is instead of being filtered locally.
   */
  onSearchChange?: (search: string) => void;
  /** Trigger text when the selected `value` is not in `options` (server-driven search). */
  selectedLabel?: string;
  /** Accessible name of the trigger. */
  accessibilityLabel?: string;
  /** Bottom padding of the list, e.g. the safe-area inset. @default 0 */
  bottomInset?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  multiple?: false;
  /** Selected option's `value`, or `null`/`undefined`/`""` for no selection. */
  value?: string | null;
  /** Called with the newly selected option's `value`, or `null` when cleared. */
  onChange: (value: string | null) => void;
}

export interface ComboboxMultiProps extends ComboboxBaseProps {
  /** Several values: pressing an option toggles it and keeps the list open; a group header selects the whole group. */
  multiple: true;
  value?: string[];
  /** Called with the full new selection (`[]` when cleared). */
  onChange: (values: string[]) => void;
}

export type ComboboxProps = ComboboxSingleProps | ComboboxMultiProps;

type Row = { kind: "header"; key: string; label: string; group: string } | { kind: "option"; key: string; option: ComboboxOption };

/**
 * Searchable single or multi (`multiple`) select: a trigger that opens a bottom list in a `Modal` with a search field and the
 * options (Android back and the backdrop close it). `columns`, `fitContent` and `container` of the web component are not
 * available on native.
 */
export function Combobox(props: ComboboxProps) {
  const {
  options,
  placeholder: placeholderProp,
  searchable = true,
  searchPlaceholder,
  emptyMessage,
  disabled = false,
  loading = false,
  loadingMessage,
  error,
  onRetry,
  clearable = true,
  groupLabels,
  onSearchChange,
  selectedLabel,
  accessibilityLabel,
  bottomInset = 0,
  style,
  testID,
  } = props;
  const { t } = useIntegratedI18n();
  const reduced = useReducedMotion();
  const { colors, tones, radius, space, fontSize, touchTarget } = useTheme();
  const keyboard = useKeyboardOffset();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const placeholder = placeholderProp ?? t("combobox.placeholder");
  const info = toErrorInfo(error, t("errorState.unknown"));
  const multiple = props.multiple === true;
  const values: string[] = props.multiple ? (props.value ?? []) : props.value ? [props.value] : [];
  const labelOf = (v: string) => options.find((option) => option.value === v)?.label;
  const selected = !multiple && values[0] ? options.find((option) => option.value === values[0]) : undefined;
  const hasValue = values.length > 0;
  const setValues = (next: string[]) => {
    /* istanbul ignore else -- only the multi-select paths call this */
    if (props.multiple) props.onChange(next);
  };
  const toggle = (v: string) => setValues(values.includes(v) ? values.filter((x) => x !== v) : [...values, v]);
  const groupMembers = (group: string) => options.filter((option) => option.group === group && !option.disabled).map((option) => option.value);
  const toggleGroup = (group: string) => {
    const members = groupMembers(group);
    setValues(members.every((v) => values.includes(v)) ? values.filter((v) => !members.includes(v)) : [...new Set([...values, ...members])]);
  };
  const clear = () => (props.multiple ? props.onChange([]) : props.onChange(null));

  const rows = useMemo<Row[]>(() => {
    const term = search.trim().toLowerCase();
    const visible = !searchable || onSearchChange || !term ? options : options.filter((option) => option.label.toLowerCase().includes(term));
    const out: Row[] = [];
    let group: string | undefined;
    for (const option of visible) {
      if (option.group !== undefined && option.group !== group) {
        out.push({ kind: "header", key: `group:${option.group}:${out.length}`, group: option.group, label: groupLabels?.[option.group] ?? option.group });
      }
      group = option.group;
      out.push({ kind: "option", key: `option:${option.value}`, option });
    }
    return out;
  }, [options, search, searchable, onSearchChange, groupLabels]);

  const show = () => {
    setSearch("");
    if (searchable) onSearchChange?.("");
    setOpen(true);
  };
  const close = () => setOpen(false);
  const changeSearch = (next: string) => {
    setSearch(next);
    onSearchChange?.(next);
  };
  const inactive = disabled || loading;
  const single = loading ? undefined : multiple ? (values.length === 1 ? (labelOf(values[0] as string) ?? selectedLabel) : undefined) : (selected?.label ?? (hasValue ? selectedLabel : undefined));
  const manyText = multiple && values.length > 1 ? t("combobox.selectedCount", { count: values.length }) : undefined;
  const triggerText = loading ? (loadingMessage ?? t("combobox.loadingMessage")) : (manyText ?? single ?? placeholder);
  const showsValue = !loading && (manyText != null || single != null);

  return (
    <>
      <View
        style={[
          {
            minHeight: touchTarget,
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderRadius: radius.md,
            borderColor: colors.input,
            backgroundColor: colors.background,
            opacity: inactive ? 0.5 : 1,
          },
          style,
        ]}
      >
        <Pressable
          accessibilityRole="combobox"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ expanded: open, disabled: inactive, busy: loading }}
          accessibilityValue={{ text: showsValue ? triggerText : undefined }}
          disabled={inactive}
          onPress={show}
          testID={testID}
          style={{ flex: 1, minHeight: touchTarget - 2, paddingHorizontal: space.md, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm }}
        >
          <Text numberOfLines={1} style={{ flexShrink: 1, color: showsValue ? colors.foreground : colors.mutedForeground }}>
            {triggerText}
          </Text>
          <Text style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>▾</Text>
        </Pressable>
        {clearable && hasValue && !inactive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("combobox.clearSelection")}
            hitSlop={8}
            onPress={clear}
            testID={testID ? `${testID}-clear` : undefined}
            style={{ width: 32, alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ color: colors.mutedForeground, fontSize: fontSize.lg }}>×</Text>
          </Pressable>
        ) : null}
      </View>
      <Modal visible={open} transparent animationType={reduced ? "none" : "slide"} onRequestClose={close}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
            style={{ flex: 1 }}
            onPress={close}
            testID={testID ? `${testID}-backdrop` : undefined}
          />
          <View
            testID={testID ? `${testID}-panel` : undefined}
            style={{
              maxHeight: "70%",
              marginBottom: keyboard,
              paddingBottom: keyboard > 0 ? 0 : bottomInset,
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
            {searchable ? (
              <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
                <SearchBar value={search} onChange={changeSearch} placeholder={searchPlaceholder ?? t("combobox.searchPlaceholder")} testID={testID ? `${testID}-search` : undefined} />
              </View>
            ) : null}
            <FlatList
              // An error replaces the options: stale cached rows must not stay selectable.
              data={info ? [] : rows}
              keyExtractor={(row) => row.key}
              extraData={values}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                info ? (
                  <View style={{ padding: space.lg, gap: space.sm }}>
                    <Text accessibilityRole="alert" style={{ color: tones.error.foreground, fontSize: fontSize.sm }}>
                      {info.message ?? info.title ?? t("errorState.unknown")}
                    </Text>
                    {onRetry ? (
                      <Pressable accessibilityRole="button" hitSlop={8} onPress={onRetry}>
                        <Text style={{ color: colors.primary, fontSize: fontSize.sm, textDecorationLine: "underline" }}>{t("errorState.retry")}</Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : (
                  <Text style={{ padding: space.lg, textAlign: "center", color: colors.mutedForeground, fontSize: fontSize.sm }}>
                    {emptyMessage ?? t("combobox.emptyMessage")}
                  </Text>
                )
              }
              renderItem={({ item }) => {
                if (item.kind === "header") {
                  if (multiple) {
                    const members = groupMembers(item.group);
                    const count = members.filter((v) => values.includes(v)).length;
                    const state = count === 0 ? false : count === members.length ? true : "mixed";
                    return (
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityLabel={t("combobox.selectAllOfGroup", { group: item.label })}
                        accessibilityState={{ checked: state, disabled: inactive || members.length === 0 }}
                        disabled={inactive || members.length === 0}
                        onPress={() => toggleGroup(item.group)}
                        style={{ minHeight: touchTarget, paddingHorizontal: space.lg, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
                      >
                        <Text style={{ fontSize: fontSize.xs, fontWeight: "700", color: colors.mutedForeground }}>{item.label}</Text>
                        <Text style={{ color: colors.primary }}>{state === true ? "✓" : state === "mixed" ? "–" : ""}</Text>
                      </Pressable>
                    );
                  }
                  return (
                    <Text accessibilityRole="header" style={{ paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xs, fontSize: fontSize.xs, fontWeight: "700", color: colors.mutedForeground }}>
                      {item.label}
                    </Text>
                  );
                }
                const { option } = item;
                const isSelected = values.includes(option.value);
                return (
                  <Pressable
                    accessibilityRole={multiple ? "checkbox" : "radio"}
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: isSelected, disabled: Boolean(option.disabled) || inactive }}
                    disabled={option.disabled || inactive}
                    onPress={() => {
                      if (props.multiple) {
                        toggle(option.value);
                        return;
                      }
                      props.onChange(option.value);
                      close();
                    }}
                    style={{
                      minHeight: touchTarget,
                      paddingHorizontal: space.lg,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      opacity: option.disabled ? 0.4 : 1,
                    }}
                  >
                    <Text style={{ flexShrink: 1, fontWeight: isSelected ? "600" : "400" }}>{option.label}</Text>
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
