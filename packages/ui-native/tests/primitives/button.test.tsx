import { fireEvent, screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { Button } from "../../src/primitives/button";
import type { ButtonSize, ButtonVariant } from "../../src/primitives/button";
import { renderThemed } from "../utils";

describe("Button", () => {
  it("renders a string child as label and fires onPress once", async () => {
    const onPress = jest.fn();
    await renderThemed(<Button onPress={onPress}>Save</Button>);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each<ButtonVariant>(["default", "secondary", "outline", "ghost", "destructive", "link"])(
    "renders the %s variant in both schemes",
    async (variant) => {
      for (const scheme of ["light", "dark"] as const) {
        const { unmount } = await renderThemed(<Button variant={variant}>x</Button>, scheme);
        expect(screen.getByRole("button")).toBeTruthy();
        await unmount();
      }
    },
  );

  it.each<ButtonSize>(["default", "xs", "sm", "lg", "icon"])("renders the %s size", async (size) => {
    await renderThemed(<Button size={size}>x</Button>);
    expect(screen.getByRole("button")).toBeTruthy();
  });

  it("does not fire when disabled and reports the state", async () => {
    const onPress = jest.fn();
    await renderThemed(<Button disabled onPress={onPress}>Save</Button>);
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("ignores presses while loading and exposes busy", async () => {
    const onPress = jest.fn();
    await renderThemed(<Button loading onPress={onPress}>Save</Button>);
    await fireEvent.press(screen.getByRole("button"));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeBusy();
  });

  it("renders non-string children as is and merges accessibilityState", async () => {
    await renderThemed(
      <Button accessibilityState={{ selected: true }}>
        <RNText>icon</RNText>
      </Button>,
    );
    expect(screen.getByText("icon")).toBeTruthy();
    expect(screen.getByRole("button")).toBeSelected();
  });

  it("wraps mixed and numeric children in themed Text, keeping elements", async () => {
    const count = 3;
    await renderThemed(
      <>
        <Button testID="mixed">Save {count}</Button>
        <Button testID="num">{42}</Button>
        <Button testID="icon">
          <RNText>icon</RNText>
          Add
          <>
            {" "}
            now
          </>
          {null}
        </Button>
      </>,
    );
    expect(screen.getByTestId("mixed")).toHaveTextContent("Save 3");
    expect(screen.getByText("Save 3")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("icon")).toBeTruthy();
    expect(screen.getByText("Add now")).toBeTruthy();
  });

  it("wraps numbers, mixed labels and bigint in Text", async () => {
    await renderThemed(
      <>
        <Button testID="a">{42}</Button>
        <Button testID="b">Save {3}</Button>
        <Button testID="c">Save {3n}</Button>
      </>,
    );
    expect(screen.getByTestId("a")).toHaveTextContent("42");
    expect(screen.getByTestId("b")).toHaveTextContent("Save 3");
    expect(screen.getByTestId("c")).toHaveTextContent("Save 3");
  });
});
