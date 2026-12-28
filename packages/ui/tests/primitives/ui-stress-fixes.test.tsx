import { HomeIcon, PlusIcon, StarIcon } from "@heroicons/react/24/outline";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../../src/patterns/accordion/Accordion";
import { AlertBox } from "../../src/patterns/alert-box/AlertBox";
import { Banner } from "../../src/patterns/banner/Banner";
import { BottomNavigation, BottomNavigationAction } from "../../src/patterns/bottom-navigation/BottomNavigation";
import { ChatMessage } from "../../src/patterns/chat-message/ChatMessage";
import { CollapsibleSection } from "../../src/patterns/collapsible-section/CollapsibleSection";
import { FacetGroup } from "../../src/patterns/facet-filter/FacetFilter";
import { FormField } from "../../src/patterns/form-field/FormField";
import { GuidedChoice } from "../../src/patterns/guided-choice/GuidedChoice";
import { KpiCard } from "../../src/patterns/kpi-card/KpiCard";
import { Pagination } from "../../src/patterns/pagination/Pagination";
import { ProgressBar } from "../../src/patterns/progress/ProgressBar";
import { RadioList } from "../../src/patterns/radio-list/RadioList";
import { ReasonDialog } from "../../src/patterns/reason-dialog/ReasonDialog";
import { NavItem } from "../../src/patterns/sidebar/NavItem";
import { StatStrip, StatStripItem } from "../../src/patterns/stat-strip/StatStrip";
import { StatusDot } from "../../src/patterns/status-dot/StatusDot";
import { Badge } from "../../src/primitives/badge";
import { Button } from "../../src/primitives/button";
import { Dialog, DialogBody, DialogCenteredContent, DialogDescription, DialogTitle } from "../../src/primitives/dialog-base";
import { Input } from "../../src/primitives/input";
import { RadioGroup, RadioGroupItem } from "../../src/primitives/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../src/primitives/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../../src/primitives/sheet";
import { Slider } from "../../src/primitives/slider";
import { Switch } from "../../src/primitives/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../src/primitives/tabs";

function expectAnywhereWithoutBreakWords(el: Element | null | undefined): void {
  expect(el).toBeTruthy();
  expect(el?.className).toContain("[overflow-wrap:anywhere]");
  expect(el?.className).not.toContain("break-words");
}

