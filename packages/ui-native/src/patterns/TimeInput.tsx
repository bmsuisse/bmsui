import { View } from "react-native";
import { formatTime, parseTime, timePlaceholder, timeToMinutes, toTime } from "../lib/timeField";
import { getI18n, useFormatLocale, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { Input } from "../primitives/input";
import type { InputProps } from "../primitives/input";
import { FieldMessage } from "./field-message";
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
}

/**
 * Time-of-day field in the app's clock (24 h `14:30` in de-CH). The value is `HH:mm`. Accepts `9`, `930`, `9:30`,
 * `09.30` and an am/pm suffix. Commits on blur or submit; rejected text keeps the previous value.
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
  const { error, inputProps } = useTypedField<TimeInputError>({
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
      <Input
        keyboardType="numbers-and-punctuation"
        autoCorrect={false}
        placeholder={placeholder ?? timePlaceholder(locale)}
        {...props}
        {...inputProps}
        testID={testID}
        invalid={error != null || invalid}
      />
      {message ? <FieldMessage message={message} testID={testID ? `${testID}-error` : undefined} /> : null}
    </View>
  );
}
