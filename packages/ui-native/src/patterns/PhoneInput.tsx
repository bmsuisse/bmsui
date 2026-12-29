import { useRef, useState } from "react";
import { normalizePhone } from "../lib/swissPhone";
import { Input } from "../primitives/input";
import { useFormCommit } from "./formCommit";
import type { InputProps } from "../primitives/input";

export interface PhoneInputProps extends Omit<InputProps, "value" | "defaultValue" | "onChange" | "onChangeText"> {
  /** The number as shown. Omit (with `defaultValue`) to let the field keep its own text. */
  value?: string;
  defaultValue?: string;
  /** Called with the typed text on every keystroke, and with the normalised number when the field is left. */
  onValueChange?: (value: string) => void;
  /** Reformats the text on blur/submit. Default `normalizePhone` (Swiss numbers to `+41 79 123 45 67`, others as typed). Pass `(v) => v` to switch it off. */
  normalize?: (value: string) => string;
}

/**
 * Phone field with the dial pad that reformats a Swiss number (`079…`, `0041…`, `+41…`) into `+41 79 123 45 67`
 * when the user leaves it, never while typing. Numbers with another country code stay as typed.
 */
export function PhoneInput({
  value,
  defaultValue,
  onValueChange,
  normalize = normalizePhone,
  placeholder,
  editable,
  readOnly,
  onBlur,
  onSubmitEditing,
  ...props
}: PhoneInputProps) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const controlled = value !== undefined;
  const shown = controlled ? value : inner;

  const dirty = useRef(false);
  const isEditable = readOnly !== undefined ? !readOnly : editable !== false;

  const set = (next: string) => {
    if (!controlled) setInner(next);
    onValueChange?.(next);
  };
  // Only text the user changed is reformatted: an untouched or read-only number is never rewritten.
  const tidy = () => {
    if (!dirty.current || !isEditable) return;
    dirty.current = false;
    const next = normalize(shown);
    if (next !== shown) set(next);
  };
  useFormCommit(tidy);

  return (
    <Input
      keyboardType="phone-pad"
      textContentType="telephoneNumber"
      autoComplete="tel"
      placeholder={placeholder ?? "079 000 00 00"}
      {...props}
      editable={editable}
      readOnly={readOnly}
      value={shown}
      onChangeText={(next) => {
        dirty.current = true;
        set(next);
      }}
      onBlur={(event) => {
        tidy();
        onBlur?.(event);
      }}
      onSubmitEditing={(event) => {
        tidy();
        onSubmitEditing?.(event);
      }}
    />
  );
}
