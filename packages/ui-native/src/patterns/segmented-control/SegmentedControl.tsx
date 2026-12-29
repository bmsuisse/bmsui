import { Pressable, View } from "react-native";
import type { ReactNode } from "react";
import { Text } from "../../primitives/text";
import { useTheme } from "../../theme/BmsThemeProvider";

export interface SegmentedControlOption<T extends string = string> {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** @default "default" */
  size?: "sm" | "default";
  /** Segments share the width equally. @default false */
  fullWidth?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/** A single-choice pill switch (radio semantics); the selected segment is raised. */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onValueChange,
  size = "default",
  fullWidth = false,
  disabled = false,
  accessibilityLabel,
  testID,
}: SegmentedControlProps<T>) {
  const { colors, radius, space, fontSize } = useTheme();
  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: "row",
        alignSelf: fullWidth ? "stretch" : "flex-start",
        padding: 2,
        gap: 2,
        borderRadius: radius.md,
        backgroundColor: colors.muted,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const off = disabled || Boolean(option.disabled);
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected, disabled: off }}
            disabled={off}
            onPress={() => onValueChange(option.value)}
            style={{
              flex: fullWidth ? 1 : undefined,
              minHeight: size === "sm" ? 28 : 36,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: space.xs,
              paddingHorizontal: space.md,
              borderRadius: radius.sm,
              backgroundColor: selected ? colors.background : "transparent",
              opacity: off ? 0.5 : 1,
            }}
          >
            {option.icon}
            <Text
              style={{
                color: selected ? colors.foreground : colors.mutedForeground,
                fontSize: size === "sm" ? fontSize.xs : fontSize.sm,
                fontWeight: "500",
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
