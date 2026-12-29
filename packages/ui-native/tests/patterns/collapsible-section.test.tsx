import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { CollapsibleSection } from "../../src/patterns/collapsible-section/CollapsibleSection";
import { renderThemed } from "../utils";

describe("CollapsibleSection", () => {
  it("is open by default with title, count (0 included) and description", async () => {
    await renderThemed(
      <CollapsibleSection title="Attachments" count={0} description="Files of this task">
        <Text>body</Text>
      </CollapsibleSection>,
    );
    expect(screen.getByText("Attachments")).toBeTruthy();
    expect(screen.getByTestId("collapsible-section-count")).toHaveTextContent("0");
    expect(screen.getByText("Files of this task")).toBeTruthy();
    expect(screen.getByText("body")).toBeTruthy();
  });

  it("folds on press, keeps the content mounted (hidden) and reports it", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <CollapsibleSection title="History" testID="hist" onOpenChange={onOpenChange}>
        <Text testID="inner">body</Text>
      </CollapsibleSection>,
    );
    await fireEvent.press(screen.getByTestId("hist-trigger"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByTestId("inner")).toBeNull();
    expect(screen.getByTestId("inner", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("hist-trigger")).not.toBeExpanded();
  });

  it("starts closed with defaultOpen=false, renders actions outside the toggle and the card variant", async () => {
    const onAction = jest.fn();
    await renderThemed(
      <CollapsibleSection title="More" defaultOpen={false} variant="card" actions={<Text onPress={onAction}>act</Text>}>
        <Text>body</Text>
      </CollapsibleSection>,
    );
    expect(screen.queryByText("body")).toBeNull();
    await fireEvent.press(screen.getByText("act"));
    expect(onAction).toHaveBeenCalled();
    expect(screen.queryByText("body")).toBeNull();
    expect(screen.queryByTestId("collapsible-section-count")).toBeNull();
  });

  it("can be controlled and disabled", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <CollapsibleSection title="Ctl" open={false} onOpenChange={onOpenChange}>
        <Text>body</Text>
      </CollapsibleSection>,
    );
    await fireEvent.press(screen.getByTestId("collapsible-section-trigger"));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    await renderThemed(
      <CollapsibleSection title="Off" disabled testID="off">
        <Text>body</Text>
      </CollapsibleSection>,
    );
    expect(screen.getByTestId("off-trigger")).toBeDisabled();
  });
});
