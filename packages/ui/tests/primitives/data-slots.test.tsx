import { HomeIcon } from "@heroicons/react/24/outline";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Button } from "../../src/primitives/button";
import { Card } from "../../src/primitives/card";
import { Dialog, DialogContent, DialogTitle } from "../../src/primitives/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../src/primitives/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../../src/primitives/hover-card";
import { Input } from "../../src/primitives/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../src/primitives/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../src/primitives/select";
import { Sheet, SheetContent, SheetTitle } from "../../src/primitives/sheet";
import { Textarea } from "../../src/primitives/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../src/primitives/tooltip";
import { InputGroup, InputGroupInput } from "../../src/patterns/input-group/InputGroup";
import { DateRangePicker } from "../../src/patterns/date-range-picker/DateRangePicker";
import { ApprovalCard } from "../../src/patterns/approval-card/ApprovalCard";
import { BottomNavigation } from "../../src/patterns/bottom-navigation/BottomNavigation";
import { PromptInput } from "../../src/patterns/prompt-input/PromptInput";
import { InstallPrompt } from "../../src/patterns/pwa/InstallPrompt";
import { ToolCallCard } from "../../src/patterns/tool-call/ToolCall";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../../src/primitives/context-menu";
import { Badge } from "../../src/primitives/badge";
import { StatusBadge } from "../../src/patterns/status-badge/StatusBadge";
import { Slider } from "../../src/primitives/slider";
import { Switch } from "../../src/primitives/switch";
import { Tabs, TabsList, TabsTrigger } from "../../src/primitives/tabs";
import { SegmentedControl } from "../../src/patterns/segmented-control/SegmentedControl";
import { Sidebar } from "../../src/patterns/sidebar/Sidebar";
import { Toaster } from "../../src/patterns/toast/Toaster";
import { resetToasts, toast } from "../../src/patterns/toast/toastStore";

// The liquid-glass theme (themes/liquid-glass.css) selects on these attributes.
// Names are a frozen contract: renaming one silently un-themes a surface.

const slot = (name: string): HTMLElement | null => document.querySelector(`[data-slot="${name}"]`);

