import {
  BuildingOffice2Icon,
  CreditCardIcon,
  DocumentTextIcon,
  HomeIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import {
  AlertBox,
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  FormField,
  Input,
  Label,
  NavGroup,
  NavItem,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTrigger,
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
  SheetTrigger,
  Sidebar,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TagCombobox,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@bmsuisse/ui";

const tagOptions = [
  { value: "fasteners", label: "Fasteners" },
  { value: "power-tools", label: "Power tools" },
  { value: "safety", label: "Safety gear" },
  { value: "adhesives", label: "Adhesives" },
  { value: "electrical", label: "Electrical" },
];

const meta = {
  title: "Foundations/Motion Showcase",
  parameters: { layout: "padded" },
} satisfies Meta;

export default meta;
type Story = StoryObj;

export const InteractivePrimitives: Story = {
  render: () => {
    const [checked, setChecked] = useState(true);
    const [enabled, setEnabled] = useState(false);
    const [selectValue, setSelectValue] = useState("standard");
    const [tags, setTags] = useState<string[]>(["fasteners", "safety"]);
    const [showError, setShowError] = useState(false);
    const [showAlert, setShowAlert] = useState(false);
    const [menuChecked, setMenuChecked] = useState(true);
    const [tab, setTab] = useState("overview");

    return (
      <TooltipProvider delayDuration={150}>
        <div className="mx-auto flex max-w-3xl flex-col gap-6">
          <section className="space-y-3 rounded-lg border p-4">
            <h2 className="font-semibold text-sm">Buttons, Checkboxes & Switches</h2>
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="link">Link action</Button>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={checked} onCheckedChange={(v) => setChecked(v === true)} />
                <span>Include archived items</span>
              </label>
              <div className="flex items-center gap-2">
                <Switch id="motion-switch" checked={enabled} onCheckedChange={setEnabled} />
                <Label htmlFor="motion-switch">Auto-sync prices</Label>
              </div>
              <div className="flex items-center gap-2">
                <Switch id="motion-switch-sm" size="sm" checked={!enabled} onCheckedChange={(v) => setEnabled(!v)} />
                <Label htmlFor="motion-switch-sm">Compact switch</Label>
              </div>
            </div>
          </section>

          <section className="space-y-3 rounded-lg border p-4">
            <h2 className="font-semibold text-sm">Floating Surfaces & Overlays</h2>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-48">
                <Select value={selectValue} onValueChange={setSelectValue}>
                  <SelectTrigger aria-label="Shipping method">
                    <SelectValue placeholder="Choose shipping" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">Standard (2–3 days)</SelectItem>
                    <SelectItem value="express">Express (next day)</SelectItem>
                    <SelectItem value="pickup">Warehouse pickup</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline">Actions menu</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Row actions</DropdownMenuLabel>
                  <DropdownMenuItem>Duplicate quote</DropdownMenuItem>
                  <DropdownMenuCheckboxItem checked={menuChecked} onCheckedChange={setMenuChecked}>
                    Show net prices
                  </DropdownMenuCheckboxItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem danger>Delete</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">Open popover</Button>
                </PopoverTrigger>
                <PopoverContent className="w-64 space-y-2">
                  <p className="font-medium text-sm">Quick note</p>
                  <p className="text-muted-foreground text-xs">Origin-aware 95% to 100% entrance.</p>
                </PopoverContent>
              </Popover>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost">Hover tooltip</Button>
                </TooltipTrigger>
                <TooltipContent>Fast 100 ms tooltip reveal</TooltipContent>
              </Tooltip>

              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Open dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Dialog entrance</DialogTitle>
                    <DialogDescription>Subtle 97% to 100% scale with backdrop fade.</DialogDescription>
                  </DialogHeader>
                  <DialogBody>
                    <p className="text-sm">Body content stays cleanly separated from header and footer.</p>
                  </DialogBody>
                  <DialogFooter>
                    <Button variant="outline">Cancel</Button>
                    <Button>Confirm</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline">Open sheet</Button>
                </SheetTrigger>
                <SheetContent side="right">
                  <SheetHeader>
                    <SheetTitle>Side drawer</SheetTitle>
                    <SheetDescription>200 ms ease-out slide with backdrop fade.</SheetDescription>
                  </SheetHeader>
                  <SheetBody>
                    <p className="text-sm">Drawer content area.</p>
                  </SheetBody>
                  <SheetFooter>
                    <Button>Done</Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
            </div>
          </section>

          <section className="space-y-4 rounded-lg border p-4">
            <h2 className="font-semibold text-sm">Tabs (Standalone vs. inside PageHeader)</h2>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="pricing">Pricing &amp; Conditions</TabsTrigger>
                <TabsTrigger value="history">Audit History</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="pt-2 text-muted-foreground text-sm">
                Overview tab panel content.
              </TabsContent>
              <TabsContent value="pricing" className="pt-2 text-muted-foreground text-sm">
                Pricing rules panel content.
              </TabsContent>
              <TabsContent value="history" className="pt-2 text-muted-foreground text-sm">
                Audit log panel content.
              </TabsContent>
            </Tabs>

            <div className="border-t pt-4">
              <Tabs defaultValue="a">
                <PageHeader
                  title="PageHeader with Tabs"
                  description="Ensures TabsList does not render a duplicate sliding pill inside PageHeader."
                  tabs={
                    <TabsList>
                      <TabsTrigger value="a">Active</TabsTrigger>
                      <TabsTrigger value="b">Archived</TabsTrigger>
                      <TabsTrigger value="c">Drafts</TabsTrigger>
                    </TabsList>
                  }
                />
              </Tabs>
            </div>
          </section>

          <section className="space-y-3 rounded-lg border p-4">
            <h2 className="font-semibold text-sm">TagCombobox, Inline Validation &amp; AlertBox</h2>
            <TagCombobox
              options={tagOptions}
              value={tags}
              onChange={setTags}
              placeholder="Add categories…"
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowError((v) => !v)}>
                {showError ? "Clear error" : "Trigger error"}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowAlert((v) => !v)}>
                {showAlert ? "Hide alert" : "Show alert"}
              </Button>
            </div>
            <FormField
              label="Customer reference"
              error={showError ? "Reference must contain at least 4 characters." : undefined}
              description="Optional internal order reference."
            >
              <Input placeholder="PO-2026-001" />
            </FormField>
            {showAlert && (
              <AlertBox variant="info" title="Changes staged">
                Your filter preferences will apply to all exported reports.
              </AlertBox>
            )}
          </section>
        </div>
      </TooltipProvider>
    );
  },
};

export const SidebarNavigation: Story = {
  render: () => {
    const [collapsed, setCollapsed] = useState(false);
    return (
      <div className="flex h-80 overflow-hidden rounded-lg border">
        <Sidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          header={(c) => <span className="font-semibold text-sm">{c ? "B" : "BMS Suite"}</span>}
        >
          <NavGroup label="Sales">
            <NavItem href="#overview" icon={HomeIcon} label="Overview" active />
            <NavItem href="#quotes" icon={DocumentTextIcon} label="Quotes" />
            <NavItem href="#customers" icon={BuildingOffice2Icon} label="Customers" />
          </NavGroup>
          <NavGroup label="Settings" defaultCollapsed>
            <NavItem href="#team" icon={UsersIcon} label="Team" />
            <NavItem href="#billing" icon={CreditCardIcon} label="Billing" />
          </NavGroup>
        </Sidebar>
        <div className="flex-1 p-4 text-muted-foreground text-sm">Main content area</div>
      </div>
    );
  },
};
