import { fireEvent, screen, within } from "@testing-library/react-native";
import { useState } from "react";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { SelectField } from "../../src/patterns/SelectField";
import type { SelectFieldProps } from "../../src/patterns/SelectField";
import { renderThemed } from "../utils";

jest.setTimeout(20000); // cold Modal renders are slow when several suites run in parallel

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta", disabled: true },
  { value: "c", label: "Gamma" },
];

function Harness(props: Partial<SelectFieldProps> & { initial?: string | null }) {
  const [value, setValue] = useState<string | null>(props.initial ?? null);
  return (
    <SelectField
      testID="s"
      options={options}
      placeholder="Pick one"
      {...props}
      value={value}
      onValueChange={(v) => {
        props.onValueChange?.(v);
        setValue(v);
      }}
    />
  );
}

describe("SelectField", () => {
  it("shows the placeholder, or the selected label", async () => {
    await renderThemed(<Harness />);
    expect(within(screen.getByTestId("s")).getByText("Pick one")).toBeTruthy();
    expect(screen.getByRole("combobox")).toHaveAccessibilityValue({ text: undefined });
    await renderThemed(<Harness initial="c" />);
    expect(within(screen.getByTestId("s")).getByText("Gamma")).toBeTruthy();
    expect(screen.getByRole("combobox")).toHaveAccessibilityValue({ text: "Gamma" });
  });

  it("defaults to an empty placeholder", async () => {
    await renderThemed(<SelectField options={options} value="" onValueChange={() => {}} />);
    expect(screen.getByRole("combobox")).toBeTruthy();
  });

  it("opens the list, selects an option and closes", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} initial="a" />);
    expect(screen.queryByRole("radio")).toBeNull();
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getByRole("combobox")).toBeExpanded();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "Alpha" })).toBeSelected();
    expect(screen.getByRole("radio", { name: "Gamma" })).not.toBeSelected();
    await fireEvent.press(screen.getByRole("radio", { name: "Gamma" }));
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(screen.queryByRole("radio")).toBeNull();
    expect(within(screen.getByTestId("s")).getByText("Gamma")).toBeTruthy();
  });

  it("does not select disabled options", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} />);
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getByRole("radio", { name: "Beta" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("radio", { name: "Beta" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("closes through the backdrop, the close button and the Android back button", async () => {
    await renderThemed(<Harness />);
    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent.press(screen.getByTestId("s-backdrop"));
    expect(screen.queryByRole("radio")).toBeNull();

    await fireEvent.press(screen.getByRole("combobox"));
    const closers = screen.getAllByRole("button", { name: "Close" });
    expect(closers).toHaveLength(2);
    await fireEvent.press(closers[1]!);
    expect(screen.queryByRole("radio")).toBeNull();

    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent(screen.getByTestId("s-backdrop"), "requestClose");
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("works without a test id, with a bottom inset and the locale's close label", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de-CH">
        <SelectField options={options} value={null} onValueChange={() => {}} bottomInset={20} />
      </BmsLocaleProvider>,
    );
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getAllByRole("button", { name: "Schliessen" }).length).toBeGreaterThan(0);
    expect(screen.queryByTestId("s-backdrop")).toBeNull();
  });

  it("is inert when disabled and shows the invalid state, a11y props and style", async () => {
    const { rerender } = await renderThemed(
      <SelectField
        testID="s"
        options={options}
        value={null}
        onValueChange={() => {}}
        disabled
        accessibilityLabel="Letter"
        accessibilityHint="Choose"
        style={{ width: 200 }}
      />,
    );
    const trigger = screen.getByRole("combobox", { name: "Letter" });
    expect(trigger).toBeDisabled();
    expect(trigger.props.accessibilityHint).toBe("Choose");
    await fireEvent.press(trigger);
    expect(screen.queryByRole("radio")).toBeNull();
    await rerender(<SelectField testID="s" options={options} value={null} onValueChange={() => {}} invalid />);
    expect(screen.getByTestId("s")).toHaveStyle({ borderColor: "#d8151e" });
  });
});
