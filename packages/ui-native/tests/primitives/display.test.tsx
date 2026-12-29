import { fireEvent, screen } from "@testing-library/react-native";
import { Fragment, useState } from "react";
import { Text as RNText } from "react-native";
import { Badge } from "../../src/primitives/badge";
import type { BadgeVariant } from "../../src/primitives/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "../../src/primitives/card";
import { Checkbox } from "../../src/primitives/checkbox";
import { Label } from "../../src/primitives/label";
import { RadioGroup, RadioGroupItem } from "../../src/primitives/radio-group";
import { Separator } from "../../src/primitives/separator";
import { Switch } from "../../src/primitives/switch";
import { Textarea } from "../../src/primitives/textarea";
import { TextNode } from "../../src/primitives/textNode";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { renderThemed } from "../utils";

describe("TextNode", () => {
  it("wraps strings and numbers, passes nodes through, renders nothing for null", async () => {
    await renderThemed(
      <>
        <TextNode>text</TextNode>
        <TextNode>{7}</TextNode>
        <TextNode>
          <RNText>node</RNText>
        </TextNode>
        <TextNode>{null}</TextNode>
      </>,
    );
    expect(screen.getByText("text")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.getByText("node")).toBeTruthy();
  });

  it("merges text runs across fragments and keeps the identity of keyed fragments when they are reordered", async () => {
    function Icon({ name }: { name: string }) {
      const [first] = useState(name);
      return <RNText testID={`icon-${name}`}>{`${first}:${name}`}</RNText>;
    }
    const tree = (order: string[]) => (
      <TextNode>
        {order.map((key) => (
          <Fragment key={key}>
            lead {key}
            <Icon name={key} />
          </Fragment>
        ))}
      </TextNode>
    );
    const view = await renderThemed(tree(["a", "b"]));
    expect(screen.getByText("lead a")).toBeTruthy();
    await view.rerender(<BmsThemeProvider scheme="light">{tree(["b", "a"])}</BmsThemeProvider>);
    expect(screen.getByTestId("icon-a")).toHaveTextContent("a:a");
    expect(screen.getByTestId("icon-b")).toHaveTextContent("b:b");
  });
});

describe("Textarea and Label", () => {
  it("is multiline, honours rows and forwards changes", async () => {
    const onChangeText = jest.fn();
    await renderThemed(<Textarea placeholder="Notes" rows={6} onChangeText={onChangeText} />);
    const input = screen.getByPlaceholderText("Notes");
    expect(input.props.multiline).toBe(true);
    expect(input).toHaveStyle({ minHeight: 148 });
    await fireEvent.changeText(input, "hi");
    expect(onChangeText).toHaveBeenCalledWith("hi");
  });

  it("defaults to 4 rows", async () => {
    await renderThemed(<Textarea placeholder="Notes" />);
    expect(screen.getByPlaceholderText("Notes")).toHaveStyle({ minHeight: 104 });
  });

  it("renders a label", async () => {
    await renderThemed(<Label>Name</Label>);
    expect(screen.getByText("Name")).toHaveStyle({ fontWeight: "500" });
  });
});

describe("Card", () => {
  it("composes header, title, description, content and footer", async () => {
    await renderThemed(
      <Card testID="card">
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Desc</CardDescription>
        </CardHeader>
        <CardContent>
          <RNText>Body</RNText>
        </CardContent>
        <CardFooter>
          <RNText>Foot</RNText>
        </CardFooter>
      </Card>,
      "dark",
    );
    expect(screen.getByTestId("card")).toBeTruthy();
    expect(screen.getByRole("header")).toHaveTextContent("Title");
    for (const text of ["Desc", "Body", "Foot"]) expect(screen.getByText(text)).toBeTruthy();
  });
});

