import { useEffect, useRef, useState } from "react";
import { useFormCommit } from "./formCommit";
import type { TextInputFocusEvent, TextInputSubmitEditingEvent } from "react-native";

export interface TypedFieldOptions<E extends string> {
  /** What the field shows for the current value; the text re-syncs whenever this changes. */
  display: string;
  /** Why `text` is rejected, or `null`. Only called with non-empty text. */
  check: (text: string) => E | null;
  /** Receives text that passed `check`; emits the value change and returns the text to show. */
  accept: (text: string) => string;
  /** Receives a committed empty field. */
  onClear: () => void;
  onInvalidChange?: (invalid: boolean, reason?: E) => void;
  onFocus?: (event: TextInputFocusEvent) => void;
  onBlur?: (event: TextInputFocusEvent) => void;
  onSubmitEditing?: (event: TextInputSubmitEditingEvent) => void;
}

/**
 * Typed text that commits on blur or submit (like the web `DateInput`/`TimeInput`): rejected text keeps the
 * previous value and reports a reason; outside value changes don't clobber text being typed.
 */
export function useTypedField<E extends string>({
  display,
  check,
  accept,
  onClear,
  onInvalidChange,
  onFocus,
  onBlur,
  onSubmitEditing,
}: TypedFieldOptions<E>) {
  const [text, setText] = useState(display);
  const [error, setErrorState] = useState<E | null>(null);
  const dirty = useRef(false);
  const focused = useRef(false);
  const errorRef = useRef<E | null>(null);

  const setError = (next: E | null) => {
    if (errorRef.current === next) return;
    errorRef.current = next;
    setErrorState(next);
    onInvalidChange?.(next != null, next ?? undefined);
  };

  useEffect(() => {
    if (focused.current && dirty.current) return;
    setText(display);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync only when the shown value changes
  }, [display]);

  /** `false` while the field holds text that was rejected. */
  const commit = (): boolean => {
    if (!dirty.current) return errorRef.current == null;
    dirty.current = false;
    if (!text.trim()) {
      setError(null);
      onClear();
      return true;
    }
    const problem = check(text);
    setError(problem);
    if (!problem) setText(accept(text));
    return !problem;
  };

  useFormCommit(commit);

  return {
    error,
    inputProps: {
      value: text,
      onChangeText: (next: string) => {
        dirty.current = true;
        setText(next);
        // Don't scold mid-typing: the error clears now and shows again on the next commit.
        setError(null);
      },
      onFocus: (event: TextInputFocusEvent) => {
        focused.current = true;
        onFocus?.(event);
      },
      onBlur: (event: TextInputFocusEvent) => {
        focused.current = false;
        commit();
        onBlur?.(event);
      },
      onSubmitEditing: (event: TextInputSubmitEditingEvent) => {
        commit();
        onSubmitEditing?.(event);
      },
    },
  };
}
