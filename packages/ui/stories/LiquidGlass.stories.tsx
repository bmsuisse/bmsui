import type { Meta, StoryObj } from "@storybook/react-vite";
import { CalendarDaysIcon, HomeIcon, UsersIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useState } from "react";
import {
  ApprovalCard,
  Badge,
  BottomNavigation,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  LiquidGlassOptics,
  NavGroup,
  NavItem,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PromptInput,
  SegmentedControl,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Sidebar,
  Slider,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  ToolCallCard,
} from "@bmsuisse/ui";

// The liquid-glass theme (themes/liquid-glass.css) is activated by `.liquid-glass`
// on <html>, which the toolbar's `glass` global toggles. Every story here starts
// with it on; storybook.css paints the colourful fixed backdrop it needs.
const meta = {
  title: "Themes/Liquid Glass",
  tags: ["!autodocs"],
  parameters: { layout: "fullscreen" },
  globals: { glass: "on" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Busy content behind the glass: coloured shapes plus text, so blur and rim are visible. */
function BehindGlass({ children }: { children?: ReactNode }) {
  return (
    <div className="relative min-h-[560px] overflow-hidden p-8">
      <LiquidGlassOptics />
      <div aria-hidden className="pointer-events-none absolute inset-0 select-none">
        <div className="absolute left-[6%] top-[10%] h-48 w-48 rounded-full bg-rose-500" />
        <div className="absolute right-[8%] top-[6%] h-40 w-72 rotate-12 rounded-3xl bg-amber-400" />
        <div className="absolute bottom-[8%] left-[30%] h-56 w-56 rounded-full bg-emerald-400" />
        <div className="absolute bottom-[14%] right-[10%] h-44 w-44 rotate-45 rounded-2xl bg-fuchsia-500" />
        <div className="absolute left-0 top-[48%] h-6 w-full bg-white/70" />
        <p className="absolute left-8 top-8 text-6xl font-black leading-none tracking-tight text-white/90">
          LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS LIQUID GLASS
        </p>
      </div>
      <div className="relative">{children}</div>
    </div>
  );
}

/** Cards, form controls, buttons, badges and a sidebar panel over the backdrop. */
export const Surfaces: Story = {
  render: () => (
    <BehindGlass>
      <div className="grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-[16rem_1fr]">
        <div className="h-[420px]">
          <Sidebar header={<span className="font-semibold">OneSales</span>}>
            <NavGroup label="Sales">
              <NavItem as="a" label="Customers" active />
              <NavItem as="a" label="Offers" />
              <NavItem as="a" label="Orders" />
            </NavGroup>
          </Sidebar>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Order 4711</CardTitle>
              <CardDescription>Regular tier: translucent and blurred; only --foreground text is guaranteed contrast.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Input placeholder="Search customers" />
              <Textarea placeholder="Notes" rows={3} />
              <div className="flex flex-wrap gap-2">
                <Badge>Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="outline">Outline</Badge>
                <Badge variant="warning">Warning</Badge>
              </div>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button>Default</Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Controls</CardTitle>
              <CardDescription>Tint and rim, no blur of their own.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Input defaultValue="Acme AG" />
              <Input placeholder="Disabled" disabled />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm">Small outline</Button>
                <Button variant="outline" disabled>Disabled</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Delete</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </BehindGlass>
  ),
};

/** Pattern-level boxes: ApprovalCard, ToolCallCard (regular tier), PromptInput (thick), BottomNavigation. */
export const Patterns: Story = {
  render: () => (
    <BehindGlass>
      <div className="flex max-w-xl flex-col gap-4">
        <ApprovalCard
          title="Send email to Anna Muster"
          description="Nothing has been sent yet. Review the exact action below."
          onApprove={() => {}}
          onReject={() => {}}
        />
        <ToolCallCard name="run_query" input={{ sql: "select 1" }} output="1 row" duration={1500} />
        <PromptInput onSubmit={() => {}} placeholder="Ask anything" />
        <BottomNavigation
          aria-label="Main"
          position="static"
          value="home"
          items={[
            { id: "home", label: "Home", icon: HomeIcon },
            { id: "customers", label: "Customers", icon: UsersIcon },
            { id: "calendar", label: "Calendar", icon: CalendarDaysIcon },
          ]}
        />
      </div>
    </BehindGlass>
  ),
};

/** Dialog open on mount: thick tier, scrim overlay, transparent header/footer. */
export const DialogOpen: Story = {
  render: () => (
    <BehindGlass>
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit customer</DialogTitle>
            <DialogDescription>Changes are saved to the customer master data.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Input defaultValue="Acme AG" aria-label="Name" />
            <Input defaultValue="Bahnhofstrasse 1, 8001 Zürich" aria-label="Address" />
            <Textarea placeholder="Internal notes" rows={3} aria-label="Notes" />
          </DialogBody>
          <DialogFooter>
            <Button variant="outline">Cancel</Button>
            <Button>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </BehindGlass>
  ),
};

// Radix portals menus/selects/tooltips to <body> (so they pick up `.liquid-glass`
// from <html>). Each is controlled with a no-op `onOpenChange`: several floating
// layers open at once would otherwise dismiss each other on focus-outside.
const noop = () => {};

/** Select, dropdown menu, popover and tooltip, all rendered open. */
export const Menus: Story = {
  render: () => (
    <BehindGlass>
      <TooltipProvider>
        <div className="grid max-w-4xl grid-cols-2 gap-x-10 gap-y-[17rem] pb-[14rem] pt-4">
          <Select open onOpenChange={noop} defaultValue="open">
            <SelectTrigger className="w-56" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="open">Open</SelectItem>
              <SelectItem value="won">Won</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
            </SelectContent>
          </Select>
          <DropdownMenu open onOpenChange={noop} modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-56">
                Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuLabel>Order 4711</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuItem>Export PDF</DropdownMenuItem>
              <DropdownMenuItem>Archive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Popover open onOpenChange={noop}>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-56">
                Popover
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64" onOpenAutoFocus={(e) => e.preventDefault()}>
              <p className="text-sm font-medium">Delivery</p>
              <p className="mt-1 text-sm text-muted-foreground">Ships within 2 working days from the Zürich warehouse.</p>
            </PopoverContent>
          </Popover>
          <Tooltip open>
            <TooltipTrigger asChild>
              <Button variant="outline" className="w-56">
                Tooltip
              </Button>
            </TooltipTrigger>
            <TooltipContent>Copy order number</TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    </BehindGlass>
  ),
};

/** Right-hand sheet open on mount: edge-attached, thick tier, scrim overlay. */
export const SheetOpen: Story = {
  render: () => (
    <BehindGlass>
      <Sheet defaultOpen>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow down the result list.</SheetDescription>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-3">
            <Input placeholder="Supplier" aria-label="Supplier" />
            <Input placeholder="Article number" aria-label="Article number" />
          </SheetBody>
          <SheetFooter>
            <Button variant="outline">Reset</Button>
            <Button>Apply</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </BehindGlass>
  ),
};

function GlassControlsShowcase() {
  const [range, setRange] = useState("week");
  const [sliderVal, setSliderVal] = useState([62]);
  const [dualVal, setDualVal] = useState([24, 78]);
  const [notifications, setNotifications] = useState(true);
  const [autoSave, setAutoSave] = useState(false);

  return (
    <BehindGlass>
      <div className="grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Glass Lens Controls</CardTitle>
            <CardDescription>
              Switch, Slider, SegmentedControl and pill Tabs adapt to liquid glass with recessed wells and glossy thumbs.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SegmentedControl
                aria-label="Period"
                value={range}
                onValueChange={setRange}
                options={[
                  { value: "day", label: "Day" },
                  { value: "week", label: "Week" },
                  { value: "month", label: "Month" },
                ]}
              />
              <Tabs defaultValue="overview" variant="pill">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm">
                <span>Refraction intensity</span>
                <span className="tabular-nums text-muted-foreground">{sliderVal[0]}%</span>
              </div>
              <Slider value={sliderVal} onValueChange={setSliderVal} thumbLabels="Intensity" />
              <Slider value={dualVal} onValueChange={setDualVal} thumbLabels={["Min", "Max"]} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-2.5 text-sm">
                <Switch checked={notifications} onCheckedChange={setNotifications} />
                <span>Notifications</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm">
                <Switch checked={autoSave} onCheckedChange={setAutoSave} />
                <span>Auto-save</span>
              </label>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-5">
          <Card data-glass="clear">
            <CardHeader>
              <CardTitle>Clear Tier (data-glass=&quot;clear&quot;)</CardTitle>
              <CardDescription className="text-foreground/85">
                Crisper 8 px blur + diagonal specular rim for decorative hero panes.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex flex-wrap gap-2">
              <Button>Primary</Button>
              <Button variant="destructive">Delete</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
            </CardFooter>
          </Card>

          <Card data-glass="tinted" className="bg-sky-600/85 text-white">
            <CardHeader>
              <CardTitle>Tinted Glass (data-glass=&quot;tinted&quot;)</CardTitle>
              <CardDescription className="text-white/85">
                Semantic accent fill with top specular gloss and bevel highlight.
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="destructive">Error</Badge>
            </CardFooter>
          </Card>
        </div>
      </div>
    </BehindGlass>
  );
}

/** Glass lens controls (Switch, Slider, SegmentedControl, pill Tabs) plus clear and tinted tiers. */
export const Controls: Story = {
  render: () => <GlassControlsShowcase />,
};