describe("Badge", () => {
  it.each<BadgeVariant>(["default", "secondary", "destructive", "outline", "warning"])("renders %s", async (variant) => {
    await renderThemed(<Badge variant={variant}>New</Badge>);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("defaults to the default variant and takes a custom style", async () => {
    await renderThemed(<Badge testID="b" style={{ margin: 3 }}>x</Badge>);
    expect(screen.getByTestId("b")).toHaveStyle({ backgroundColor: "#2e4a62", margin: 3 });
  });
});

describe("Separator", () => {
  it("is hidden from assistive technology by default", async () => {
    await renderThemed(<Separator testID="s" />);
    expect(screen.getByTestId("s", { includeHiddenElements: true })).toHaveStyle({ height: 1 });
    expect(screen.queryByTestId("s")).toBeNull();
  });

  it("can be vertical and exposed", async () => {
    await renderThemed(<Separator testID="s" orientation="vertical" decorative={false} />);
    expect(screen.getByTestId("s")).toHaveStyle({ width: 1 });
  });
});

describe("Switch", () => {
  it("reports changes and reflects checked", async () => {
    const onCheckedChange = jest.fn();
    await renderThemed(<Switch checked={false} onCheckedChange={onCheckedChange} accessibilityLabel="Notify" />);
    const toggle = screen.getByRole("switch", { name: "Notify" });
    await fireEvent(toggle, "valueChange", true);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(toggle.props.value).toBe(false);
  });

  it("supports the small size", async () => {
    await renderThemed(<Switch checked size="sm" testID="sw" />);
    expect(screen.getByTestId("sw")).toHaveStyle({ transform: [{ scale: 0.8 }] });
  });
});

describe("Checkbox", () => {
  it("toggles through onCheckedChange and shows the label", async () => {
    const onCheckedChange = jest.fn();
    await renderThemed(<Checkbox checked={false} onCheckedChange={onCheckedChange} label="Accept" />);
    await fireEvent.press(screen.getByRole("checkbox", { name: "Accept" }));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("unchecks a checked box and shows the tick", async () => {
    const onCheckedChange = jest.fn();
    await renderThemed(<Checkbox checked onCheckedChange={onCheckedChange} />);
    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(screen.getByText("✓", { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onCheckedChange).toHaveBeenCalledWith(false);
  });

  it("is mixed when indeterminate and a press checks it", async () => {
    const onCheckedChange = jest.fn();
    await renderThemed(<Checkbox checked={false} indeterminate onCheckedChange={onCheckedChange} />);
    expect(screen.getByRole("checkbox")).toBePartiallyChecked();
    expect(screen.getByText("–", { includeHiddenElements: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("ignores presses when disabled and works without a handler", async () => {
    const onCheckedChange = jest.fn();
    const { rerender } = await renderThemed(<Checkbox checked={false} disabled invalid onCheckedChange={onCheckedChange} />);
    await fireEvent.press(screen.getByRole("checkbox"));
    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox")).toBeDisabled();
    await rerender(<Checkbox checked={false} accessibilityState={{ selected: true }} />);
    await fireEvent.press(screen.getByRole("checkbox"));
  });
});

describe("RadioGroup", () => {
  it("selects an item and marks the checked one", async () => {
    const onValueChange = jest.fn();
    await renderThemed(
      <RadioGroup testID="group" value="a" onValueChange={onValueChange}>
        <RadioGroupItem value="a" label="A" />
        <RadioGroupItem value="b" label="B" disabled />
        <RadioGroupItem value="c" label={<RNText>C</RNText>} />
      </RadioGroup>,
    );
    expect(screen.getByTestId("group").props.accessibilityRole).toBe("radiogroup");
    expect(screen.getByRole("radio", { name: "A" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "C" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("radio", { name: "C" }));
    expect(onValueChange).toHaveBeenCalledWith("c");
    await fireEvent.press(screen.getByRole("radio", { name: "B" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("disables every item with the group and works without a handler", async () => {
    await renderThemed(
      <RadioGroup disabled style={{ margin: 1 }}>
        <RadioGroupItem value="a" accessibilityState={{ selected: true }} />
      </RadioGroup>,
    );
    expect(screen.getByRole("radio")).toBeDisabled();
  });

  it("works for an item outside a group", async () => {
    await renderThemed(<RadioGroupItem value="a" />);
    await fireEvent.press(screen.getByRole("radio"));
    expect(screen.getByRole("radio")).not.toBeChecked();
  });
});
