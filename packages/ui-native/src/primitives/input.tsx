import { useState } from "react";
import type { ComponentRef, Ref } from "react";
import { TextInput } from "react-native";
import type { TextInputProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";

export interface InputProps extends TextInputProps {
  /** Red border; also sets the accessibility invalid hint through `aria-invalid`. */
  invalid?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** Themed single-line `TextInput`; the border takes the ring colour while focused. */
export function Input({ invalid = false, editable = true, style, onFocus, onBlur, ref, ...props }: InputProps) {
  const { colors, radius, space, fontSize, touchTarget } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={colors.mutedForeground}
      aria-invalid={invalid || undefined}
      {...props}
      editable={editable}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        {
          minHeight: touchTarget,
          paddingHorizontal: space.md,
          borderWidth: 1,
          borderRadius: radius.md,
          borderColor: invalid ? colors.destructive : focused ? colors.ring : colors.input,
          backgroundColor: colors.background,
          color: colors.foreground,
          fontSize: fontSize.md,
          opacity: editable ? 1 : 0.5,
        },
        style,
      ]}
    />
  );
}