describe("data-slot contract", () => {
  it("Card", () => {
    render(<Card data-testid="c" />);
    expect(screen.getByTestId("c")).toHaveAttribute("data-slot", "card");
  });

  it("Input and Textarea", () => {
    render(
      <>
        <Input data-testid="i" />
        <Textarea data-testid="t" />
      </>,
    );
    expect(screen.getByTestId("i")).toHaveAttribute("data-slot", "input");
    expect(screen.getByTestId("t")).toHaveAttribute("data-slot", "textarea");
  });

  it("InputGroup is the glass box; its Input is input-group-control, not input", () => {
    render(
      <InputGroup data-testid="g">
        <InputGroupInput data-testid="gi" />
      </InputGroup>,
    );
    expect(screen.getByTestId("g")).toHaveAttribute("data-slot", "input-group");
    expect(screen.getByTestId("gi")).toHaveAttribute("data-slot", "input-group-control");
  });

  it("InputGroupInput lets a caller's own data-slot win", () => {
    render(
      <InputGroup>
        <InputGroupInput data-testid="gi" data-slot="mine" />
      </InputGroup>,
    );
    expect(screen.getByTestId("gi")).toHaveAttribute("data-slot", "mine");
  });

  it("DateRangePicker fields are input-group-control, never input", () => {
    render(<DateRangePicker value={{ from: "", to: "" }} onValueChange={() => {}} />);
    expect(document.querySelector('[data-slot="input-group"]')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-slot="input-group-control"]')).toHaveLength(2);
    expect(slot("input")).toBeNull();
  });

  it("Dialog content and overlay", () => {
    // jsdom has no desktop media query match, and below it DialogContent is a bottom
    // sheet (slot `sheet-content`); `alwaysCentered` pins the centred popup.
    render(
      <Dialog open>
        <DialogContent alwaysCentered>
          <DialogTitle>T</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(slot("dialog-content")).toHaveAttribute("role", "dialog");
    expect(slot("dialog-overlay")).toBeInTheDocument();
  });

  it("DialogContent below the desktop breakpoint is the glass sheet", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>T</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(slot("sheet-content")).toHaveAttribute("role", "dialog");
    expect(slot("sheet-overlay")).toBeInTheDocument();
  });

  it("Sheet content and overlay", () => {
    render(
      <Sheet open>
        <SheetContent>
          <SheetTitle>T</SheetTitle>
        </SheetContent>
      </Sheet>,
    );
    expect(slot("sheet-content")).toHaveAttribute("role", "dialog");
    expect(slot("sheet-overlay")).toBeInTheDocument();
  });

  it("Popover content", () => {
    render(
      <Popover open>
        <PopoverTrigger>t</PopoverTrigger>
        <PopoverContent>body</PopoverContent>
      </Popover>,
    );
    expect(slot("popover-content")).toHaveTextContent("body");
  });

  it("DropdownMenu content and sub content", () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>t</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub open>
            <DropdownMenuSubTrigger>more</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>sub body</DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(slot("dropdown-menu-content")).toHaveAttribute("role", "menu");
    expect(slot("dropdown-menu-sub-content")).toHaveTextContent("sub body");
  });

  it("Select trigger and content", () => {
    render(
      <Select open value="a">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="a">A</SelectItem>
        </SelectContent>
      </Select>,
    );
    expect(slot("select-trigger")).toHaveAttribute("role", "combobox");
    expect(slot("select-content")).toBeInTheDocument();
  });

  it("Tooltip content", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>t</TooltipTrigger>
          <TooltipContent>hint</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(slot("tooltip-content")).toHaveTextContent("hint");
  });

  it("HoverCard content", () => {
    render(
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#">t</HoverCardTrigger>
        <HoverCardContent>card</HoverCardContent>
      </HoverCard>,
    );
    expect(slot("hover-card-content")).toBe(screen.getByTestId("hover-card"));
  });

  it("Sidebar is the aside", () => {
    render(<Sidebar>nav</Sidebar>);
    const el = slot("sidebar");
    expect(el?.tagName).toBe("ASIDE");
  });

  describe("Toaster", () => {
    beforeEach(() => resetToasts());
    afterEach(() => act(() => resetToasts()));

    it("marks the toast surface (the element carrying data-tone)", () => {
      render(<Toaster />);
      act(() => {
        toast("Saved");
      });
      const surface = screen.getByTestId("toast");
      expect(surface).toHaveAttribute("data-slot", "toast");
      expect(surface).toHaveAttribute("data-tone");
    });
  });
});

