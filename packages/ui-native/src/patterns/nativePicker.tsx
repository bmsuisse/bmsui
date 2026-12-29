import { createContext, useContext, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { Platform, Pressable } from "react-native";
import { SheetPanel } from "../primitives/sheet";
import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

/** What `DateInput`/`TimeInput` read from the OS picker: the shape of `@react-native-community/datetimepicker`. */
export interface NativePickerModule {
  default: ComponentType<{
    value: Date;
    mode: "date" | "time";
    display?: "default" | "spinner" | "inline";
    is24Hour?: boolean;
    minimumDate?: Date;
    maximumDate?: Date;
    onChange?: (event: { type: string }, date?: Date) => void;
  }>;
  DateTimePickerAndroid: {
    open(params: {
      value: Date;
      mode: "date" | "time";
      is24Hour?: boolean;
      minimumDate?: Date;
      maximumDate?: Date;
      onChange?: (event: { type: string }, date?: Date) => void;
    }): void;
  };
}

const PickerContext = createContext<NativePickerModule | null>(null);

/**
 * Turns on the OS date/time pickers in `DateInput` and `TimeInput`. Optional: without it they stay typed entry only.
 * `import * as picker from "@react-native-community/datetimepicker"; <NativePickerProvider picker={picker}>`.
 */
export function NativePickerProvider({ picker, children }: { picker: NativePickerModule; children: ReactNode }) {
  return <PickerContext.Provider value={picker}>{children}</PickerContext.Provider>;
}

export const useNativePicker = (): NativePickerModule | null => useContext(PickerContext);

export interface PickerButtonProps {
  module: NativePickerModule;
  mode: "date" | "time";
  /** The field's current value; the picker opens on it (today when empty). */
  value: Date | null;
  min?: Date;
  max?: Date;
  is24Hour?: boolean;
  /** Accessible name of the button and title of the iOS sheet. */
  label: string;
  disabled?: boolean;
  testID?: string;
  onPick: (date: Date) => void;
}

/**
 * Button next to a typed field that opens the OS picker: the Material dialog on Android, an inline calendar (date) or
 * wheel (time) in a bottom sheet elsewhere. Picks go through the field's own validation.
 */
export function PickerButton({ module, mode, value, min, max, is24Hour, label, disabled, testID, onPick }: PickerButtonProps) {
  const { colors, touchTarget, fontSize } = useTheme();
  const [open, setOpen] = useState(false);
  const Picker = module.default;
  const current = value ?? new Date();

  const press = () => {
    if (Platform.OS === "android") {
      module.DateTimePickerAndroid.open({
        value: current,
        mode,
        is24Hour,
        minimumDate: min,
        maximumDate: max,
        onChange: (event, date) => {
          if (event.type === "set" && date) onPick(date);
        },
      });
    } else {
      setOpen(true);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        hitSlop={4}
        onPress={press}
        testID={testID}
        style={{ width: touchTarget, minHeight: touchTarget, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : 1 }}
      >
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: fontSize.lg, color: colors.mutedForeground }}>
          {mode === "date" ? "📅" : "🕒"}
        </Text>
      </Pressable>
      {Platform.OS === "android" ? null : (
        <SheetPanel open={open} onOpenChange={setOpen} title={label} testID={testID ? `${testID}-sheet` : "picker-sheet"}>
          <Picker
            value={current}
            mode={mode}
            display={mode === "date" ? "inline" : "spinner"}
            is24Hour={is24Hour}
            minimumDate={min}
            maximumDate={max}
            onChange={(event, date) => {
              if (event.type === "dismissed" || !date) return;
              onPick(date);
              if (mode === "date") setOpen(false);
            }}
          />
        </SheetPanel>
      )}
    </>
  );
}
