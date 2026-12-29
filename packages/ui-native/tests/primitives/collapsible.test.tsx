import { fireEvent, screen } from "@testing-library/react-native";
import { Text, Text as RNText } from "react-native";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, useCollapsible } from "../../src/primitives/collapsible";
import type { CollapsibleProps } from "../../src/primitives/collapsible";
import { renderThemed } from "../utils";

function Demo(props: CollapsibleProps & { force?: boolean; onTriggerPress?: () => void }) {
  const { force, onTriggerPress, ...root } = props;
  return (
    <Collapsible {...root}>
      <CollapsibleTrigger onPress={onTriggerPress}>More</CollapsibleTrigger>
      <CollapsibleContent forceMount={force} testID="content" style={{ opacity: 0.9 }}>
        <Text>hidden stuff</Text>
      </CollapsibleContent>
    </Collapsible>
  );
}

describe("Collapsible", () => {
  it("starts closed: content unmounted, trigger collapsed", async () => {
    await renderThemed(<Demo />);
    expect(screen.getByRole("button", { name: "More" })).not.toBeExpanded();
    expect(screen.queryByText("hidden stuff")).toBeNull();
  });

  it("opens and closes on press (uncontrolled) and reports it", async () => {
    const onOpenChange = jest.fn();
    const onTriggerPress = jest.fn();
    await renderThemed(<Demo onOpenChange={onOpenChange} onTriggerPress={onTriggerPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "More" }));
    expect(screen.getByText("hidden stuff")).toBeTruthy();
    expect(screen.getByRole("button", { name: "More" })).toBeExpanded();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(onTriggerPress).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "More" }));
    expect(screen.queryByText("hidden stuff")).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("supports defaultOpen and a controlled open", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<Demo defaultOpen />);
    expect(screen.getByText("hidden stuff")).toBeTruthy();
    await renderThemed(<Demo open={false} onOpenChange={onOpenChange} />);
    await fireEvent.press(screen.getByRole("button", { name: "More" }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("forceMount keeps the content mounted but hidden while closed", async () => {
    await renderThemed(<Demo force />);
    expect(screen.getByTestId("content", { includeHiddenElements: true })).toHaveStyle({ display: "none" });
    await fireEvent.press(screen.getByRole("button", { name: "More" }));
    expect(screen.getByTestId("content")).toHaveStyle({ opacity: 0.9 });
  });

  it("disabled ignores presses", async () => {
    await renderThemed(<Demo disabled />);
    expect(screen.getByRole("button", { name: "More" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "More" }));
    expect(screen.queryByText("hidden stuff")).toBeNull();
  });

  it("throws outside Collapsible", async () => {
    function Probe() {
      useCollapsible();
      return null;
    }
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderThemed(<Probe />)).rejects.toThrow("inside <Collapsible>");
    spy.mockRestore();
  });
});

describe("own disabled on the trigger", () => {
  it("keeps an individually disabled trigger disabled inside an enabled Collapsible", async () => {
    await renderThemed(
      <Collapsible>
        <CollapsibleTrigger disabled>Toggle</CollapsibleTrigger>
        <CollapsibleContent>
          <RNText>body</RNText>
        </CollapsibleContent>
      </Collapsible>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.queryByText("body")).toBeNull();
  });
});
