import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ButtonGroup } from "../../src/patterns/button-group/ButtonGroup";
import { renderThemed } from "../utils";

const options = [
  { value: "ignore", label: "Ignore" },
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
];

describe("ButtonGroup", () => {
  it("is a named group with a button per option and the selected one filled", async () => {
    await renderThemed(<ButtonGroup options={options} value="create" onValueChange={() => {}} accessibilityLabel="Action" testID="bg" />);
    expect(screen.getByTestId("bg").props).toMatchObject({ accessibilityRole: "toolbar", accessibilityLabel: "Action" });
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Create" })).toBeSelected();
    expect(screen.getByRole("button", { name: "Ignore" })).not.toBeSelected();
    expect(screen.getByTestId("bg-option-create")).toHaveStyle({ backgroundColor: "#2e4a62", zIndex: 1 });
    expect(screen.getByTestId("bg-option-ignore")).toHaveStyle({ backgroundColor: "#fcfcfc", zIndex: 0 });
  });

  it("calls onValueChange with the pressed value", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<ButtonGroup options={options} value="create" onValueChange={onValueChange} />);
    await fireEvent.press(screen.getByRole("button", { name: "Update" }));
    expect(onValueChange).toHaveBeenCalledWith("update");
  });

  it("rounds the outer corners only and overlaps the borders", async () => {
    await renderThemed(<ButtonGroup options={options} value="create" onValueChange={() => {}} testID="bg" />);
    expect(screen.getByTestId("bg-option-ignore")).toHaveStyle({ borderTopLeftRadius: 8, borderTopRightRadius: 0, marginLeft: 0 });
    expect(screen.getByTestId("bg-option-create")).toHaveStyle({ borderTopLeftRadius: 0, borderTopRightRadius: 0, marginLeft: -1 });
    expect(screen.getByTestId("bg-option-update")).toHaveStyle({ borderTopLeftRadius: 0, borderTopRightRadius: 8, marginLeft: -1 });
  });

  it("disables every segment and forwards the size", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<ButtonGroup options={options} value="" onValueChange={onValueChange} disabled size="sm" testID="bg" />);
    expect(screen.getByTestId("bg-option-ignore")).toBeDisabled();
    expect(screen.getByTestId("bg-option-ignore")).toHaveStyle({ height: 32 });
    await fireEvent.press(screen.getByTestId("bg-option-ignore"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("renders icons as nodes or components, coloured by state", async () => {
    const Icon = ({ color, size }: { color: string; size: number }) => <Text>{`i:${color}/${size}`}</Text>;
    await renderThemed(
      <ButtonGroup
        options={[
          { value: "a", label: "A", icon: Icon },
          { value: "b", label: "B", icon: <Text>node</Text> },
          { value: "c", label: "C" },
        ]}
        value="a"
        onValueChange={() => {}}
      />,
    );
    expect(screen.getByText("i:#ffffff/16")).toBeTruthy();
    expect(screen.getByText("node")).toBeTruthy();
    await renderThemed(<ButtonGroup options={[{ value: "a", label: "A", icon: Icon }]} value="x" onValueChange={() => {}} />);
    expect(screen.getByText("i:#141618/16")).toBeTruthy();
  });
});
