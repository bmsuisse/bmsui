import { cloneElement, isValidElement } from "react";
import type { ReactElement } from "react";
import { View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";
import { FieldMessage } from "./field-message";

export interface FormFieldProps {
  /** Visible label text for the field. */
  label: string;
  /** Validation error text. When set, takes precedence over `description` and marks the child as invalid. */
  error?: string;
  /** Helper text shown below the child control when there's no `error`. */
  description?: string;
  /** Renders a "required" asterisk next to the label. */
  required?: boolean;
  /** The single form control (`Input`, `NumberInput`, `Select` …) this field wraps. */
  children: ReactElement;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface ChildProps {
  accessibilityLabel?: string;
  accessibilityHint?: string;
  invalid?: boolean;
}

/**
 * Wraps a single form control with a label, an optional required marker and either an `error` or a `description`.
 * The child gets the label as `accessibilityLabel` and the message as `accessibilityHint` (its own win), and
 * `invalid` while there is an error; the error line is a live region, so it is announced when it appears.
 */
export function FormField({ label, error, description, required, children, style, testID }: FormFieldProps) {
  const { space, tones } = useTheme();
  const message = error ?? description;
  const child = isValidElement<ChildProps>(children)
    ? cloneElement(children, {
        accessibilityLabel: children.props.accessibilityLabel ?? label,
        ...(message ? { accessibilityHint: children.props.accessibilityHint ?? message } : {}),
        ...(error ? { invalid: true } : {}),
      })
    : children;

  return (
    <View testID={testID} style={[{ gap: space.xs }, style]}>
      <Text variant="label">
        {label}
        {required ? <Text style={{ color: tones.error.foreground }}>{" *"}</Text> : null}
      </Text>
      {child}
      {error ? (
        <FieldMessage message={error} testID={testID ? `${testID}-error` : undefined} />
      ) : description ? (
        <Text variant="muted" testID={testID ? `${testID}-description` : undefined}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