describe("Set B UI stress, zoom, forced-colors, and contrast fixes", () => {
  it("removes redundant break-words next to [overflow-wrap:anywhere]", () => {
    render(
      <>
        <Badge data-testid="badge">LongUnbreakableToken</Badge>
        <AlertBox variant="info" title="Info">
          <span data-testid="alert-inner">Details</span>
        </AlertBox>
        <Banner>
          <span data-testid="banner-inner">Notice</span>
        </Banner>
        <Accordion type="single" collapsible defaultValue="a">
          <AccordionItem value="a">
            <AccordionTrigger description="Desc" meta="UltraLongMetadataLabel">
              <span data-testid="acc-title">Title</span>
            </AccordionTrigger>
            <AccordionContent>
              <span data-testid="acc-body">Body</span>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <CollapsibleSection title="Section" defaultOpen>
          <span data-testid="cs-body">Content</span>
        </CollapsibleSection>
        <FormField label="Field" error="Error message">
          <Input />
        </FormField>
        <RadioList
          value="a"
          onValueChange={() => {}}
          options={[{ value: "a", label: "Choice A", description: "Choice description" }]}
        />
        <Dialog open onOpenChange={() => {}}>
          <DialogCenteredContent>
            <DialogTitle data-testid="dlg-title">Title</DialogTitle>
            <DialogDescription data-testid="dlg-desc">Description</DialogDescription>
            <DialogBody data-testid="dlg-body">Body</DialogBody>
          </DialogCenteredContent>
        </Dialog>
      </>,
    );

    expectAnywhereWithoutBreakWords(screen.getByTestId("badge"));
    expectAnywhereWithoutBreakWords(screen.getByTestId("alert-inner").parentElement?.parentElement);
    expectAnywhereWithoutBreakWords(screen.getByTestId("banner-inner").parentElement);
    expectAnywhereWithoutBreakWords(screen.getByTestId("acc-title").parentElement);
    expectAnywhereWithoutBreakWords(screen.getByText("Desc"));
    expectAnywhereWithoutBreakWords(screen.getByTestId("acc-body").parentElement);
    expectAnywhereWithoutBreakWords(screen.getByTestId("cs-body").parentElement);
    expectAnywhereWithoutBreakWords(screen.getByText("Field"));
    expectAnywhereWithoutBreakWords(screen.getByText("Error message"));
    expectAnywhereWithoutBreakWords(screen.getByText("Choice A"));
    expectAnywhereWithoutBreakWords(screen.getByText("Choice description"));
    expectAnywhereWithoutBreakWords(screen.getByTestId("dlg-title"));
    expectAnywhereWithoutBreakWords(screen.getByTestId("dlg-desc"));
    expect(screen.getByTestId("dlg-body").className).toContain("min-w-0");
    expect(screen.getByTestId("dlg-body").className).toContain("[overflow-wrap:anywhere]");
    expect(screen.getByText("UltraLongMetadataLabel").className).toContain("min-w-0");
    expect(screen.getByText("UltraLongMetadataLabel").className).toContain("max-w-full");
    expect(screen.getByText("UltraLongMetadataLabel").className).toContain("truncate");
  });

  it("uses rem font sizes for 200% zoom and wraps pagination controls", () => {
    render(
      <>
        <Pagination page={2} pageCount={10} onPageChange={() => {}} />
        <Banner>System notice</Banner>
        <KpiCard
          variant="hero"
          label="Revenue"
          value="CHF 1’234’567"
          icon={StarIcon}
          progress={65}
          progressLabel="VeryLongProgressTargetDescription"
        />
        <KpiCard
          variant="default"
          label="Margin"
          value="42 %"
          progress={42}
          progressLabel="DefaultLongProgressLabel"
        />
        <BottomNavigation
          aria-label="Mobile"
          value="home"
          items={[
            { id: "home", label: "Home", icon: HomeIcon, badge: 88 },
            { id: "star", label: "Saved", icon: StarIcon },
          ]}
          action={<BottomNavigationAction icon={PlusIcon} label="Add" />}
        />
        <Tabs variant="chips" defaultValue="a">
          <TabsList aria-label="Filters">
            <TabsTrigger value="a" count={12}>
              All
            </TabsTrigger>
          </TabsList>
          <TabsContent value="a" data-testid="tab-panel">
            Panel
          </TabsContent>
        </Tabs>
      </>,
    );

    const pagination = screen.getByTestId("pagination");
    expect(pagination.className).toContain("text-[0.8125rem]");
    expect(pagination.className).not.toContain("text-[13px]");
    const controls = screen.getByTestId("pagination-next").parentElement;
    expect(controls?.className).toContain("max-w-full");
    expect(controls?.className).toContain("flex-wrap");
    expect(controls?.className).toContain("justify-end");

    const bannerBar = screen.getByText("System notice").closest("[data-tone]");
    expect(bannerBar?.className).toContain("text-[0.8125rem]");
    expect(bannerBar?.className).not.toContain("text-[13px]");

    const heroIconWrap = screen.getByText("Revenue").nextElementSibling;
    expect(heroIconWrap?.className).toContain("shrink-0");
    const heroProgressLabel = screen.getByText("VeryLongProgressTargetDescription");
    expect(heroProgressLabel.className).toContain("min-w-0");
    expect(heroProgressLabel.className).toContain("max-w-full");
    expect(heroProgressLabel.className).toContain("truncate");
    expect(heroProgressLabel.className).not.toContain("shrink-0");
    expect(screen.getByText("DefaultLongProgressLabel").className).toContain("truncate");

    const countBadge = document.querySelector('[data-slot="tab-count"]');
    expect(countBadge?.className).toContain("md:text-[0.625rem]");
    expect(countBadge?.className).not.toContain("md:text-[10px]");
    expect(screen.getByTestId("tab-panel").className).toContain("focus-visible:ring-2");

    const unreadBadge = screen.getByText("88");
    expect(unreadBadge.className).toContain("min-h-[1.125rem]");
    expect(unreadBadge.className).toContain("text-[0.6875rem]");
    expect(unreadBadge.className).toContain("forced-colors:border-[CanvasText]");
    expect(screen.getByText("Home").className).toContain("text-[0.8125rem]");
    expect(screen.getByRole("button", { name: "Add" }).className).toContain("forced-colors:border-2");
    expect(screen.getByRole("button", { name: "Add" }).className).toContain("forced-colors:border-[ButtonText]");
  });

  it("constrains Select, GuidedChoice, ReasonDialog, FacetGroup, ChatMessage, StatStrip, and Sheet handle", async () => {
    const { unmount } = render(
      <>
        <Select defaultValue="big">
          <SelectTrigger data-testid="sel-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="big">CHF 999’999’999.95</SelectItem>
          </SelectContent>
        </Select>
        <GuidedChoice
          data-testid="guided-form"
          title="Pick supplier"
          options={[{ value: "1", label: "Acme" }]}
          onConfirm={() => {}}
        />
        <FacetGroup
          facet={{ key: "brand", label: "Brand", searchable: true, options: [{ value: "a", label: "Alpha" }] }}
          selected={["a"]}
          onSelectedChange={() => {}}
        />
        <FacetGroup
          facet={{ key: "supplier", label: "Supplier", display: "dropdown", options: [{ value: "s1", label: "Acme" }] }}
          selected={[]}
          onSelectedChange={() => {}}
        />
        <ChatMessage role="assistant" name="AssistantWithAVeryLongName" time="12:00">
          Hello
        </ChatMessage>
        <StatStrip>
          <StatStripItem label="Queue depth" value="CHF 100" sub="Last hour" />
        </StatStrip>
      </>,
    );

    const selTrigger = screen.getByTestId("sel-trigger");
    expect(selTrigger.className).toContain("min-w-0");
    expect(selTrigger.className).toContain("max-w-full");
    expect(selTrigger.className).toContain("overflow-hidden");
    expect(selTrigger.querySelector("span")?.className).toContain("truncate");

    expect(screen.getByTestId("guided-form").className).toContain("grid-cols-[minmax(0,1fr)]");
    expect(screen.getByRole("combobox", { name: "Supplier" })).toBeInTheDocument();

    const brandGroup = document.querySelector('[data-facet="brand"]')!;
    const clearBtn = brandGroup.querySelector("button")!;
    expect(clearBtn).toBeTruthy();
    expect(clearBtn.className).toContain("min-w-0");
    expect(clearBtn.className).toContain("max-w-full");
    expect(clearBtn.className).toContain("truncate");

    await userEvent.type(brandGroup.querySelector('input[type="search"]')!, "zzz");
    expectAnywhereWithoutBreakWords(screen.getByText(/No match|No options|Nothing/i));

    expect(screen.getByText("AssistantWithAVeryLongName").className).toContain("[overflow-wrap:anywhere]");
    expect(screen.getByText("Queue depth").className).toContain("[overflow-wrap:anywhere]");
    expect(screen.getByText("Last hour").className).toContain("[overflow-wrap:anywhere]");
    unmount();

    const reasonDialog = render(
      <ReasonDialog
        open
        onOpenChange={() => {}}
        title="Reject"
        reasons={[{ value: "dup", label: "Duplicate" }]}
        onConfirm={() => {}}
      />,
    );
    expect(screen.getByRole("radiogroup", { name: "Reason" }).parentElement?.className).toContain("grid-cols-[minmax(0,1fr)]");
    reasonDialog.unmount();

    render(
      <Sheet open onOpenChange={() => {}}>
        <SheetContent side="bottom" resizable>
          <SheetHeader>
            <SheetTitle>Bottom sheet</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );
    const handleBar = screen.getByTestId("sheet-drag-handle").firstElementChild;
    expect(handleBar?.className).toContain("transition-[transform,height,opacity]");
    expect(handleBar?.className).not.toContain("transition-all");
  });

  it("adds forced-colors styles and lifts NavItem inactive contrast", () => {
    render(
      <>
        <StatusDot status="active" label="Online" />
        <ProgressBar value={50} marker={75} aria-label="Upload" />
        <Slider defaultValue={[40]} thumbLabels="Amount" />
        <Switch aria-label="Enabled" />
        <RadioGroup defaultValue="a" aria-label="Options">
          <RadioGroupItem value="a" aria-label="Option A" />
        </RadioGroup>
        <Tabs variant="underline" defaultValue="one">
          <TabsList aria-label="Sections">
            <TabsTrigger value="one">One</TabsTrigger>
            <TabsTrigger value="two">Two</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button variant="default">Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="ai">AI</Button>
        <NavItem href="/home" label="Overview" />
      </>,
    );

    const dot = screen.getByTestId("status-dot").querySelector(":scope > span > span");
    expect(dot?.className).toContain("forced-colors:border-[CanvasText]");
    expect(dot?.className).toContain("forced-colors:bg-[Highlight]");

    const progress = screen.getByRole("progressbar", { name: "Upload" });
    expect(progress.className).toContain("forced-colors:border-[CanvasText]");
    expect(progress.firstElementChild?.className).toContain("forced-colors:bg-[Highlight]");
    expect(screen.getByTestId("progress-marker").className).toContain("forced-colors:bg-[CanvasText]");

    const sliderTrack = document.querySelector("[data-orientation='horizontal'] .h-1\\.5");
    expect(sliderTrack?.className).toContain("forced-colors:border-[CanvasText]");
    expect(sliderTrack?.firstElementChild?.className).toContain("forced-colors:bg-[Highlight]");

    const sw = screen.getByRole("switch", { name: "Enabled" });
    expect(sw.className).toContain("forced-colors:border-[ButtonText]");
    expect(sw.querySelector("span")?.className).toContain("forced-colors:data-[state=checked]:bg-[Highlight]");

    const radioDot = screen.getByRole("radio", { name: "Option A" }).querySelector("span span");
    expect(radioDot?.className).toContain("forced-colors:bg-[Highlight]");

    const activeTab = screen.getByRole("tab", { name: "One" });
    expect(activeTab.className).toContain("forced-colors:data-[state=active]:border-b-[Highlight]");
    expect(activeTab.className).toContain("forced-colors:data-[state=inactive]:border-b-transparent");

    for (const name of ["Default", "Secondary", "Destructive", "AI"]) {
      expect(screen.getByRole("button", { name }).className).toContain("forced-colors:border-[ButtonText]");
    }

    const navLink = screen.getByRole("link", { name: "Overview" });
    expect(navLink.className).toContain("text-foreground/75");
    expect(navLink.className).not.toContain("text-foreground/65");
  });
});