describe("Button data-slot / data-variant", () => {
  it("defaults to data-variant=default", () => {
    render(<Button>go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("data-slot", "button");
    expect(button).toHaveAttribute("data-variant", "default");
  });

  it("reflects the variant", () => {
    render(<Button variant="outline">go</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-variant", "outline");
  });

  it("is applied to the child with asChild", () => {
    render(
      <Button asChild variant="secondary">
        <a href="#x">link</a>
      </Button>,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("data-slot", "button");
    expect(link).toHaveAttribute("data-variant", "secondary");
  });

  it("asChild defaults data-variant too", () => {
    render(
      <Button asChild>
        <a href="#x">link</a>
      </Button>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("data-variant", "default");
  });
});

describe("a caller's own data-slot wins", () => {
  it("on Card, Input, Textarea and Button", () => {
    render(
      <>
        <Card data-testid="card" data-slot="mine" />
        <Input data-testid="input" data-slot="mine" />
        <Textarea data-testid="textarea" data-slot="mine" />
        <Button data-testid="button" data-slot="mine">
          x
        </Button>
      </>,
    );
    for (const id of ["card", "input", "textarea", "button"]) {
      expect(screen.getByTestId(id)).toHaveAttribute("data-slot", "mine");
    }
  });

  it("on portaled content (Dialog, Popover, DropdownMenu, Select, Tooltip)", () => {
    render(
      <TooltipProvider>
        <Dialog open>
          <DialogContent data-slot="mine-dialog">
            <DialogTitle>T</DialogTitle>
          </DialogContent>
        </Dialog>
        <Popover open>
          <PopoverTrigger>p</PopoverTrigger>
          <PopoverContent data-slot="mine-popover">x</PopoverContent>
        </Popover>
        <DropdownMenu open>
          <DropdownMenuTrigger>d</DropdownMenuTrigger>
          <DropdownMenuContent data-slot="mine-menu">x</DropdownMenuContent>
        </DropdownMenu>
        <Select open value="a">
          <SelectTrigger data-slot="mine-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent data-slot="mine-select">
            <SelectItem value="a">A</SelectItem>
          </SelectContent>
        </Select>
        <Tooltip open>
          <TooltipTrigger>t</TooltipTrigger>
          <TooltipContent data-slot="mine-tooltip">x</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    for (const name of ["mine-dialog", "mine-popover", "mine-menu", "mine-trigger", "mine-select", "mine-tooltip"]) {
      expect(slot(name), name).toBeInTheDocument();
    }
    expect(slot("dialog-content")).toBeNull();
    expect(slot("select-content")).toBeNull();
  });

  it("pattern-level surfaces the theme skins", () => {
    render(
      <>
        <ApprovalCard title="t" />
        <ToolCallCard name="n" input="x" />
        <PromptInput onSubmit={() => {}} />
        <InstallPrompt appName="App" platform="native" open />
        <BottomNavigation aria-label="Main" items={[{ id: "h", label: "Home", icon: HomeIcon }]} />
      </>,
    );
    for (const name of ["approval-card", "tool-call-card", "prompt-input", "bottom-navigation", "install-prompt"]) {
      expect(slot(name), name).toBeInTheDocument();
    }
    // The borderless field inside the prompt surface is not a themed `textarea` (no double box).
    expect(slot("prompt-input-field")).toBeInTheDocument();
    expect(slot("textarea")).toBeNull();
  });

  it("ContextMenu content", () => {
    render(
      <ContextMenu>
        <ContextMenuTrigger>Area</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem>Open</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>,
    );
    fireEvent.contextMenu(screen.getByText("Area"));
    expect(slot("context-menu-content")).toBe(screen.getByRole("menu"));
  });

  it("glass lens controls and Badge carry their data-slot contracts", () => {
    render(
      <>
        <Badge data-testid="b" variant="outline">
          Tag
        </Badge>
        <Switch aria-label="Toggle" />
        <Slider defaultValue={[40]} thumbLabels="Level" />
        <SegmentedControl
          aria-label="Period"
          value="day"
          onValueChange={() => {}}
          options={[
            { value: "day", label: "Day" },
            { value: "week", label: "Week" },
          ]}
        />
        <Tabs defaultValue="a" variant="pill">
          <TabsList>
            <TabsTrigger value="a">A</TabsTrigger>
            <TabsTrigger value="b">B</TabsTrigger>
          </TabsList>
        </Tabs>
      </>,
    );
    expect(screen.getByTestId("b")).toHaveAttribute("data-slot", "badge");
    expect(screen.getByTestId("b")).toHaveAttribute("data-variant", "outline");
    for (const name of [
      "switch",
      "switch-thumb",
      "slider",
      "slider-track",
      "slider-indicator",
      "slider-thumb",
      "segmented-control",
      "tabs-list",
      "tabs-indicator",
    ]) {
      expect(slot(name), name).toBeInTheDocument();
    }
  });

  it("StatusBadge uses status-badge slot so semantic tones are not overridden by neutral glass Badge rules", () => {
    render(<StatusBadge data-testid="sb" status="pending" />);
    expect(screen.getByTestId("sb")).toHaveAttribute("data-slot", "status-badge");
    expect(slot("badge")).toBeNull();
  });
});
