import { View } from "react-native";
import { datePlaceholder, formatIsoDay, parseIsoDay, toLocalIsoDay } from "../lib/dateField";
import { getI18n, useFormatLocale, useIntegratedI18n, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { Input } from "../primitives/input";
import type { InputProps } from "../primitives/input";
import { FieldMessage } from "./field-message";
import { PickerButton, useNativePicker } from "./nativePicker";
import { useTypedField } from "./useTypedField";

/** Why the entry was rejected: it is no date (`invalid`), a real date outside `min`/`max` (`range`), or one `isDateDisabled` blocks (`disabled`). */
export type DateInputError = "invalid" | "range" | "disabled";

export interface DateInputLabels {
  invalid: string;
  outOfRange: string;
  unavailable: string;
}

export const dateInputLabelsFor = ({ t }: IntegratedI18n): DateInputLabels => ({
  invalid: t("dateInput.invalid"),
  outOfRange: t("dateInput.outOfRange"),
  unavailable: t("dateInput.unavailable"),
});

export const defaultDateInputLabels: DateInputLabels = dateInputLabelsFor(getI18n("en", false));

export interface DateInputProps extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "onChangeText"> {
  /** ISO day `yyyy-mm-dd` (the date part of an ISO datetime is accepted too), or `""` for none. */
  value: string;
  /** Called with an ISO day (or `""` when cleared). Only real dates within `min`/`max` get here. */
  onValueChange: (iso: string) => void;
  /** Called when the field becomes (in)valid; `reason` is set when `invalid` is true. */
  onInvalidChange?: (invalid: boolean, reason?: DateInputError) => void;
  /** Display and parse order. @default "de-CH" (dd.mm.yyyy) */
  locale?: string;
  /** Earliest allowed ISO day. */
  min?: string;
  /** Latest allowed ISO day. */
  max?: string;
  /** Blocks single days (weekends, holidays): typed ones are rejected like out-of-range dates. */
  isDateDisabled?: (iso: string) => boolean;
  /** Shows the error text under the field. Turn off to render it yourself via `onInvalidChange`. @default true */
  showError?: boolean;
  labels?: Partial<DateInputLabels>;
  /** Shows the OS date picker button when a `NativePickerProvider` is mounted. @default true */
  picker?: boolean;
}

const toDay = (iso: string): string => iso.slice(0, 10);

const errorMessage = (error: DateInputError | null, l: DateInputLabels): string =>
  error === "invalid" ? l.invalid : error === "range" ? l.outOfRange : error === "disabled" ? l.unavailable : "";

/**
 * Day field that shows and reads the app's locale (dd.mm.yyyy in de-CH). The value is an ISO day. Text commits on
 * blur or submit; rejected text keeps the previous value, marks the field invalid and shows a message. With a
 * `NativePickerProvider` a button opens the OS date picker; its picks are validated like typed text.
 */
export function DateInput({
  value,
  onValueChange,
  onInvalidChange,
  locale: localeProp,
  min,
  max,
  isDateDisabled,
  showError = true,
  labels,
  picker = true,
  placeholder,
  invalid,
  onFocus,
  onBlur,
  onSubmitEditing,
  testID,
  ...props
}: DateInputProps) {
  const locale = useFormatLocale(localeProp);
  const l = useLabels(dateInputLabelsFor, labels);
  const minDay = min ? toDay(min) : "";
  const maxDay = max ? toDay(max) : "";
  const native = useNativePicker();
  const parsed = value ? new Date(`${toDay(value)}T12:00:00`) : null;
  const pickerValue = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
  const { t } = useIntegratedI18n();
  const { error, inputProps, applyText } = useTypedField<DateInputError>({
    display: formatIsoDay(value, locale),
    check: (text) => {
      const iso = parseIsoDay(text, locale);
      if (iso == null) return "invalid";
      if ((minDay && iso < minDay) || (maxDay && iso > maxDay)) return "range";
      return isDateDisabled?.(iso) ? "disabled" : null;
    },
    accept: (text) => {
      const iso = parseIsoDay(text, locale) as string;
      if (iso !== toDay(value)) onValueChange(iso);
      return formatIsoDay(iso, locale);
    },
    onClear: () => {
      if (value) onValueChange("");
    },
    onInvalidChange,
    onFocus,
    onBlur,
    onSubmitEditing,
  });
  const message = showError ? errorMessage(error, l) : "";

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Input
        style={{ flex: 1 }}
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
        placeholder={placeholder ?? datePlaceholder(locale)}
        {...props}
        {...inputProps}
        testID={testID}
        invalid={error != null || invalid}
      />
      {native && picker ? (
        <PickerButton
          module={native}
          mode="date"
          value={pickerValue}
          min={minDay ? new Date(`${minDay}T00:00:00`) : undefined}
          max={maxDay ? new Date(`${maxDay}T23:59:59`) : undefined}
          label={t("dateInput.openCalendar")}
          disabled={props.editable === false}
          testID={testID ? `${testID}-picker` : undefined}
          onPick={(date) => applyText(formatIsoDay(toLocalIsoDay(date), locale))}
        />
      ) : null}
      </View>
      {message ? <FieldMessage message={message} testID={testID ? `${testID}-error` : undefined} /> : null}
    </View>
  );
}
