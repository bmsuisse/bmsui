import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { RadioList } from "../../src/patterns/radio-list/RadioList";
import { renderThemed } from "../utils";

const options = [
  { value: "standard", label: "Standard", description: "3–5 days" },
  { value: "express", label: "Express", description: <Text>next day</Text> },
  { value: "pickup", label: <Text>Pickup</Text>, disabled: true },
  { value: "empty", label: "Empty", description: "" },
];

describe("RadioList", () => {
  it("is a radio group with a radio per option, the selected one checked", async () => {
    await renderThemed(<RadioList options={options} value="express" onValueChange={() => {}} accessibilityLabel="Delivery" name="d" required />);
    expect(screen.getByTestId("radio-list").props).toMatchObject({ accessibilityRole: "radiogroup", accessibilityLabel: "Delivery" });
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByTestId("radio-list-option-express")).toBeChecked();
    expect(screen.getByTestId("radio-list-option-standard")).not.toBeChecked();
    expect(screen.getByText("3–5 days")).toBeTruthy();
    expect(screen.getByText("next day")).toBeTruthy();
    expect(screen.getByText("Pickup")).toBeTruthy();
  });

  it("selects nothing for the empty value and reports the pressed one", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<RadioList options={options} value="" onValueChange={onValueChange} testID="rl" />);
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    await fireEvent.press(screen.getByTestId("rl-option-standard"));
    expect(onValueChange).toHaveBeenCalledWith("standard");
  });

  it("disables single options and the whole list", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<RadioList options={options} value="" onValueChange={onValueChange} />);
    expect(screen.getByTestId("radio-list-option-pickup")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("radio-list-option-pickup"));
    expect(onValueChange).not.toHaveBeenCalled();
    await renderThemed(<RadioList options={options} value="" onValueChange={onValueChange} disabled />);
    expect(screen.getByTestId("radio-list-option-standard")).toBeDisabled();
  });

  it("lays options out in a wrapping row when horizontal", async () => {
    await renderThemed(<RadioList options={options} value="" onValueChange={() => {}} orientation="horizontal" />);
    expect(screen.getByTestId("radio-list")).toHaveStyle({ flexDirection: "row", flexWrap: "wrap", gap: 16 });
    await renderThemed(<RadioList options={options} value="" onValueChange={() => {}} />);
    expect(screen.getByTestId("radio-list")).toHaveStyle({ flexDirection: "column", gap: 12 });
  });

  describe("card variant", () => {
    it("highlights the selected card", async () => {
      await renderThemed(<RadioList options={options} value="standard" onValueChange={() => {}} variant="card" />);
      expect(screen.getByTestId("radio-list")).toHaveStyle({ gap: 8 });
      expect(screen.getAllByRole("radio")).toHaveLength(4);
      const selected = screen.getByTestId("radio-list-option-standard").parent!;
      expect(selected).toHaveStyle({ borderColor: "#2e4a62", backgroundColor: "#3d60800d" });
      expect(screen.getByTestId("radio-list-option-express").parent!).toHaveStyle({ borderColor: "#dcdfe4", backgroundColor: "#fcfcfc" });
    });

    it("selects by pressing the box around the row, not when disabled", async () => {
      const onValueChange = jest.fn();
      await renderThemed(<RadioList options={options} value="" onValueChange={onValueChange} variant="card" orientation="horizontal" />);
      await fireEvent.press(screen.getByTestId("radio-list-option-express").parent!);
      expect(onValueChange).toHaveBeenCalledWith("express");
      onValueChange.mockClear();
      await fireEvent.press(screen.getByTestId("radio-list-option-pickup").parent!);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(screen.getByTestId("radio-list-option-express").parent!).toHaveStyle({ flexGrow: 1, minWidth: 160 });
    });

    it("disables all boxes with the list", async () => {
      const onValueChange = jest.fn();
      await renderThemed(<RadioList options={options} value="" onValueChange={onValueChange} variant="card" disabled />);
      await fireEvent.press(screen.getByTestId("radio-list-option-standard").parent!);
      expect(onValueChange).not.toHaveBeenCalled();
    });
  });
});
