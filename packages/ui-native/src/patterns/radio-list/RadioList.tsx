import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { RadioGroup, RadioGroupItem } from "../../primitives/radio-group";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";
import { withAlpha } from "../visual";

/** One choice of a {@link RadioList}. */
export interface RadioListOption<T extends string = string> {
  value: T;
  label: ReactNode;
  /** Secondary line under the label. */
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioListProps<T extends string = string> {
  options: RadioListOption<T>[];
  /** Selected value, `""` for none. */
  value: T | "";
  onValueChange: (value: T) => void;
  /** `card` puts each option in a bordered, pressable box that highlights when selected. @default "default" */
  variant?: "default" | "card";
  /** `horizontal` lays options out in a wrapping row (cards share the width). @default "vertical" */
  orientation?: "vertical" | "horizontal";
  /** Accepted for web parity (form field name); native has no form submission. */
  name?: string;
  disabled?: boolean;
  /** Accepted for web parity; has no effect on native. */
  required?: boolean;
  /** Accessible name of the radio group (`aria-label` on the web). */
  accessibilityLabel?: string;
  /** Test id of the group; options get `${testID}-option-${value}`. @default "radio-list" */
  testID?: string;
}

/** A labelled list of mutually exclusive choices, each with an optional description; `variant="card"` for prominent choices. */
export function RadioList<T extends string = string>({
  options,
  value,
  onValueChange,
  variant = "default",
  orientation = "vertical",
  name: _name,
  disabled,
  required: _required,
  accessibilityLabel,
  testID = "radio-list",
}: RadioListProps<T>) {
  const { colors, radius, space, fontSize } = useTheme();
  const card = variant === "card";
  const horizontal = orientation === "horizontal";
  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={{
        flexDirection: horizontal ? "row" : "column",
        flexWrap: horizontal ? "wrap" : "nowrap",
        gap: card ? space.sm : horizontal ? space.lg : space.md,
      }}
    >
      {options.map((option) => {
        const checked = option.value === value;
        const off = Boolean(disabled || option.disabled);
        const item = (
          <RadioGroupItem
            value={option.value}
            disabled={option.disabled}
            testID={`${testID}-option-${option.value}`}
            label={
              <View style={{ flexShrink: 1, gap: 2 }}>
                <TextNode style={{ color: colors.foreground, fontSize: fontSize.sm, fontWeight: "500" }}>{option.label}</TextNode>
                {option.description != null && option.description !== "" ? (
                  <TextNode style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>{option.description}</TextNode>
                ) : null}
              </View>
            }
          />
        );
        if (!card) return <View key={option.value}>{item}</View>;
        // The box is pressable too, so the padding around the row selects; the inner row keeps the radio semantics.
        return (
          <Pressable
            key={option.value}
            accessible={false}
            disabled={off}
            onPress={() => onValueChange(option.value)}
            style={{
              flexGrow: horizontal ? 1 : 0,
              minWidth: horizontal ? 160 : undefined,
              padding: space.md,
              borderWidth: 1,
              borderRadius: radius.md,
              borderColor: checked ? colors.ring : colors.input,
              backgroundColor: checked ? withAlpha(colors.accent, 0.05) : colors.background,
            }}
          >
            {item}
          </Pressable>
        );
      })}
    </RadioGroup>
  );
}
