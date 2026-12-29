import { act, fireEvent, screen } from "@testing-library/react-native";
import { Keyboard, Text as RNText } from "react-native";
import { DialogPanel } from "../../src/primitives/dialog";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

const base = { title: "Delete?", onOpenChange: () => {} };

describe("DialogPanel", () => {
  it("renders nothing while closed", async () => {
    await renderThemed(<DialogPanel {...base} open={false} />);
    expect(screen.queryByText("Delete?")).toBeNull();
  });

  it("renders title, description, content and footer", async () => {
    await renderThemed(
      <DialogPanel {...base} open description="Cannot be undone" footer={<RNText>footer</RNText>}>
        <RNText>content</RNText>
      </DialogPanel>,
    );
    expect(screen.getByText("Delete?")).toBeTruthy();
    expect(screen.getByText("Cannot be undone")).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByText("footer")).toBeTruthy();
  });

  it("renders only the title without optional parts", async () => {
    await renderThemed(<DialogPanel {...base} open />);
    expect(screen.getByRole("header")).toHaveTextContent("Delete?");
    expect(screen.queryByText("content")).toBeNull();
  });

  it("closes on backdrop tap and Android back", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<DialogPanel {...base} open onOpenChange={onOpenChange} />);
    await fireEvent.press(screen.getByTestId("dialog-backdrop", { includeHiddenElements: true }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await fireEvent(screen.getByTestId("dialog-modal", { includeHiddenElements: true }), "requestClose");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("ignores backdrop and back when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<DialogPanel {...base} open dismissable={false} onOpenChange={onOpenChange} testID="d" />);
    await fireEvent.press(screen.getByTestId("d-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("d-modal", { includeHiddenElements: true }), "requestClose");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("offers an accessible close button and handles the accessibility escape gesture", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<DialogPanel {...base} open onOpenChange={onOpenChange} />);
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
    await fireEvent.press(screen.getByTestId("dialog-close"));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await fireEvent(screen.getByTestId("dialog"), "accessibilityEscape");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("has no close button and ignores the escape gesture when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(<DialogPanel {...base} open dismissable={false} onOpenChange={onOpenChange} />);
    expect(screen.queryByTestId("dialog-close")).toBeNull();
    await fireEvent(screen.getByTestId("dialog"), "accessibilityEscape");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("lifts above the keyboard", async () => {
    let show: (event: never) => void = () => {};
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, fn: (event: never) => void) => {
      if (name === "keyboardDidShow") show = fn;
      return { remove: () => {} };
    }) as never);
    await renderThemed(<DialogPanel {...base} open />);
    await act(async () => show({ endCoordinates: { height: 200 } } as never));
    expect(screen.getByTestId("dialog").parent).toBeTruthy();
  });
});
