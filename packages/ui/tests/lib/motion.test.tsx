import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogTitle,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Thumbnail,
} from "../../src";
import {
  MOTION_CHECK_ENTER,
  MOTION_CHIP_ENTER,
  MOTION_DIALOG_ENTER,
  MOTION_OVERLAY_ENTER,
  MOTION_PRESS,
  MOTION_REVEAL_ENTER,
  popupEnterMotion,
} from "../../src/lib/motion";
import { popoverMotion } from "../../src/lib/popoverMotion";

describe("motion presets", () => {
  it("include reduced-motion guards on every preset", () => {
    const presets = [
      MOTION_OVERLAY_ENTER,
      MOTION_DIALOG_ENTER,
      MOTION_CHIP_ENTER,
      MOTION_REVEAL_ENTER,
      MOTION_CHECK_ENTER,
      MOTION_PRESS,
      popupEnterMotion("--radix-popover-content-transform-origin"),
      popupEnterMotion("--radix-dropdown-menu-content-transform-origin"),
      popupEnterMotion("--radix-context-menu-content-transform-origin"),
      popupEnterMotion("--radix-select-content-transform-origin"),
      popupEnterMotion("--radix-tooltip-content-transform-origin", "fast"),
    ];
    for (const preset of presets) {
      expect(preset).toContain("motion-reduce:");
    }
  });

  it("maps each origin variable to its static Tailwind v4 origin class", () => {
    expect(popupEnterMotion("--radix-popover-content-transform-origin")).toContain(
      "origin-(--radix-popover-content-transform-origin)",
    );
    expect(popupEnterMotion("--radix-dropdown-menu-content-transform-origin")).toContain(
      "origin-(--radix-dropdown-menu-content-transform-origin)",
    );
    expect(popupEnterMotion("--radix-context-menu-content-transform-origin")).toContain(
      "origin-(--radix-context-menu-content-transform-origin)",
    );
    expect(popupEnterMotion("--radix-select-content-transform-origin")).toContain(
      "origin-(--radix-select-content-transform-origin)",
    );
    expect(popupEnterMotion("--radix-tooltip-content-transform-origin", "fast")).toContain(
      "duration-100",
    );
  });

  it("lets popoverMotion(false) opt out of PopoverContent's default enter transition", () => {
    const disabled = popoverMotion(false);
    expect(disabled).toContain("transition-none");
    expect(disabled).toContain("starting:scale-100");
    expect(disabled).toContain("starting:opacity-100");
  });
});

describe("primitive micro-animations", () => {
  it("applies tactile press to standard Button variants and suppresses scale on link", () => {
    const { rerender } = render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).className).toContain("active:scale-[0.98]");

    rerender(<Button variant="link">Details</Button>);
    expect(screen.getByRole("button", { name: "Details" }).className).toContain("active:scale-100");
  });

  it("uses explicit Tailwind v4 translate+scale transition on Switch thumb with reduced-motion guard", () => {
    render(<Switch aria-label="Enable" />);
    const root = screen.getByRole("switch", { name: "Enable" });
    const thumb = root.firstElementChild as HTMLElement;
    expect(root.className).toContain("motion-reduce:transition-none");
    expect(thumb.className).toContain("transition-[translate,scale]");
    expect(thumb.className).toContain("motion-reduce:transition-none");
  });

  it("animates Checkbox state transitions with reduced-motion guard", () => {
    render(<Checkbox aria-label="Accept" defaultChecked />);
    const checkbox = screen.getByRole("checkbox", { name: "Accept" });
    expect(checkbox.className).toContain("motion-reduce:transition-none");
    expect(checkbox.querySelector("svg")?.getAttribute("class")).toContain("starting:scale-50");
  });

  it("applies subtle entrance motion to DialogContent", () => {
    render(
      <Dialog open>
        <DialogContent alwaysCentered>
          <DialogTitle>Confirm</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole("dialog").className).toContain("starting:scale-[0.97]");
    expect(screen.getByRole("dialog").className).toContain("motion-reduce:starting:scale-100");
  });

  it("mounts a gliding indicator inside TabsList and forwards ref", () => {
    const listRef = { current: null as HTMLDivElement | null };
    render(
      <Tabs defaultValue="a">
        <TabsList ref={listRef}>
          <TabsTrigger value="a">One</TabsTrigger>
          <TabsTrigger value="b">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="a">Body A</TabsContent>
      </Tabs>,
    );
    expect(listRef.current).toBeInstanceOf(HTMLDivElement);
    expect(listRef.current?.querySelector('span[aria-hidden="true"]')).not.toBeNull();
  });

  it("cross-fades Thumbnail image on load and resets when src changes", () => {
    const { container, rerender } = render(<Thumbnail src="first.png" />);
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.className).toContain("opacity-0");
    fireEvent.load(img);
    expect(img.className).toContain("opacity-100");
    rerender(<Thumbnail src="second.png" />);
    expect((container.querySelector("img") as HTMLImageElement).className).toContain("opacity-0");
  });
});
