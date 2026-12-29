import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Fab } from "../../src/patterns/fab/Fab";
import { renderThemed } from "../utils";

describe("Fab", () => {
  it("is a round icon button named by its label", async () => {
    const onPress = jest.fn();
    await renderThemed(<Fab icon={<Text>+</Text>} label="New task" onPress={onPress} testID="fab" />);
    const fab = screen.getByRole("button", { name: "New task" });
    expect(fab).toHaveStyle({ position: "absolute", right: 16, bottom: 16, width: undefined, minWidth: 56, height: 56, paddingHorizontal: 0 });
    expect(screen.queryByText("New task")).toBeNull();
    await fireEvent.press(fab);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows the label when extended and hands colour and size to an icon component", async () => {
    const Icon = ({ color, size, strokeWidth }: { color: string; size: number; strokeWidth?: number }) => <Text>{`${color}/${size}/${strokeWidth}`}</Text>;
    await renderThemed(<Fab icon={Icon} label="New task" extended testID="fab" />);
    expect(screen.getByText("New task")).toBeTruthy();
    expect(screen.getByText("#ffffff/24/2")).toBeTruthy();
    expect(screen.getByTestId("fab")).toHaveStyle({ paddingHorizontal: 20 });
  });

  it("floats above the safe-area inset and the bottom navigation", async () => {
    await renderThemed(<Fab icon={<Text>+</Text>} label="x" bottomInset={34} testID="a" />);
    expect(screen.getByTestId("a")).toHaveStyle({ bottom: 50 });
    await renderThemed(<Fab icon={<Text>+</Text>} label="x" bottomInset={34} aboveBottomNavigation style={{ right: 4 }} testID="b" />);
    expect(screen.getByTestId("b")).toHaveStyle({ bottom: 122, right: 4 });
  });

  it("dims and ignores presses when disabled", async () => {
    const onPress = jest.fn();
    await renderThemed(<Fab icon={<Text>+</Text>} label="x" disabled onPress={onPress} testID="fab" />);
    expect(screen.getByTestId("fab")).toBeDisabled();
    expect(screen.getByTestId("fab")).toHaveStyle({ opacity: 0.5 });
    await fireEvent.press(screen.getByTestId("fab"));
    expect(onPress).not.toHaveBeenCalled();
  });
});
