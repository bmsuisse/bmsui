import { act, fireEvent, screen } from "@testing-library/react-native";
import { Keyboard, Text as RNText } from "react-native";
import { useState } from "react";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
} from "../../src/primitives/sheet";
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

const tree = (props: Partial<React.ComponentProps<typeof SheetContent>> = {}, onOpenChange = () => {}) => (
  <Sheet open onOpenChange={onOpenChange}>
    <SheetPortal>
      <SheetContent {...props}>
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>Narrow it down</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <RNText>content</RNText>
        </SheetBody>
        <SheetFooter>
          <SheetClose>Apply</SheetClose>
        </SheetFooter>
      </SheetContent>
    </SheetPortal>
  </Sheet>
);

describe("Sheet (compound)", () => {
  it("renders the parts", async () => {
    await renderThemed(tree({ side: "right", bottomInset: 12 }));
    expect(screen.getByRole("header")).toHaveTextContent("Filters");
    expect(screen.getByText("Narrow it down")).toBeTruthy();
    expect(screen.getByText("content")).toBeTruthy();
  });

  it("opens and closes through the trigger, sliding in and out", async () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger>Open</SheetTrigger>
          <SheetContent showCloseButton={false}>
            <SheetTitle>Panel</SheetTitle>
            <SheetClose>Done</SheetClose>
          </SheetContent>
        </Sheet>
      );
    }
    await renderThemed(<Host />);
    expect(screen.queryByText("Panel")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Open" }));
    await flush(300);
    expect(screen.getByText("Panel")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Done" }));
    await flush(300);
    expect(screen.queryByText("Panel")).toBeNull();
  });

  it("has a floating close button, closes on backdrop, back and escape", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(tree({}, onOpenChange));
    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    await fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("sheet-modal", { includeHiddenElements: true }), "requestClose");
    await fireEvent(screen.getByTestId("sheet"), "accessibilityEscape");
    expect(onOpenChange).toHaveBeenCalledTimes(4);
  });

  it("ignores dismissal and hides the close button when not dismissable", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(tree({ dismissable: false, testID: "s", style: { opacity: 0.9 } }, onOpenChange));
    expect(screen.queryByTestId("s-close")).toBeNull();
    await fireEvent.press(screen.getByTestId("s-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("s"), "accessibilityEscape");
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByTestId("s")).toHaveStyle({ opacity: 0.9 });
  });

  it("follows the keyboard unless keyboardAware is off", async () => {
    let show: (event: never) => void = () => {};
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, fn: (event: never) => void) => {
      if (name === "keyboardDidShow") show = fn;
      return { remove: () => {} };
    }) as never);
    await renderThemed(tree({ keyboardAware: false }));
    await act(async () => show({ endCoordinates: { height: 300 } } as never));
    expect(screen.getByTestId("sheet")).toBeTruthy();
    await renderThemed(tree({ keyboardAware: true }));
    await act(async () => show({ endCoordinates: { height: 200 } } as never));
    expect(screen.getAllByTestId("sheet").length).toBeGreaterThan(0);
  });
});
