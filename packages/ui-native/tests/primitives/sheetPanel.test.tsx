import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Text as RNText } from "react-native";
import { SheetPanel } from "../../src/primitives/sheet";
import type { SheetPanelProps } from "../../src/primitives/sheet";
import { renderThemed } from "../utils";

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const flush = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const base: SheetPanelProps = { open: true, title: "Edit", onOpenChange: () => {} };

describe("SheetPanel", () => {
  it("renders title, description, content and footer when open", async () => {
    await renderThemed(
      <SheetPanel {...base} description="Details" footer={<RNText>footer</RNText>} bottomInset={20}>
        <RNText>content</RNText>
      </SheetPanel>,
    );
    expect(screen.getByRole("header")).toHaveTextContent("Edit");
    expect(screen.getByText("Details")).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByText("footer")).toBeTruthy();
  });

  it("offers an accessible close button and handles the accessibility escape gesture", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<SheetPanel {...base} onOpenChange={onOpenChange} />);
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    await fireEvent.press(screen.getByTestId("sheet-close"));
    await fireEvent(screen.getByTestId("sheet"), "accessibilityEscape");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it("has no close button and ignores the escape gesture when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<SheetPanel {...base} dismissable={false} onOpenChange={onOpenChange} />);
    expect(screen.queryByTestId("sheet-close")).toBeNull();
    await fireEvent(screen.getByTestId("sheet"), "accessibilityEscape");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("renders only the title without optional parts", async () => {
    await renderThemed(<SheetPanel {...base} />);
    expect(screen.getByText("Edit")).toBeTruthy();
  });

  it("stays unmounted while closed, slides in on open and out on close", async () => {
    const { rerender } = await renderThemed(<SheetPanel {...base} open={false} />);
    expect(screen.queryByText("Edit")).toBeNull();
    await rerender(<SheetPanel {...base} open />);
    await flush(300);
    expect(screen.getByText("Edit")).toBeTruthy();
    await rerender(<SheetPanel {...base} open={false} />);
    expect(screen.getByText("Edit")).toBeTruthy();
    await flush(300);
    expect(screen.queryByText("Edit")).toBeNull();
  });

  it("keeps mounted when closing is interrupted by reopening", async () => {
    const { rerender } = await renderThemed(<SheetPanel {...base} />);
    await rerender(<SheetPanel {...base} open={false} />);
    await flush(100);
    await rerender(<SheetPanel {...base} open />);
    await flush(600);
    expect(screen.getByText("Edit")).toBeTruthy();
  });

  it("switches instantly with reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const { rerender } = await renderThemed(<SheetPanel {...base} />);
    await flush(0);
    await rerender(<SheetPanel {...base} open={false} />);
    expect(screen.queryByText("Edit")).toBeNull();
    await rerender(<SheetPanel {...base} open />);
    expect(screen.getByText("Edit")).toBeTruthy();
  });

  it("closes on backdrop tap and Android back", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<SheetPanel {...base} onOpenChange={onOpenChange} />);
    await fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("sheet-modal", { includeHiddenElements: true }), "requestClose");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("ignores backdrop and back when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<SheetPanel {...base} dismissable={false} onOpenChange={onOpenChange} testID="s" />);
    await fireEvent.press(screen.getByTestId("s-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("s-modal", { includeHiddenElements: true }), "requestClose");
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
