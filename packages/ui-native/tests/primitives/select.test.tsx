import { act, fireEvent, screen, userEvent, within } from "@testing-library/react-native";
import { useState } from "react";
import { AccessibilityInfo, Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, textOf } from "../../src/primitives/select";
import type { SelectProps } from "../../src/primitives/select";
import { renderThemed } from "../utils";

jest.setTimeout(30000); // cold Modal renders are slow when several suites run in parallel

function Demo(props: Partial<SelectProps> & { placeholder?: string; size?: "sm" | "default"; inset?: number; valueChildren?: boolean }) {
  const { placeholder = "Pick one", size, inset, valueChildren, ...root } = props;
  return (
    <Select {...root}>
      <SelectTrigger testID="trigger" size={size}>
        {valueChildren ? <SelectValue placeholder={placeholder}>custom</SelectValue> : <SelectValue placeholder={placeholder} testID="value" />}
      </SelectTrigger>
      <SelectContent bottomInset={inset} testID="list">
        <SelectGroup>
          <SelectItem value="a">Alpha</SelectItem>
          <SelectItem value="b" disabled>
            Beta
          </SelectItem>
        </SelectGroup>
        <SelectItem value="c">Gamma {1}</SelectItem>
        <SelectItem value="d" textValue="Delta (d)">
          <Text>Delta</Text>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}

describe("Select (compound)", () => {
  it("shows the placeholder, then the label of the selected item", async () => {
    await renderThemed(<Demo />);
    expect(within(screen.getByTestId("trigger")).getByText("Pick one")).toBeTruthy();
    await renderThemed(<Demo defaultValue="c" />);
    expect(screen.getAllByText("Gamma 1").length).toBeGreaterThan(0);
  });

  it("shows the textValue of an item with element children", async () => {
    await renderThemed(<Demo defaultValue="d" />);
    expect(screen.getByRole("combobox")).toBeTruthy();
    expect(within(screen.getByTestId("trigger")).getByText("Delta (d)")).toBeTruthy();
  });

  it("falls back to the placeholder for an unknown value and prefers SelectValue children", async () => {
    await renderThemed(<Demo defaultValue="zzz" />);
    expect(within(screen.getByTestId("trigger")).getByText("Pick one")).toBeTruthy();
    await renderThemed(<Demo valueChildren />);
    expect(screen.getByText("custom")).toBeTruthy();
  });

  it("opens the list, selects an item, reports it and closes (uncontrolled)", async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    await renderThemed(<Demo defaultValue="a" onValueChange={onValueChange} onOpenChange={onOpenChange} size="sm" inset={8} />);
    expect(screen.queryByRole("radio")).toBeNull();
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getByRole("combobox")).toBeExpanded();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Alpha" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Beta" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("radio", { name: "Gamma 1" }));
    expect(onValueChange).toHaveBeenCalledWith("c");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("radio")).toBeNull();
    expect(within(screen.getByTestId("trigger")).getByText("Gamma 1")).toBeTruthy();
  });

  it("does not select a disabled item", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo onValueChange={onValueChange} />);
    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent.press(screen.getByRole("radio", { name: "Beta" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("closes through the backdrop, the close button and Android back", async () => {
    await renderThemed(<Demo />);
    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent.press(screen.getByTestId("list-backdrop", { includeHiddenElements: true }));
    expect(screen.queryByRole("radio")).toBeNull();
    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent.press(screen.getByTestId("list-close"));
    expect(screen.queryByRole("radio")).toBeNull();
    await fireEvent.press(screen.getByRole("combobox"));
    await fireEvent(screen.getByTestId("list-modal"), "requestClose");
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("is controlled by value and open", async () => {
    function Controlled() {
      const [value, setValue] = useState("a");
      const [open, setOpen] = useState(false);
      return (
        <>
          <Text testID="out">{`${value}:${open}`}</Text>
          <Demo value={value} onValueChange={setValue} open={open} onOpenChange={setOpen} />
        </>
      );
    }
    await renderThemed(<Controlled />);
    await userEvent.press(screen.getByRole("combobox"));
    expect(screen.getByTestId("out")).toHaveTextContent("a:true");
    await userEvent.press(screen.getByRole("radio", { name: "Gamma 1" }));
    expect(screen.getByTestId("out")).toHaveTextContent("c:false");
  });

  it("starts open with defaultOpen", async () => {
    await renderThemed(<Demo defaultOpen />);
    expect(screen.getAllByRole("radio")).toHaveLength(4);
  });

  it("disabled: the trigger does not open", async () => {
    await renderThemed(<Demo disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("takes label, hint and invalid from the root (FormField) and an onPress on the trigger", async () => {
    const onPress = jest.fn();
    await renderThemed(
      <Select invalid accessibilityLabel="Country" accessibilityHint="Pick" >
        <SelectTrigger testID="t2" onPress={onPress}>
          <SelectValue placeholder="x" />
        </SelectTrigger>
      </Select>,
    );
    const trigger = screen.getByRole("combobox", { name: "Country" });
    expect(trigger.props.accessibilityHint).toBe("Pick");
    expect(trigger).toHaveStyle({ borderColor: "#d8151e" });
    await fireEvent.press(trigger);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("translates the close label", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <Demo defaultOpen />
      </BmsLocaleProvider>,
    );
    expect(screen.getByRole("button", { name: "Schliessen" })).toBeTruthy();
  });

  it("throws a helpful error outside Select", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderThemed(<SelectValue />)).rejects.toThrow("inside <Select>");
    spy.mockRestore();
  });
});

describe("textOf", () => {
  it("flattens strings, numbers, arrays and elements", () => {
    expect(textOf(["a", 1, <Text key="k">b</Text>, null, false])).toBe("a1b");
  });
});

it("SelectContent defaults its testID and style", async () => {
  await renderThemed(
    <Select defaultOpen>
      <SelectContent style={{ opacity: 0.9 }}>
        <SelectItem value="a">Alpha</SelectItem>
      </SelectContent>
    </Select>,
  );
  expect(screen.getByTestId("select-content")).toHaveStyle({ opacity: 0.9 });
});

describe("Select review fixes", () => {
  afterEach(() => jest.restoreAllMocks());

  it("a disabled SelectTrigger stays disabled inside an enabled Select", async () => {
    await renderThemed(
      <Select>
        <SelectTrigger disabled testID="t">
          <SelectValue placeholder="x" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">Alpha</SelectItem>
        </SelectContent>
      </Select>,
    );
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("combobox")).toBeDisabled();
  });

  it("keeps the caller's SelectItem onPress and selects too", async () => {
    const onPress = jest.fn();
    const onValueChange = jest.fn();
    await renderThemed(
      <Select defaultOpen onValueChange={onValueChange}>
        <SelectTrigger>
          <SelectValue placeholder="x" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a" onPress={onPress}>
            Alpha
          </SelectItem>
        </SelectContent>
      </Select>,
    );
    await fireEvent.press(screen.getByRole("radio", { name: "Alpha" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("a");
  });

  it("opens the list without animation under reduce motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(
      <Select defaultOpen>
        <SelectTrigger>
          <SelectValue placeholder="x" />
        </SelectTrigger>
        <SelectContent testID="rm">
          <SelectItem value="a">Alpha</SelectItem>
        </SelectContent>
      </Select>,
    );
    await act(async () => {});
    expect(screen.getByTestId("rm-modal").props.animationType).toBe("none");
  });
});
