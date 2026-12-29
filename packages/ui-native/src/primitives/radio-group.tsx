import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import type { PressableProps, ViewProps } from "react-native";
import { useTheme } from "../theme/BmsThemeProvider";
import { TextNode } from "./textNode";

interface RadioContext {
  value: string | undefined;
  onValueChange: ((value: string) => void) | undefined;
  disabled: boolean;
}

const RadioGroupContext = /* @__PURE__ */ createContext<RadioContext>({ value: undefined, onValueChange: undefined, disabled: false });

export interface RadioGroupProps extends ViewProps {
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
}

/** Groups `RadioGroupItem`s; one value is selected at a time. */
export function RadioGroup({ value, onValueChange, disabled = false, style, ...props }: RadioGroupProps) {
  const { space } = useTheme();
  return (
    <RadioGroupContext.Provider value={{ value, onValueChange, disabled }}>
      <View accessibilityRole="radiogroup" {...props} style={[{ gap: space.md }, style]} />
    </RadioGroupContext.Provider>
  );
}

export interface RadioGroupItemProps extends Omit<PressableProps, "children" | "style" | "onPress"> {
  value: string;
  /** Text next to the circle; the whole row is the touch target. */
  label?: ReactNode;
}

export function RadioGroupItem({ value, label, disabled, accessibilityState, ...props }: RadioGroupItemProps) {
  const group = useContext(RadioGroupContext);
  const { colors, space } = useTheme();
  const checked = group.value === value;
  const off = disabled || group.disabled;
  return (
    <Pressable
      accessibilityRole="radio"
      {...props}
      disabled={off}
      onPress={() => group.onValueChange?.(value)}
      accessibilityState={{ ...accessibilityState, checked, disabled: off }}
      hitSlop={8}
      style={{ flexDirection: "row", alignItems: "center", gap: space.sm, opacity: off ? 0.5 : 1 }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 1,
          borderColor: checked ? colors.primary : colors.input,
          backgroundColor: colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {checked ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary }} /> : null}
      </View>
      <TextNode variant="label">{label}</TextNode>
    </Pressable>
  );
}
