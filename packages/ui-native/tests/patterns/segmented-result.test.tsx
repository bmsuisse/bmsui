import { fireEvent, screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { ResultCard, ResultList } from "../../src/patterns/result-card/ResultCard";
import { SegmentedControl } from "../../src/patterns/segmented-control/SegmentedControl";
import { renderThemed } from "../utils";

jest.setTimeout(30000); // the first render of a file pays for RN's lazy module loading

const options = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week", icon: <RNText>W</RNText> },
  { value: "month", label: "Month", disabled: true },
];

describe("SegmentedControl", () => {
  it("marks the selected option and reports a new choice", async () => {
    const onValueChange = jest.fn();
    await renderThemed(
      <SegmentedControl options={options} value="day" onValueChange={onValueChange} accessibilityLabel="Range" testID="seg" />,
    );
    expect(screen.getByTestId("seg").props.accessibilityRole).toBe("radiogroup");
    expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
    expect(screen.getByText("W")).toBeTruthy();
    await fireEvent.press(screen.getByRole("radio", { name: "Week" }));
    expect(onValueChange).toHaveBeenCalledWith("week");
  });

  it("does not fire for a disabled option", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<SegmentedControl options={options} value="day" onValueChange={onValueChange} />);
    await fireEvent.press(screen.getByRole("radio", { name: "Month" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("supports full width, small size and a fully disabled control", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<SegmentedControl options={options} value="week" onValueChange={onValueChange} fullWidth size="sm" disabled />);
    await fireEvent.press(screen.getByRole("radio", { name: "Day" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: "Week" })).toBeChecked();
  });
});

describe("ResultCard", () => {
  it("renders every slot", async () => {
    await renderThemed(
      <ResultCard
        title="Pump"
        meta="SKU 1"
        description="Fast pump"
        leading={<RNText>L</RNText>}
        trailing={<RNText>T</RNText>}
        footer={<RNText>F</RNText>}
      />,
    );
    for (const text of ["Pump", "SKU 1", "Fast pump", "L", "T", "F"]) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("omits empty optional slots", async () => {
    await renderThemed(<ResultCard title={<RNText>Node</RNText>} meta="" description={null} footer={false} trailing={undefined} />);
    expect(screen.getByText("Node")).toBeTruthy();
  });

  it("is a button when onSelect is set and fires once", async () => {
    const onSelect = jest.fn();
    await renderThemed(<ResultCard title="Pump" selected onSelect={onSelect} testID="card" />);
    await fireEvent.press(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button")).toBeSelected();
  });

  it("ignores presses when disabled", async () => {
    const onSelect = jest.fn();
    await renderThemed(<ResultCard title="Pump" disabled onSelect={onSelect} />, "dark");
    await fireEvent.press(screen.getByText("Pump"));
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe("ResultList", () => {
  const data = [{ id: "1" }, { id: "2" }];

  it("renders rows with the default separator and exposes busy", async () => {
    await renderThemed(
      <ResultList
        accessibilityLabel="Results"
        busy
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ResultCard title={`Row ${item.id}`} />}
      />,
    );
    expect(screen.getByText("Row 1")).toBeTruthy();
    expect(screen.getByLabelText("Results")).toBeBusy();
  });

  it("takes a custom separator and defaults busy to false", async () => {
    await renderThemed(
      <ResultList
        accessibilityLabel="Results"
        accessibilityState={{ selected: true }}
        data={data}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <RNText>sep</RNText>}
        renderItem={({ item }) => <ResultCard title={`Row ${item.id}`} />}
      />,
    );
    expect(screen.getByText("sep")).toBeTruthy();
    expect(screen.getByLabelText("Results")).not.toBeBusy();
  });
});
