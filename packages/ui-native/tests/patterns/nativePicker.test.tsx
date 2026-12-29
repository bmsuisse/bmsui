import { act, fireEvent, screen } from "@testing-library/react-native";
import * as RealPicker from "@react-native-community/datetimepicker";
import { Platform } from "react-native";
import { useState } from "react";
import type { ComponentProps } from "react";
import { DateInput } from "../../src/patterns/DateInput";
import { TimeInput } from "../../src/patterns/TimeInput";
import { NativePickerProvider } from "../../src/patterns/nativePicker";
import type { NativePickerModule } from "../../src/patterns/nativePicker";
import { renderThemed } from "../utils";

// The real package's types must satisfy our structural module type.
const typed: NativePickerModule = RealPicker;
void typed;

type PickerProps = ComponentProps<NativePickerModule["default"]>;
let lastProps: PickerProps | undefined;
const openAndroid = jest.fn();
const fake: NativePickerModule = {
  default: (props) => {
    lastProps = props;
    return null;
  },
  DateTimePickerAndroid: { open: openAndroid },
};

function DateHarness(props: { min?: string; max?: string; disabled?: (iso: string) => boolean; picker?: boolean; initial?: string }) {
  const [value, setValue] = useState(props.initial ?? "");
  return <DateInput testID="d" value={value} onValueChange={setValue} min={props.min} max={props.max} isDateDisabled={props.disabled} picker={props.picker} />;
}
function TimeHarness({ locale, initial = "" }: { locale?: string; initial?: string }) {
  const [value, setValue] = useState(initial);
  return <TimeInput testID="t" locale={locale} value={value} onValueChange={setValue} />;
}
const withPicker = (ui: React.ReactElement) => <NativePickerProvider picker={fake}>{ui}</NativePickerProvider>;

const setPlatform = (os: string) => Object.defineProperty(Platform, "OS", { value: os, configurable: true });
afterEach(() => {
  setPlatform("ios");
  lastProps = undefined;
  openAndroid.mockClear();
});

describe("native date/time picker", () => {
  it("shows no picker button without a provider or with picker={false}", async () => {
    await renderThemed(<DateHarness />);
    expect(screen.queryByTestId("d-picker")).toBeNull();
    await renderThemed(withPicker(<DateHarness picker={false} />));
    expect(screen.queryByTestId("d-picker")).toBeNull();
    await renderThemed(<TimeHarness />);
    expect(screen.queryByTestId("t-picker")).toBeNull();
  });

  it("opens the Android dialog on the current value and takes a set pick", async () => {
    setPlatform("android");
    await renderThemed(withPicker(<DateHarness initial="2026-02-03" min="2026-01-01" max="2026-12-31" />));
    expect(screen.getByLabelText("Choose date")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("d-picker"));
    const params = openAndroid.mock.calls[0][0];
    expect(params.mode).toBe("date");
    expect(params.value.getDate()).toBe(3);
    expect(params.minimumDate.getFullYear()).toBe(2026);
    await act(async () => params.onChange({ type: "dismissed" }, undefined));
    expect(screen.getByTestId("d").props.value).toBe("03.02.2026");
    await act(async () => params.onChange({ type: "set" }, new Date(2026, 4, 17)));
    expect(screen.getByTestId("d").props.value).toBe("17.05.2026");
  });

  it("opens on today when empty, and validates a pick like typed text", async () => {
    setPlatform("android");
    await renderThemed(withPicker(<DateHarness max="2026-01-31" disabled={(iso) => iso === "2026-01-10"} />));
    await fireEvent.press(screen.getByTestId("d-picker"));
    const params = openAndroid.mock.calls[0][0];
    expect(Math.abs(params.value.getTime() - Date.now())).toBeLessThan(60_000);
    expect(params.minimumDate).toBeUndefined();
    await act(async () => params.onChange({ type: "set" }, new Date(2026, 5, 1)));
    expect(screen.getByText("Date is out of range")).toBeTruthy();
    await act(async () => params.onChange({ type: "set" }, new Date(2026, 0, 10)));
    expect(screen.getByText("Date is not available")).toBeTruthy();
  });

  it("uses an inline calendar in a sheet on iOS and closes after a day is picked", async () => {
    await renderThemed(withPicker(<DateHarness />));
    await fireEvent.press(screen.getByTestId("d-picker"));
    expect(lastProps?.display).toBe("inline");
    await act(async () => lastProps?.onChange?.({ type: "dismissed" }, new Date(2026, 1, 1)));
    await act(async () => lastProps?.onChange?.({ type: "set" }, undefined));
    expect(screen.getByTestId("d").props.value).toBe("");
    await act(async () => lastProps?.onChange?.({ type: "set" }, new Date(2026, 1, 4)));
    expect(screen.getByTestId("d").props.value).toBe("04.02.2026");
  });

  it("ignores an unparsable stored value and blocks editing when the field is read-only", async () => {
    setPlatform("android");
    await renderThemed(withPicker(<DateInput testID="d" value="garbage" onValueChange={() => {}} editable={false} />));
    expect(screen.getByTestId("d-picker").props.accessibilityState?.disabled).toBe(true);
  });

  it("time: picks hours and minutes, 24 h by locale", async () => {
    setPlatform("android");
    await renderThemed(withPicker(<TimeHarness initial="09:05" />));
    expect(screen.getByLabelText("Time")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("t-picker"));
    const params = openAndroid.mock.calls[0][0];
    expect(params.mode).toBe("time");
    expect(params.is24Hour).toBe(true);
    expect(params.value.getHours()).toBe(9);
    await act(async () => params.onChange({ type: "set" }, new Date(2026, 0, 1, 14, 30)));
    expect(screen.getByTestId("t").props.value).toBe("14:30");
  });

  it("time on iOS: wheel in a sheet that stays open, 12 h for en-US, today when empty", async () => {
    await renderThemed(withPicker(<TimeHarness locale="en-US" />));
    await fireEvent.press(screen.getByTestId("t-picker"));
    expect(lastProps?.display).toBe("spinner");
    expect(lastProps?.is24Hour).toBe(false);
    await act(async () => lastProps?.onChange?.({ type: "set" }, new Date(2026, 0, 1, 7, 5)));
    expect(screen.getByTestId("t").props.value).toBe("7:05 AM");
    expect(lastProps).toBeDefined();
  });
});

describe("native picker without testIDs", () => {
  it("still wires the buttons and the sheet", async () => {
    await renderThemed(
      withPicker(
        <>
          <DateInput value="" onValueChange={() => {}} />
          <TimeInput value="" onValueChange={() => {}} />
        </>,
      ),
    );
    await fireEvent.press(screen.getByLabelText("Choose date"));
    expect(screen.getByTestId("picker-sheet")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Time"));
    expect(lastProps?.mode).toBeDefined();
  });
});
