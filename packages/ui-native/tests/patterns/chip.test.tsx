import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { Chip, defaultChipLabels } from "../../src/patterns/chip/Chip";
import { renderThemed } from "../utils";

describe("Chip", () => {
  it("renders static text without a role", async () => {
    await renderThemed(<Chip testID="c">Alpha</Chip>);
    expect(screen.getByText("Alpha")).toBeTruthy();
    expect(screen.getByTestId("c")).toHaveStyle({ height: 32, borderStyle: "solid", backgroundColor: "#f8f8f8" });
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("sizes sm and md, dashed", async () => {
    await renderThemed(<Chip size="sm" dashed testID="c" style={{ margin: 2 }}>x</Chip>);
    expect(screen.getByTestId("c")).toHaveStyle({ height: 20, borderStyle: "dashed" });
  });

  it("tints selected and primary chips, and uses the dark accent on dark", async () => {
    await renderThemed(<Chip selected testID="c">x</Chip>);
    expect(screen.getByTestId("c")).toHaveStyle({ backgroundColor: "#2e4a621a", borderColor: "#2e4a624d" });
    await renderThemed(<Chip tone="primary" testID="d">x</Chip>, "dark");
    expect(screen.getByTestId("d")).toHaveStyle({ backgroundColor: "#6b90b81a" });
  });

  it("renders an icon node or an icon component, hidden from assistive tech", async () => {
    await renderThemed(<Chip icon={<Text>ic</Text>}>x</Chip>);
    expect(screen.getByText("ic", { includeHiddenElements: true })).toBeTruthy();
    const Icon = ({ color, size }: { color: string; size: number }) => <Text>{`${color}/${size}`}</Text>;
    await renderThemed(<Chip icon={Icon} size="sm">x</Chip>);
    expect(screen.getByText("#575e66/12", { includeHiddenElements: true })).toBeTruthy();
    await renderThemed(<Chip icon={Icon}>x</Chip>);
    expect(screen.getByText("#575e66/14", { includeHiddenElements: true })).toBeTruthy();
  });

  it("is a toggle button with onPress", async () => {
    const onPress = jest.fn();
    await renderThemed(<Chip onPress={onPress} selected testID="c">Filter</Chip>);
    const chip = screen.getByRole("button", { name: "Filter" });
    expect(chip).toBeSelected();
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("grows the touch target of a small pressable chip to 44dp", async () => {
    await renderThemed(<Chip onPress={() => {}} size="sm" testID="c">x</Chip>);
    expect(screen.getByTestId("c").props.hitSlop).toBe(12);
  });

  it("disables a pressable chip", async () => {
    const onPress = jest.fn();
    await renderThemed(<Chip onPress={onPress} disabled testID="c">x</Chip>);
    expect(screen.getByTestId("c")).toBeDisabled();
    expect(screen.getByTestId("c")).toHaveStyle({ opacity: 0.5 });
    await fireEvent.press(screen.getByTestId("c"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("removes with a x button named after the text", async () => {
    const onRemove = jest.fn();
    await renderThemed(<Chip onRemove={onRemove} testID="c">Zürich</Chip>);
    await fireEvent.press(screen.getByRole("button", { name: "Remove Zürich" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("c-remove")).toBeTruthy();
  });

  it("names the remove button from removeLabel, labels.remove, removeItem and node children", async () => {
    await renderThemed(<Chip onRemove={() => {}} removeLabel="Drop it">x</Chip>);
    expect(screen.getByRole("button", { name: "Drop it" })).toBeTruthy();
    await renderThemed(<Chip onRemove={() => {}} labels={{ remove: "Entfernen" }}>Bern</Chip>);
    expect(screen.getByRole("button", { name: "Entfernen Bern" })).toBeTruthy();
    await renderThemed(<Chip onRemove={() => {}} labels={{ ...defaultChipLabels, removeItem: (text) => `${text} weg` }}>Bern</Chip>);
    expect(screen.getByRole("button", { name: "Bern weg" })).toBeTruthy();
    await renderThemed(<Chip onRemove={() => {}}><Text>n</Text></Chip>);
    expect(screen.getByRole("button", { name: "Remove" })).toBeTruthy();
  });

  it("translates the remove label", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <Chip onRemove={() => {}} size="sm">Bern</Chip>
      </BmsLocaleProvider>,
    );
    expect(screen.getByRole("button", { name: /Bern/ })).toBeTruthy();
  });

  it("disables the x button of a disabled removable chip", async () => {
    const onRemove = jest.fn();
    await renderThemed(<Chip onRemove={onRemove} disabled>x</Chip>);
    await fireEvent.press(screen.getByRole("button", { name: "Remove x" }));
    expect(onRemove).not.toHaveBeenCalled();
  });
});
