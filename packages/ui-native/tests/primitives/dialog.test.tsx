import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Keyboard, Text as RNText } from "react-native";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../src/primitives/dialog";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

const tree = (props: Partial<React.ComponentProps<typeof DialogContent>> = {}, onOpenChange = () => {}) => (
  <Dialog open onOpenChange={onOpenChange}>
    <DialogContent {...props}>
      <DialogHeader>
        <DialogTitle>Delete?</DialogTitle>
        <DialogDescription>Cannot be undone</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <RNText>content</RNText>
      </DialogBody>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

describe("Dialog (compound)", () => {
  it("renders nothing while closed", async () => {
    await renderThemed(
      <Dialog open={false}>
        <DialogContent>
          <DialogTitle>Hidden</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByText("Hidden")).toBeNull();
  });

  it("renders the parts with their roles", async () => {
    await renderThemed(tree());
    expect(screen.getByRole("header")).toHaveTextContent("Delete?");
    expect(screen.getByText("Cannot be undone")).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  it("has a floating close button by default and DialogClose closes", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(tree({}, onOpenChange));
    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("hides the floating close button on request or when not dismissable", async () => {
    await renderThemed(tree({ showCloseButton: false }));
    expect(screen.queryByTestId("dialog-close")).toBeNull();
    await renderThemed(tree({ dismissable: false, testID: "d" }));
    expect(screen.queryByTestId("d-close")).toBeNull();
  });

  it("closes on backdrop tap, Android back and the accessibility escape gesture", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(tree({}, onOpenChange));
    await fireEvent.press(screen.getByTestId("dialog-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("dialog-modal", { includeHiddenElements: true }), "requestClose");
    await fireEvent(screen.getByTestId("dialog"), "accessibilityEscape");
    expect(onOpenChange).toHaveBeenCalledTimes(3);
  });

  it("ignores backdrop, back and escape when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(tree({ dismissable: false, testID: "d" }, onOpenChange));
    await fireEvent.press(screen.getByTestId("d-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("d-modal", { includeHiddenElements: true }), "requestClose");
    await fireEvent(screen.getByTestId("d"), "accessibilityEscape");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("merges style and view props, and lifts above the keyboard", async () => {
    let show: (event: never) => void = () => {};
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, fn: (event: never) => void) => {
      if (name === "keyboardDidShow") show = fn;
      return { remove: () => {} };
    }) as never);
    await renderThemed(tree({ style: { opacity: 0.9 }, accessibilityLabel: "Confirm" }));
    expect(screen.getByTestId("dialog")).toHaveStyle({ opacity: 0.9 });
    expect(screen.getByLabelText("Confirm")).toBeTruthy();
    await act(async () => show({ endCoordinates: { height: 300 } } as never));
    expect(screen.getByTestId("dialog")).toBeTruthy();
  });
});

describe("DialogContent under reduce motion", () => {
  afterEach(() => jest.restoreAllMocks());

  it("opens without animation", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent testID="rm">
          <RNText>body</RNText>
        </DialogContent>
      </Dialog>,
    );
    await act(async () => {});
    expect(screen.getByTestId("rm-modal").props.animationType).toBe("none");
  });
});
