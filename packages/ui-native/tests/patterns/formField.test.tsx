import { screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { FormField } from "../../src/patterns/FormField";
import { Input } from "../../src/primitives/input";
import { renderThemed } from "../utils";

describe("FormField", () => {
  it("labels the control and shows the description as hint", async () => {
    await renderThemed(
      <FormField label="Name" description="As on the ID" testID="f">
        <Input placeholder="x" />
      </FormField>,
    );
    expect(screen.getByText("Name")).toBeTruthy();
    expect(screen.getByTestId("f-description")).toHaveTextContent("As on the ID");
    const input = screen.getByPlaceholderText("x");
    expect(input.props.accessibilityLabel).toBe("Name");
    expect(input.props.accessibilityHint).toBe("As on the ID");
    expect(input.props["aria-invalid"]).toBeUndefined();
  });

  it("shows the error instead of the description and marks the control invalid", async () => {
    await renderThemed(
      <FormField label="Name" description="hidden" error="Required" testID="f" required>
        <Input placeholder="x" />
      </FormField>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Required");
    expect(screen.getByTestId("f-error")).toBeTruthy();
    expect(screen.queryByText("hidden")).toBeNull();
    expect(screen.getByText("*", { exact: false })).toBeTruthy();
    const input = screen.getByPlaceholderText("x");
    expect(input.props["aria-invalid"]).toBe(true);
    expect(input.props.accessibilityHint).toBe("Required");
  });

  it("keeps a child's own accessibility props and works without message or test id", async () => {
    await renderThemed(
      <FormField label="Name" error="Bad">
        <Input placeholder="x" accessibilityLabel="Custom" accessibilityHint="Own hint" />
      </FormField>,
    );
    const input = screen.getByPlaceholderText("x");
    expect(input.props.accessibilityLabel).toBe("Custom");
    expect(input.props.accessibilityHint).toBe("Own hint");
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("renders no message line when there is neither error nor description", async () => {
    await renderThemed(
      <FormField label="Name">
        <Input placeholder="x" />
      </FormField>,
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByPlaceholderText("x").props.accessibilityHint).toBeUndefined();
  });

  it("description without test id", async () => {
    await renderThemed(
      <FormField label="Name" description="d">
        <Input placeholder="x" />
      </FormField>,
    );
    expect(screen.getByText("d")).toBeTruthy();
  });

  it("passes a non-element child through", async () => {
    const several = [<RNText key="a">one</RNText>, <RNText key="b">two</RNText>] as unknown as React.ReactElement;
    await renderThemed(<FormField label="Name">{several}</FormField>);
    expect(screen.getByText("one")).toBeTruthy();
    expect(screen.getByText("two")).toBeTruthy();
  });

  it("accepts any element, e.g. a Text", async () => {
    await renderThemed(
      <FormField label="Name">
        <RNText>child</RNText>
      </FormField>,
    );
    expect(screen.getByText("child")).toBeTruthy();
  });
});
