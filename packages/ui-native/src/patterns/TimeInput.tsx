import { View } from "react-native";
import { formatTime, parseTime, timePlaceholder, timeToMinutes, toTime, usesHour12 } from "../lib/timeField";
import { getI18n, useFormatLocale, useIntegratedI18n, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { Input } from "../primitives/input";
import type { InputProps } from "../primitives/input";
import { FieldMessage } from "./field-message";
import { PickerButton, useNativePicker } from "./nativePicker";
import { useTypedField } from "./useTypedField";

/** Why the entry was rejected: it is no time (`invalid`) or lies outside `min`/`max` (`range`). */
export type TimeInputError = "invalid" | "range";

export interface TimeInputLabels {
  invalid: string;
  outOfRange: string;
}

export const timeInputLabelsFor = ({ t }: IntegratedI18n): TimeInputLabels => ({
  invalid: t("timeInput.invalid"),
  outOfRange: t("timeInput.outOfRange"),
});

export const defaultTimeInputLabels: TimeInputLabels = timeInputLabelsFor(getI18n("en", false));

export interface TimeInputProps extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "onChangeText"> {
  /** `HH:mm` (24 h; the time part of an ISO datetime is accepted too), or `""` for none. */
  value: string;
  /** Called with `HH:mm` (or `""` when cleared). Only real times within `min`/`max` get here. */
  onValueChange: (time: string) => void;
  /** Called when the field becomes (in)valid; `reason` is set when `invalid` is true. */
  onInvalidChange?: (invalid: boolean, reason?: TimeInputError) => void;
  /** Display and parse clock. @default "de-CH" (24 h `14:30`); `en-US` shows `2:30 PM` */
  locale?: string;
  /** Earliest allowed `HH:mm`. */
  min?: string;
  /** Latest allowed `HH:mm`. */
  max?: string;
  /** Shows the error text under the field. Turn off to render it yourself via `onInvalidChange`. @default true */
  showError?: boolean;
  labels?: Partial<TimeInputLabels>;
  /** Shows the OS time picker button when a `NativePickerProvider` is mounted. @default true */
  picker?: boolean;
}

const timeToDate = (time: string): Date | null => {
  const minutes = timeToMinutes(time);
  if (minutes == null) return null;
  const date = new Date();
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
};

/**
 * Time-of-day field in the app's clock (24 h `14:30` in de-CH). The value is `HH:mm`. Accepts `9`, `930`, `9:30`,
 * `09.30` and an am/pm suffix. Commits on blur or submit; rejected text keeps the previous value. With a
 * `NativePickerProvider` a button opens the OS time picker.
 */
export function TimeInput({
  value,
  onValueChange,
  onInvalidChange,
  locale: localeProp,
  min,
  max,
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
}: TimeInputProps) {
  const locale = useFormatLocale(localeProp);
  const l = useLabels(timeInputLabelsFor, labels);
  const current = toTime(value);
  const lo = timeToMinutes(toTime(min));
  const hi = timeToMinutes(toTime(max));
  const native = useNativePicker();
  const { t } = useIntegratedI18n();
  const { error, inputProps, applyText } = useTypedField<TimeInputError>({
    display: formatTime(current, locale),
    check: (text) => {
      const time = parseTime(text);
      if (time == null) return "invalid";
      const at = timeToMinutes(time) as number;
      return (lo != null && at < lo) || (hi != null && at > hi) ? "range" : null;
    },
    accept: (text) => {
      const time = parseTime(text) as string;
      if (time !== current) onValueChange(time);
      return formatTime(time, locale);
    },
    onClear: () => {
      if (current) onValueChange("");
    },
    onInvalidChange,
    onFocus,
    onBlur,
    onSubmitEditing,
  });
  const message = showError ? (error === "invalid" ? l.invalid : error === "range" ? l.outOfRange : "") : "";

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
      <Input
        style={{ flex: 1 }}
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
        placeholder={placeholder ?? timePlaceholder(locale)}
        {...props}
        {...inputProps}
        testID={testID}
        invalid={error != null || invalid}
      />
      {native && picker ? (
        <PickerButton
          module={native}
          mode="time"
          value={timeToDate(current)}
          is24Hour={!usesHour12(locale)}
          label={t("dateTimeInput.time")}
          disabled={props.editable === false}
          testID={testID ? `${testID}-picker` : undefined}
          onPick={(date) => applyText(`${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`)}
        />
      ) : null}
      </View>
      {message ? <FieldMessage message={message} testID={testID ? `${testID}-error` : undefined} /> : null}
    </View>
  );
}
