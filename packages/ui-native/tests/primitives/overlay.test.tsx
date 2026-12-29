import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable, Text as RNText } from "react-native";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "../../src/primitives/dialog";
import { Button } from "../../src/primitives/button";
import { Popover, PopoverContent } from "../../src/primitives/popover";
import { OverlayAction, OverlayRoot, useOverlay } from "../../src/primitives/overlay";
import { renderThemed } from "../utils";

describe("overlay state", () => {
  it("throws a helpful error for parts outside their root", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(render(<DialogTrigger>Open</DialogTrigger>)).rejects.toThrow("must be rendered inside their root");
    spy.mockRestore();
  });

  it("is uncontrolled with defaultOpen and reports changes", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Dialog defaultOpen onOpenChange={onOpenChange}>
        <DialogContent testID="d">
          <DialogClose>Done</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("d")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Done" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByTestId("d")).toBeNull();
  });

  it("stays as the parent says when controlled", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent testID="d">
          <DialogClose>Done</DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Done" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("d")).toBeTruthy();
  });

  it("works without onOpenChange", async () => {
    function Probe() {
      const { open, setOpen } = useOverlay("dialog");
      return (
        <Pressable accessibilityRole="button" onPress={() => setOpen(!open)}>
          <RNText>{open ? "open" : "closed"}</RNText>
        </Pressable>
      );
    }
    await renderThemed(
      <OverlayRoot family="dialog">
        <Probe />
      </OverlayRoot>,
    );
    await fireEvent.press(screen.getByRole("button"));
    expect(screen.getByText("open")).toBeTruthy();
  });
});

describe("OverlayAction", () => {
  const action = jest.fn();
  beforeEach(() => action.mockClear());

  it("wraps text in a themed button and calls onPress before the action", async () => {
    const onPress = jest.fn();
    await renderThemed(
      <OverlayRoot family="dialog">
        <OverlayAction family="dialog" action={action} onPress={onPress}>
          Open {1}
        </OverlayAction>
      </OverlayRoot>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Open 1" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("asChild puts the behaviour on the child and keeps its own onPress", async () => {
    const own = jest.fn();
    await renderThemed(
      <OverlayRoot family="dialog">
        <OverlayAction family="dialog" asChild action={action}>
          <Pressable accessibilityRole="button" onPress={own}>
            <RNText>Child</RNText>
          </Pressable>
        </OverlayAction>
      </OverlayRoot>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Child" }));
    expect(own).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledTimes(1);
  });

  it("asChild works for a child without its own onPress and falls back to a wrapper for non-elements", async () => {
    await renderThemed(
      <OverlayRoot family="dialog">
        <OverlayAction family="dialog" asChild action={action}>
          <Pressable accessibilityRole="button">
            <RNText>Bare</RNText>
          </Pressable>
        </OverlayAction>
        <OverlayAction family="dialog" asChild action={action}>
          Text only
        </OverlayAction>
      </OverlayRoot>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Bare" }));
    await fireEvent.press(screen.getByRole("button", { name: "Text only" }));
    expect(action).toHaveBeenCalledTimes(2);
  });
});

describe("DialogTrigger toggling", () => {
  it("opens and closes through the trigger", async () => {
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>Toggle</DialogTrigger>
          <DialogContent testID="d" showCloseButton={false}>
            <RNText>body</RNText>
          </DialogContent>
        </Dialog>
      );
    }
    await renderThemed(<Host />);
    expect(screen.queryByText("body")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByText("body")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.queryByText("body")).toBeNull();
  });
});

describe("overlay families and asChild", () => {
  it("DialogClose inside a Popover still closes the dialog (separate contexts)", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <Popover open>
            <PopoverContent>
              <DialogClose>Close dialog</DialogClose>
            </PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Close dialog" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("a disabled DialogClose asChild does nothing and forwards testID and label", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogClose asChild testID="x" accessibilityLabel="Cancel it">
            <Button disabled>Cancel</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByTestId("x")).toBeTruthy();
    expect(screen.getByLabelText("Cancel it")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("x"));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("a disabled wrapper disables an enabled asChild child", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogClose asChild disabled>
            <Button>Cancel</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe("asChild with a child that ignores `disabled`", () => {
  it("still does nothing while disabled", async () => {
    const onOpenChange = jest.fn();
    function Raw({ onPress }: { onPress?: () => void; disabled?: boolean }) {
      return (
        <Pressable accessibilityRole="button" onPress={onPress}>
          <RNText>raw</RNText>
        </Pressable>
      );
    }
    await renderThemed(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogClose asChild disabled>
            <Raw />
          </DialogClose>
        </DialogContent>
      </Dialog>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "raw" }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
