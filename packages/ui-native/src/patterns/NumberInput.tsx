import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { addPrecise, clampNumber, formatLocaleNumber, parseLocaleNumber, roundTo } from "../lib/numberField";
import { getI18n, useFormatLocale, useLabels } from "../i18n/locale";
import type { IntegratedI18n } from "../i18n/locale";
import { Button } from "../primitives/button";
import { Input } from "../primitives/input";
import type { InputProps } from "../primitives/input";
import { useTheme } from "../theme/BmsThemeProvider";
import { useFormCommit } from "./formCommit";

export interface NumberInputLabels {
  increment: string;
  decrement: string;
}

export const numberInputLabelsFor = ({ t }: IntegratedI18n): NumberInputLabels => ({
  increment: t("numberInput.increment"),
  decrement: t("numberInput.decrement"),
});

export const defaultNumberInputLabels: NumberInputLabels = numberInputLabelsFor(getI18n("en", false));

export interface NumberInputProps extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "onChangeText"> {
  /** The number, or `null` for an empty field. */
  value: number | null;
  /** Called with the parsed (and clamped) number once typed text is committed, or on every step. `null` when cleared. */
  onValueChange: (value: number | null) => void;
  /** Called when the typed text becomes (in)valid, so a form can block submit while the field holds a non-number. */
  onInvalidChange?: (invalid: boolean) => void;
  min?: number;
  max?: number;
  /** Amount for the stepper buttons. @default 1 */
  step?: number;
  /** Fixed number of decimals shown (`2` -> `1’234.50`). Omit to show the value as is. */
  decimals?: number;
  /** Extra `Intl.NumberFormat` options for the display. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Display and parse locale. @default "de-CH" */
  locale?: string;
  /** Shows − / + buttons next to the field. */
  stepper?: boolean;
  labels?: Partial<NumberInputLabels>;
}

/**
 * Number field in the app locale (de-CH shows `1’234.50`). Reads `1234,5`, `1'234.50`, `1 234` alike. Text commits on
 * blur or submit; out-of-range numbers are clamped to `min`/`max`; text that is no number marks the field invalid
 * and keeps the previous value.
 */
export function NumberInput({
  value,
  onValueChange,
  onInvalidChange,
  min,
  max,
  step = 1,
  decimals,
  formatOptions,
  locale: localeProp,
  stepper = false,
  labels,
  editable = true,
  readOnly,
  invalid,
  onFocus,
  onBlur,
  onSubmitEditing,
  testID,
  ...props
}: NumberInputProps) {
  const locale = useFormatLocale(localeProp);
  const l = useLabels(numberInputLabelsFor, labels);
  const { space } = useTheme();
  const format = (n: number | null) => formatLocaleNumber(n, locale, { decimals, formatOptions });
  const [text, setText] = useState(() => format(value));
  const [typedInvalid, setTypedInvalid] = useState(false);
  // Bumped on every commit so the text re-syncs even when the parent keeps (or clamps back to) the same value.
  const [commits, setCommits] = useState(0);
  const dirty = useRef(false);
  const focused = useRef(false);
  const invalidRef = useRef(false);
  const setInvalid = (next: boolean) => {
    if (invalidRef.current === next) return;
    invalidRef.current = next;
    setTypedInvalid(next);
    onInvalidChange?.(next);
  };

  useEffect(() => {
    if (focused.current && dirty.current) return;
    setText(format(value));
    setInvalid(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync only when the value or its display changes
  }, [value, commits, locale, decimals, JSON.stringify(formatOptions)]);

  const emit = (next: number | null) => {
    dirty.current = false;
    setInvalid(false);
    setText(format(next));
    setCommits((n) => n + 1);
    if (next !== value) onValueChange(next);
  };

  /** `false` while the field holds text that is not a number. */
  const commit = (): boolean => {
    if (!dirty.current) return !invalidRef.current;
    if (!text.trim()) {
      emit(null);
      return true;
    }
    const parsed = parseLocaleNumber(text, locale, formatOptions);
    if (parsed == null) {
      dirty.current = false;
      setInvalid(true);
      return false;
    }
    emit(clampNumber(decimals != null ? roundTo(parsed, decimals) : parsed, min, max));
    return true;
  };

  useFormCommit(commit);

  const isEditable = readOnly !== undefined ? !readOnly : editable !== false;
  // What stepping starts from: the typed draft while it parses, else the committed value.
  const draft = dirty.current ? (parseLocaleNumber(text, locale, formatOptions) ?? value) : value;

  const stepBy = (direction: 1 | -1) => {
    const base = draft;
    const next = base == null ? (direction > 0 ? (min ?? 0) : (max ?? 0)) : addPrecise(base, direction * step);
    emit(clampNumber(next, min, max));
  };

  const atMax = max != null && draft != null && draft >= max;
  const atMin = min != null && draft != null && draft <= min;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
      <Input
        // Phone decimal pads have no minus key: only use one when negatives are impossible.
        keyboardType={min != null && min >= 0 ? "decimal-pad" : "numbers-and-punctuation"}
        autoCorrect={false}
        {...props}
        testID={testID}
        editable={isEditable}
        readOnly={readOnly}
        invalid={typedInvalid || invalid}
        accessibilityValue={{ min, max, now: value ?? undefined, text: text || undefined }}
        value={text}
        onChangeText={(next) => {
          dirty.current = true;
          setText(next);
          setInvalid(false);
        }}
        onFocus={(event) => {
          focused.current = true;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focused.current = false;
          commit();
          onBlur?.(event);
        }}
        onSubmitEditing={(event) => {
          commit();
          onSubmitEditing?.(event);
        }}
        style={[{ flex: 1 }, props.style]}
      />
      {stepper ? (
        <>
          <Button
            variant="outline"
            size="icon"
            accessibilityLabel={l.decrement}
            disabled={!isEditable || atMin}
            onPress={() => stepBy(-1)}
            testID={testID ? `${testID}-decrement` : undefined}
          >
            −
          </Button>
          <Button
            variant="outline"
            size="icon"
            accessibilityLabel={l.increment}
            disabled={!isEditable || atMax}
            onPress={() => stepBy(1)}
            testID={testID ? `${testID}-increment` : undefined}
          >
            +
          </Button>
        </>
      ) : null}
    </View>
  );
}
