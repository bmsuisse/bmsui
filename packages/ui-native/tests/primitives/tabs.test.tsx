import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../src/primitives/tabs";
import type { TabsCountTone, TabsProps, TabsVariant } from "../../src/primitives/tabs";
import { renderThemed } from "../utils";

function Demo(props: Partial<TabsProps> & { tone?: TabsCountTone }) {
  return (
    <Tabs defaultValue="one" {...props}>
      <TabsList testID="list">
        <TabsTrigger value="one" count={3} countTone={props.tone}>
          One
        </TabsTrigger>
        <TabsTrigger value="two" count={0}>
          Two
        </TabsTrigger>
        <TabsTrigger value="three" disabled>
          Three
        </TabsTrigger>
      </TabsList>
      <TabsContent value="one">
        <Text>first</Text>
      </TabsContent>
      <TabsContent value="two">
        <Text>second</Text>
      </TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("shows the default tab and mounts only its panel", async () => {
    await renderThemed(<Demo />);
    expect(screen.getByTestId("list").props.accessibilityRole).toBe("tablist");
    expect(screen.getByRole("tab", { name: /One/ })).toBeSelected();
    expect(screen.getByRole("tab", { name: /Two/ })).not.toBeSelected();
    expect(screen.getByText("first")).toBeTruthy();
    expect(screen.queryByText("second")).toBeNull();
  });

  it("switches on press (uncontrolled) and reports it, also through a trigger onPress", async () => {
    const onValueChange = jest.fn();
    const onPress = jest.fn();
    await renderThemed(
      <Tabs defaultValue="one" onValueChange={onValueChange}>
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two" onPress={onPress}>
            Two
          </TabsTrigger>
        </TabsList>
        <TabsContent value="two">
          <Text>second</Text>
        </TabsContent>
      </Tabs>,
    );
    await fireEvent.press(screen.getByRole("tab", { name: "Two" }));
    expect(onValueChange).toHaveBeenCalledWith("two");
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText("second")).toBeTruthy();
  });

  it("does not switch to a disabled tab", async () => {
    await renderThemed(<Demo />);
    await fireEvent.press(screen.getByRole("tab", { name: "Three" }));
    expect(screen.getByRole("tab", { name: "Three" })).toBeDisabled();
    expect(screen.getByText("first")).toBeTruthy();
  });

  it("is controlled by value", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Demo value="two" onValueChange={onValueChange} />);
    expect(screen.getByText("second")).toBeTruthy();
    await fireEvent.press(screen.getByRole("tab", { name: /One/ }));
    expect(onValueChange).toHaveBeenCalledWith("one");
    expect(screen.getByText("second")).toBeTruthy();
  });

  it.each<TabsVariant>(["pill", "underline", "chips"])("renders the %s variant in both states", async (variant) => {
    await renderThemed(<Demo variant={variant} />);
    expect(screen.getAllByRole("tab")).toHaveLength(3);
  });

  it.each<TabsCountTone | undefined>(["danger", "warning", undefined])("renders the count pill with tone %s", async (tone) => {
    await renderThemed(<Demo tone={tone} />);
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("0")).toBeTruthy();
  });

  it("starts with no tab selected when there is no default", async () => {
    await renderThemed(
      <Tabs>
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
        </TabsList>
        <TabsContent value="one">
          <Text>first</Text>
        </TabsContent>
      </Tabs>,
    );
    expect(screen.queryByText("first")).toBeNull();
  });

  it("throws outside Tabs", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderThemed(<TabsList />)).rejects.toThrow("inside <Tabs>");
    spy.mockRestore();
  });
});
