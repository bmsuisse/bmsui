import {
  Avatar,
  AvatarGroup,
  CircularProgress,
  CollapsibleSection,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Kbd,
  KeyCombo,
  MetadataList,
  ProgressBar,
  ShortcutSheet,
  StatusDot,
  Timestamp,
} from "@bmsuisse/ui";
import {
  AiButton,
  AiExplainButton,
  AlertBox,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Combobox,
  ConfirmDialog,
  DateInput,
  DateRangePicker,
  Calendar,
  NumberInput,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  SegmentedControl,
  RadioGroup,
  RadioGroupItem,
  RadioList,
  Slider,
  RangeSlider,
  FileInput,
  EmptyState,
  FilteredEmptyState,
  Toaster,
  toast,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DonutChart,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  FormField,
  FormModal,
  Input,
  KpiCard,
  Label,
  AsyncBoundary,
  ErrorState,
  InlineError,
  LoadingState,
  LoadingOverlay,
  LoadingSpinner,
  Modal,
  NavGroup,
  NavItem,
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
  QuestionDialog,
  ResponsivePanel,
  ScrollArea,
  SearchBar,
  SearchPanel,
  SearchTrigger,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Sidebar,
  SidebarNav,
  Skeleton,
  Sparkline,
  StatusBadge,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TagCombobox,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  VoiceInputButton,
  VoiceTranscript,
  cn,
  useMediaQuery,
  useSidebarCollapsed,
} from "@bmsuisse/ui";
import {
  AtSymbolIcon,
  BookOpenIcon,
  ClipboardDocumentIcon,
  EyeIcon,
  EyeSlashIcon,
  ListBulletIcon,
  TableCellsIcon,
  ViewColumnsIcon,
  ClipboardDocumentCheckIcon,
  Cog6ToothIcon,
  CurrencyDollarIcon,
  FunnelIcon,
  InboxIcon,
  InformationCircleIcon,
  MagnifyingGlassIcon,
  ReceiptPercentIcon,
  ShoppingCartIcon,
  SparklesIcon,
  Squares2X2Icon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import type { ReactElement } from "react";
import {
  CommandPaletteDemo,
  PageHeaderDemo,
  PaginationDemo,
  SplitPaneDemo,
  TablePageDemo,
  ToolbarDemo,
} from "./LayoutDemos";
import { useEffect, useState } from "react";

function Section({ title, children }: { title: string; children: ReactElement }): ReactElement {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="flex flex-wrap items-start gap-4">{children}</div>
    </section>
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Module-level, not recomputed on every App render (App holds ~10 unrelated
// pieces of demo state, any of which re-renders it).
const TALL_MODAL_LINES = Array.from({ length: 20 }, (_, i) => i + 1);
const TALL_FORM_FIELDS = [
  "Name",
  "Customer",
  "Supplier",
  "Valid from",
  "Valid to",
  "Threshold",
  "Bonus %",
  "Unit",
  "Comment",
  "Reference",
  "Contact",
  "Notes",
];

const ALL_SUPPLIERS = [
  { value: "00611", label: "00611 RIGIPS AG" },
  { value: "01952", label: "01952 SWISSPOR ROMANDIE SA" },
  { value: "00008817", label: "00008817 Sika Schweiz AG – VE PCI" },
  { value: "00010381", label: "00010381 Swisspor AG" },
  { value: "00010050", label: "00010050 Stanley Works (Europe) GmbH" },
  { value: "00009925", label: "00009925 Creabeton AG" },
];

export function App(): ReactElement {
  // Mirrors packages/datagrid/demo's own dark-mode convention: toggle the
  // `dark` class on <html>, since globals.css's token overrides are scoped
  // to `html.dark` (see its `@custom-variant dark (&:is(.dark *))` comment)
  // — toggling a class on a wrapping <div> instead flips `dark:`-prefixed
  // utility classes but never the CSS-variable-driven tokens (bg-background,
  // text-foreground, etc.), which is most of what this demo actually uses.
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));

  function toggleDarkMode(): void {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  }

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [tallModalOpen, setTallModalOpen] = useState(false);
  const [tallFormOpen, setTallFormOpen] = useState(false);
  const [responsivePanelOpen, setResponsivePanelOpen] = useState(false);
  const [responsivePanelSize, setResponsivePanelSize] = useState<"sm" | "md" | "lg" | "xl">("lg");
  const [resizablePanelOpen, setResizablePanelOpen] = useState(false);
  const [wizardPanelOpen, setWizardPanelOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [customerName, setCustomerName] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [country, setCountry] = useState<string | null>("ch");
  const [gridCountry, setGridCountry] = useState<string | null>(null);
  const [gridTeamMembers, setGridTeamMembers] = useState<string[]>([]);
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>(["red", "blue"]);
  const [tagTeamMembers, setTagTeamMembers] = useState<string[]>(["alice"]);
  const [suppliers, setSuppliers] = useState<string[]>(["00611", "01952"]);
  const [supplierSearch, setSupplierSearch] = useState("");
  const [supplierResults, setSupplierResults] = useState<{ value: string; label: string }[]>([]);
  const [supplierSearchLoading, setSupplierSearchLoading] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [syncAction, setSyncAction] = useState<"ignore" | "create" | "update">("create");
  const [syncActionSmall, setSyncActionSmall] = useState<"ignore" | "create" | "update">("update");

  // Simulates a real server-driven search (debounced fetch + loading state) —
  // TagCombobox's onSearchChange doesn't debounce or fetch itself, that's the
  // caller's job, same contract as Combobox's own onSearchChange. Holds only
  // the raw search matches, deliberately not merged with the currently
  // selected suppliers here -- see `supplierOptions` below for why.
  useEffect(() => {
    if (supplierSearch.trim().length < 2) {
      setSupplierResults([]);
      setSupplierSearchLoading(false);
      return;
    }
    setSupplierSearchLoading(true);
    const timeout = setTimeout(() => {
      const term = supplierSearch.trim().toLowerCase();
      setSupplierResults(ALL_SUPPLIERS.filter((s) => s.label.toLowerCase().includes(term)));
      setSupplierSearchLoading(false);
    }, 400);
    return () => clearTimeout(timeout);
  }, [supplierSearch]);

  // Merging the currently-selected suppliers back in happens here, outside the
  // debounced effect above, specifically so it stays in sync with `suppliers`
  // on every render -- e.g. removing a chip immediately drops it from `options`
  // too, rather than waiting for the next keystroke to re-run that effect.
  const supplierOptions = ALL_SUPPLIERS.filter((s) => suppliers.includes(s.value)).concat(
    supplierResults.filter((s) => !suppliers.includes(s.value)),
  );

  return (
    <div>
      <div className="min-h-screen bg-background p-8 text-foreground">
        <div className="mx-auto flex max-w-3xl flex-col gap-10">
          <header className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">@bmsuisse/ui</h1>
              <p className="text-sm text-muted-foreground">Shared primitives — visual QA demo</p>
              <a className="text-sm underline underline-offset-4" href="brand-motion">Explore brand motion</a>
            </div>
            <Button variant="outline" data-testid="dark-mode-toggle" onClick={toggleDarkMode}>
              {dark ? "Light mode" : "Dark mode"}
            </Button>
          </header>

          <main className="flex flex-col gap-10">
          <Section title="Buttons">
            <>
              <Button>Default</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button size="sm">Small</Button>
              <Button disabled>Disabled</Button>
            </>
          </Section>

          <Section title="Badges">
            <>
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="destructive">Destructive</Badge>
              <Badge variant="outline">Outline</Badge>
            </>
          </Section>

          <Section title="Form fields">
            <div className="flex w-full max-w-sm flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" placeholder="Jane Doe" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" placeholder="Anything else?" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="role">Role</Label>
                <Select defaultValue="admin">
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="editor">Editor</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Section>

          <Section title="Card">
            <Card className="w-full max-w-sm">
              <CardHeader>
                <CardTitle>Monthly revenue</CardTitle>
                <CardDescription>Compared to last month</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold">CHF 42,300</p>
              </CardContent>
              <CardFooter>
                <Button size="sm">View details</Button>
              </CardFooter>
            </Card>
          </Section>

          <Section title="Dialog">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Open dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete customer?</DialogTitle>
                  <DialogDescription>This action cannot be undone.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline">Cancel</Button>
                  <Button variant="destructive">Delete</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </Section>

          <Section title="Popover">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">Open popover</Button>
              </PopoverTrigger>
              <PopoverContent>
                <p className="text-sm">Popover content goes here.</p>
              </PopoverContent>
            </Popover>
          </Section>

          <Section title="Popover (anchored)">
            <Popover>
              <PopoverAnchor asChild>
                <span className="rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
                  Anchor element — the popover aligns to this box, not the trigger
                </span>
              </PopoverAnchor>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  Open anchored
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 text-sm">
                Positioned against the dashed anchor above.
              </PopoverContent>
            </Popover>
          </Section>

          <Section title="Skeleton">
            <div className="flex w-full max-w-sm flex-col gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-20 w-full" />
            </div>
          </Section>

          <Section title="Loading & error states">
            <div className="grid w-full gap-4 md:grid-cols-2" data-testid="status-demo">
              <div className="rounded-md border p-3">
                <p className="mb-2 text-xs font-semibold text-muted-foreground">LoadingState (skeleton)</p>
                <LoadingState delayMs={0} />
              </div>
              <div className="rounded-md border p-3">
                <p className="mb-2 text-xs font-semibold text-muted-foreground">ErrorState (block)</p>
                <ErrorState
                  error={{ title: "Couldn't load customers", message: "The server did not respond in time.", details: "GET /api/customers → 504 Gateway Timeout" }}
                  onRetry={() => {}}
                />
              </div>
              <div className="rounded-md border p-3">
                <p className="mb-2 text-xs font-semibold text-muted-foreground">ErrorState (compact)</p>
                <ErrorState variant="compact" error={new Error("Network request failed")} onRetry={() => {}} />
              </div>
              <div className="flex flex-col gap-3 rounded-md border p-3">
                <p className="text-xs font-semibold text-muted-foreground">Refetch / stale data (AsyncBoundary)</p>
                <AsyncBoundary loading hasData>
                  <p className="text-sm">Existing data stays visible while refreshing.</p>
                </AsyncBoundary>
                <AsyncBoundary error="Couldn't refresh" onRetry={() => {}} hasData>
                  <p className="text-sm">Stale data under an error banner.</p>
                </AsyncBoundary>
                <InlineError error="Search failed" onRetry={() => {}} />
              </div>
            </div>
          </Section>

          <Section title="Modal / ConfirmDialog / FormModal">
            <>
              <Button variant="outline" onClick={() => setModalOpen(true)}>
                Open Modal
              </Button>
              <Modal
                open={modalOpen}
                onOpenChange={setModalOpen}
                title="Order #4821"
                description="Placed 2026-08-10"
                footer={<Button onClick={() => setModalOpen(false)}>Close</Button>}
              >
                <p className="text-sm">Plain structural wrapper — header, body, optional footer.</p>
              </Modal>

              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                Delete customer…
              </Button>
              <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Delete customer?"
                description="This action cannot be undone."
                variant="destructive"
                confirmLabel="Delete"
                onConfirm={() => sleep(800)}
              />

              <Button variant="outline" onClick={() => setQuestionOpen(true)}>
                Close tab…
              </Button>
              <QuestionDialog
                open={questionOpen}
                onOpenChange={setQuestionOpen}
                title="Save changes before closing?"
                description="Your edits haven't been saved yet."
                actions={[
                  { label: "Don't Save", variant: "outline", onClick: () => sleep(400) },
                  { label: "Save", onClick: () => sleep(800) },
                ]}
              />

              <Button variant="outline" onClick={() => setFormModalOpen(true)}>
                Edit customer…
              </Button>
              <FormModal
                open={formModalOpen}
                onOpenChange={setFormModalOpen}
                title="Edit customer"
                submitLabel="Save changes"
                onSubmit={async () => {
                  if (!customerName.trim()) {
                    setFieldError("Name is required");
                    return;
                  }
                  setFieldError(undefined);
                  await sleep(800);
                  setFormModalOpen(false);
                }}
              >
                <FormField label="Name" required error={fieldError}>
                  <Input
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Jane Doe"
                  />
                </FormField>
              </FormModal>

              <Button
                variant="outline"
                className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left"
                onClick={() => setTallModalOpen(true)}
              >
                Open tall modal (fixed header/footer, scrolling body)
              </Button>
              <Modal
                open={tallModalOpen}
                onOpenChange={setTallModalOpen}
                title="Tall modal demo"
                description="Scroll the body -- the title and Close button stay put; only the body has a scrollbar."
                footer={<Button onClick={() => setTallModalOpen(false)}>Close</Button>}
              >
                <div className="space-y-4">
                  {TALL_MODAL_LINES.map((n) => (
                    <p key={n} className="text-sm">
                      Line {n} of tall body content, forcing DialogBody's own
                      overflow-y-auto to scroll.
                    </p>
                  ))}
                </div>
              </Modal>

              <Button
                variant="outline"
                className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left"
                onClick={() => setTallFormOpen(true)}
              >
                Open tall form (opaque footer over scrolled fields)
              </Button>
              <FormModal
                open={tallFormOpen}
                onOpenChange={setTallFormOpen}
                title="Tall form demo"
                submitLabel="Create"
                onSubmit={() => setTallFormOpen(false)}
              >
                <div className="space-y-4">
                  {TALL_FORM_FIELDS.map((label) => (
                    <FormField key={label} label={label}>
                      <Input placeholder={label} />
                    </FormField>
                  ))}
                </div>
              </FormModal>
            </>
          </Section>

          <Section title="ResponsivePanel">
            <>
              <div className="flex flex-wrap gap-2">
                {(["sm", "md", "lg", "xl"] as const).map((size) => (
                  <Button
                    key={size}
                    variant="outline"
                    onClick={() => {
                      setResponsivePanelSize(size);
                      setResponsivePanelOpen(true);
                    }}
                  >
                    Open ({size})
                  </Button>
                ))}
              </div>
              <ResponsivePanel
                open={responsivePanelOpen}
                onOpenChange={setResponsivePanelOpen}
                title="New note"
                description={`size="${responsivePanelSize}" — wider dialog on desktop, taller drawer on mobile.`}
                size={responsivePanelSize}
                footer={<Button onClick={() => setResponsivePanelOpen(false)}>Close</Button>}
              >
                <div className="flex flex-col gap-3 text-sm">
                  <p>
                    Resize the window (or open dev tools' device toolbar) below 1024px to see it
                    switch from a centered dialog to a native drawer.
                  </p>
                  {Array.from({ length: 10 }, (_, i) => (
                    <p key={i}>
                      Filler paragraph {i + 1} — long enough content to show the size prop's
                      height cap on mobile once it starts scrolling instead of growing forever.
                    </p>
                  ))}
                </div>
              </ResponsivePanel>

              <div className="mt-3">
                <Button
                  variant="outline"
                  className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left"
                  onClick={() => setResizablePanelOpen(true)}
                >
                  Open resizable, draggable, locked-outside-click panel
                </Button>
              </div>
              <ResponsivePanel
                open={resizablePanelOpen}
                onOpenChange={setResizablePanelOpen}
                title="Resizable panel"
                description="Drag any corner (desktop) or the top handle (mobile drawer) to resize, or drag this header to move the panel. Clicking outside won't close this one — use the X."
                resizable
                draggable
                closeOnOutsideClick={false}
                footer={<Button onClick={() => setResizablePanelOpen(false)}>OK</Button>}
              >
                <p className="text-sm">Try dragging a corner/handle, dragging the header, and clicking the overlay.</p>
              </ResponsivePanel>

              <div className="mt-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setWizardStep(0);
                    setWizardPanelOpen(true);
                  }}
                >
                  Open wizard (Previous/Next footer)
                </Button>
              </div>
              <ResponsivePanel
                open={wizardPanelOpen}
                onOpenChange={setWizardPanelOpen}
                title={`Step ${wizardStep + 1} of 3`}
                footer={
                  <div className="flex w-full justify-between">
                    <Button
                      variant="outline"
                      disabled={wizardStep === 0}
                      onClick={() => setWizardStep((s) => s - 1)}
                    >
                      Previous
                    </Button>
                    {wizardStep < 2 ? (
                      <Button onClick={() => setWizardStep((s) => s + 1)}>Next</Button>
                    ) : (
                      <Button onClick={() => setWizardPanelOpen(false)}>Done</Button>
                    )}
                  </div>
                }
              >
                <p className="text-sm">
                  Wrapping Previous/Next in a single `flex w-full justify-between` div pins them
                  to opposite corners instead of both landing on the right.
                </p>
              </ResponsivePanel>
            </>
          </Section>

          <Section title="AlertBox">
            <div className="flex w-full flex-col gap-3">
              <AlertBox variant="error" title="Something went wrong">
                Could not save the customer. Please try again.
              </AlertBox>
              <AlertBox variant="warning" title="Heads up">
                This offer expires in 3 days.
              </AlertBox>
              <AlertBox variant="info">New filters are available in the sidebar.</AlertBox>
              <AlertBox variant="success" title="Saved">
                Your changes have been saved.
              </AlertBox>
            </div>
          </Section>

          <Section title="StatusBadge">
            <>
              <StatusBadge status="approved" />
              <StatusBadge status="pending" />
              <StatusBadge status="rejected" />
              <StatusBadge status="archived" />
              <StatusBadge status="new" />
              <StatusBadge status="custom_status" toneMap={{ custom_status: "info" }} />
            </>
          </Section>

          <Section title="ButtonGroup">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label>Default size</Label>
                <ButtonGroup
                  options={[
                    { value: "ignore", label: "Ignore" },
                    { value: "create", label: "Create" },
                    { value: "update", label: "Update" },
                  ]}
                  value={syncAction}
                  onValueChange={setSyncAction}
                  aria-label="Contact sync action"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Small, disabled</Label>
                <ButtonGroup
                  size="sm"
                  options={[
                    { value: "ignore", label: "Ignore" },
                    { value: "create", label: "Create" },
                    { value: "update", label: "Update" },
                  ]}
                  value={syncActionSmall}
                  onValueChange={setSyncActionSmall}
                  disabled
                  aria-label="Contact sync action (disabled)"
                />
              </div>
            </div>
          </Section>

          <Section title="DropdownMenu">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Actions</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Order #4821</DropdownMenuLabel>
                <DropdownMenuItem>Edit</DropdownMenuItem>
                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                <DropdownMenuCheckboxItem checked={showArchived} onCheckedChange={setShowArchived}>
                  Show archived
                </DropdownMenuCheckboxItem>
                <DropdownMenuGroup>
                  <DropdownMenuItem>
                    Copy link
                    <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger>Move to…</DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent>
                      <DropdownMenuRadioGroup
                        value={syncAction}
                        onValueChange={(value) => setSyncAction(value as typeof syncAction)}
                      >
                        <DropdownMenuRadioItem value="ignore">Backlog</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="create">In progress</DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="update">Done</DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>
                <DropdownMenuSeparator />
                <DropdownMenuItem danger>Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </Section>

          <Section title="Combobox (autocomplete)">
            <div className="w-64">
              <label htmlFor="demo-country-combobox" className="sr-only">Select a country</label>
              <Combobox
                id="demo-country-combobox"
                options={[
                  { value: "ch", label: "Switzerland" },
                  { value: "de", label: "Germany" },
                  { value: "fr", label: "France" },
                  { value: "it", label: "Italy" },
                  { value: "at", label: "Austria" },
                  { value: "us", label: "United States", disabled: true },
                ]}
                value={country}
                onChange={setCountry}
                placeholder="Select a country"
                searchPlaceholder="Search countries…"
              />
            </div>
          </Section>

          <Section title="Combobox (grouped, multi-select)">
            <div className="w-64">
              <label htmlFor="demo-team-combobox" className="sr-only">Select team members</label>
              <Combobox
                id="demo-team-combobox"
                multiple
                options={[
                  { value: "alice", label: "Alice", group: "team-a" },
                  { value: "andrew", label: "Andrew", group: "team-a" },
                  { value: "amy", label: "Amy", group: "team-a" },
                  { value: "bob", label: "Bob", group: "team-a" },
                  { value: "bella", label: "Bella", group: "team-a" },
                  { value: "carol", label: "Carol", group: "team-b" },
                  { value: "cyrus", label: "Cyrus", group: "team-b" },
                  { value: "cindy", label: "Cindy", group: "team-b" },
                  { value: "dave", label: "Dave", group: "team-b" },
                  { value: "diana", label: "Diana", group: "team-b" },
                  { value: "frank", label: "Frank", group: "team-c" },
                  { value: "fiona", label: "Fiona", group: "team-c" },
                  { value: "george", label: "George", group: "team-c" },
                  { value: "eve", label: "Eve" },
                ]}
                groupLabels={{ "team-a": "Team A", "team-b": "Team B", "team-c": "Team C" }}
                value={teamMembers}
                onChange={setTeamMembers}
                placeholder="Select team members"
                searchPlaceholder="Search…"
              />
            </div>
          </Section>

          <Section title="Combobox (grid columns)">
            <div className="w-64">
              <label htmlFor="demo-employee-grid-combobox" className="sr-only">Select an employee</label>
              <Combobox
                id="demo-employee-grid-combobox"
                data-testid="employee-grid-combobox"
                columns={[
                  { key: "label", header: "Name" },
                  { key: "role", header: "Role" },
                  { key: "location", header: "Location" },
                ]}
                options={[
                  { value: "e1", label: "Alice Meier", data: { role: "Engineer", location: "Zurich" } },
                  { value: "e2", label: "Bruno Keller", data: { role: "Designer", location: "Bern" } },
                  { value: "e3", label: "Chiara Rossi", data: { role: "Product Manager", location: "Lugano" } },
                  { value: "e4", label: "David Wyss", data: { role: "Engineer", location: "Basel" } },
                ]}
                value={gridCountry}
                onChange={setGridCountry}
                placeholder="Select an employee"
                searchPlaceholder="Search employees…"
              />
            </div>
          </Section>

          <Section title="Combobox (grid columns, long cells)">
            <div className="w-64">
              <label htmlFor="demo-long-grid-combobox" className="sr-only">Select a template</label>
              <Combobox
                id="demo-long-grid-combobox"
                data-testid="long-grid-combobox"
                columns={[
                  { key: "label", header: "Name" },
                  { key: "channel", header: "Channel" },
                  { key: "groups", header: "Product groups" },
                ]}
                options={[
                  {
                    value: "t1",
                    label: "Annual turnover bonus — hardware and fasteners, all distribution channels",
                    data: {
                      channel: "Wholesale",
                      groups: "Fasteners, Tools, Machines, Workwear, Safety equipment, Chemicals, Electrical, Plumbing",
                    },
                  },
                  { value: "t2", label: "Growth bonus", data: { channel: "Retail", groups: "Tools" } },
                  {
                    value: "t3",
                    label: "Volume rebate (staggered)",
                    data: { channel: "Wholesale", groups: "Fasteners, Tools, Machines, Workwear, Safety equipment" },
                  },
                ]}
                value={gridCountry}
                onChange={setGridCountry}
                placeholder="Select a template"
                searchPlaceholder="Search…"
              />
            </div>
          </Section>

          <Section title="TagCombobox (grid columns)">
            <div className="w-80">
              <TagCombobox
                data-testid="employee-grid-tag-combobox"
                columns={[
                  { key: "label", header: "Name" },
                  { key: "role", header: "Role" },
                  { key: "location", header: "Location" },
                ]}
                options={[
                  { value: "e1", label: "Alice Meier", data: { role: "Engineer", location: "Zurich" } },
                  { value: "e2", label: "Bruno Keller", data: { role: "Designer", location: "Bern" } },
                  { value: "e3", label: "Chiara Rossi", data: { role: "Product Manager", location: "Lugano" } },
                  { value: "e4", label: "David Wyss", data: { role: "Engineer", location: "Basel" } },
                ]}
                value={gridTeamMembers}
                onChange={setGridTeamMembers}
                placeholder="Select employees"
              />
            </div>
          </Section>

          <Section title="TagCombobox (client-side filter)">
            <div className="w-80">
              <TagCombobox
                options={[
                  { value: "red", label: "Red" },
                  { value: "blue", label: "Blue" },
                  { value: "green", label: "Green" },
                  { value: "yellow", label: "Yellow" },
                  { value: "purple", label: "Purple" },
                ]}
                value={colors}
                onChange={setColors}
                placeholder="Select colors"
              />
            </div>
          </Section>

          <Section title="TagCombobox (server-driven search)">
            <div className="w-80">
              <TagCombobox
                data-testid="supplier-tag-combobox"
                options={supplierOptions}
                value={suppliers}
                onChange={setSuppliers}
                onSearchChange={setSupplierSearch}
                loading={supplierSearchLoading}
                placeholder="Search suppliers…"
                emptyMessage={supplierSearch.trim().length < 2 ? "Type to search…" : "No matches."}
              />
            </div>
          </Section>

          <Section title="TagCombobox (grouped)">
            <div className="w-80">
              <TagCombobox
                options={[
                  { value: "alice", label: "Alice", group: "team-a" },
                  { value: "andrew", label: "Andrew", group: "team-a" },
                  { value: "amy", label: "Amy", group: "team-a" },
                  { value: "carol", label: "Carol", group: "team-b" },
                  { value: "cyrus", label: "Cyrus", group: "team-b" },
                  { value: "eve", label: "Eve" },
                ]}
                groupLabels={{ "team-a": "Team A", "team-b": "Team B" }}
                value={tagTeamMembers}
                onChange={setTagTeamMembers}
                placeholder="Select team members"
              />
            </div>
          </Section>

          <Section title="LoadingSpinner">
            <>
              <LoadingSpinner size="sm" />
              <LoadingSpinner label="Loading…" />
              <LoadingSpinner size="lg" label="Saving…" />
              <div className="w-full max-w-sm rounded-md border">
                <LoadingOverlay label="Fetching orders…" />
              </div>
            </>
          </Section>

          <Section title="Button variants (secondary / link) & sizes">
            <>
              <Button variant="secondary">Secondary</Button>
              <Button variant="link">Link</Button>
              <Button size="xs">XS</Button>
              <Button size="lg">Large</Button>
              <Button size="icon-xs" aria-label="Icon xs">
                +
              </Button>
              <Button size="icon-lg" aria-label="Icon lg">
                +
              </Button>
            </>
          </Section>

          <Section title="Sheet">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline">Open sheet</Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Order details</SheetTitle>
                  <SheetDescription>Slides in from the right by default.</SheetDescription>
                </SheetHeader>
                <SheetBody>
                  <p className="text-sm">Sheet body content goes here.</p>
                </SheetBody>
                <SheetFooter>
                  <SheetClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button>Save</Button>
                  </SheetClose>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </Section>

          <Section title="Tooltip">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline">Hover me</Button>
                </TooltipTrigger>
                <TooltipContent>Helpful context goes here.</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </Section>

          <Section title="Sidebar / NavGroup / NavItem">
            <SidebarDemo />
          </Section>

          <Section title="EmptyState / FilteredEmptyState">
            <EmptyStateDemo />
          </Section>

          <Section title="Toast">
            <ToastDemo />
          </Section>

          <Section title="MetadataList">
            <MetadataListDemo />
          </Section>

          <Section title="ProgressBar / CircularProgress">
            <ProgressDemo />
          </Section>

          <Section title="Timestamp">
            <TimestampDemo />
          </Section>

          <Section title="Kbd / KeyCombo / ShortcutSheet">
            <KbdDemo />
          </Section>

          <Section title="Avatar / AvatarGroup">
            <AvatarDemo />
          </Section>

          <Section title="CollapsibleSection">
            <CollapsibleSectionDemo />
          </Section>

          <Section title="HoverCard">
            <HoverCardDemo />
          </Section>

          <Section title="StatusDot">
            <StatusDotDemo />
          </Section>

          <Section title="DateInput">
            <DateInputDemo />
          </Section>

          <Section title="PageHeader / Breadcrumbs">
            <PageHeaderDemo />
          </Section>

          <Section title="TablePage / TableShell / TableToolbar">
            <TablePageDemo />
          </Section>

          <Section title="Pagination">
            <PaginationDemo />
          </Section>

          <Section title="CommandPalette">
            <CommandPaletteDemo />
          </Section>

          <Section title="SplitPane">
            <SplitPaneDemo />
          </Section>

          <Section title="Toolbar">
            <ToolbarDemo />
          </Section>

          <Section title="NumberInput">
            <NumberInputDemo />
          </Section>

          <Section title="Calendar / DateInput calendar / DateRangePicker">
            <CalendarDemo />
          </Section>

          <Section title="SegmentedControl">
            <SegmentedControlDemo />
          </Section>

          <Section title="RadioGroup / RadioList">
            <RadioDemo />
          </Section>

          <Section title="InputGroup">
            <InputGroupDemo />
          </Section>

          <Section title="Slider / RangeSlider">
            <SliderDemo />
          </Section>

          <Section title="FileInput">
            <FileInputDemo />
          </Section>

          <Section title="Stepper">
            <StepperDemo />
          </Section>

          <Section title="KpiCard">
            <KpiCardDemo />
          </Section>

          <Section title="SearchBar / SearchPanel / SearchTrigger">
            <SearchDemo />
          </Section>

          <Section title="AI actions">
            <AiActionsDemo />
          </Section>

          <Section title="Voice input & transcript">
            <VoiceDemo />
          </Section>

          <Section title="Checkbox / Switch">
            <CheckboxSwitchDemo />
          </Section>

          <Section title="Tabs">
            <Tabs defaultValue="overview" className="w-full max-w-md">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="pt-3 text-sm text-muted-foreground">
                Summary of the selected order.
              </TabsContent>
              <TabsContent value="activity" className="pt-3 text-sm text-muted-foreground">
                Who changed what, and when.
              </TabsContent>
              <TabsContent value="settings" className="pt-3 text-sm text-muted-foreground">
                Per-order preferences.
              </TabsContent>
            </Tabs>
          </Section>

          <Section title="Table">
            <Table>
              <TableCaption>Recent orders</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>#4821</TableCell>
                  <TableCell>Rigips AG</TableCell>
                  <TableCell className="text-right">CHF 1'240</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>#4822</TableCell>
                  <TableCell>Swisspor AG</TableCell>
                  <TableCell className="text-right">CHF 880</TableCell>
                </TableRow>
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2}>Total</TableCell>
                  <TableCell className="text-right">CHF 2'120</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </Section>

          <Section title="Separator / ScrollArea">
            <div className="flex w-full max-w-md flex-col gap-3">
              <div className="flex h-5 items-center gap-3 text-sm">
                <span>Docs</span>
                <Separator orientation="vertical" />
                <span>Source</span>
                <Separator orientation="vertical" />
                <span>Issues</span>
              </div>
              <Separator />
              <ScrollArea className="h-32 rounded-md border border-border p-3">
                <ul className="flex flex-col gap-2 text-sm">
                  {ALL_SUPPLIERS.concat(ALL_SUPPLIERS).map((supplier, index) => (
                    <li key={`${supplier.value}-${index}`} className={cn(index === 0 && "font-medium")}>
                      {supplier.label}
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            </div>
          </Section>

          <Section title="Select (grouped)">
            <div className="w-64">
              <Select value={country ?? undefined} onValueChange={setCountry}>
                <SelectTrigger aria-label="Pick a country">
                  <SelectValue placeholder="Pick a country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="ch">Switzerland</SelectItem>
                    <SelectItem value="at">Austria</SelectItem>
                  </SelectGroup>
                  <SelectGroup>
                    <SelectItem value="fr">France</SelectItem>
                    <SelectItem value="it">Italy</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </Section>

          <Section title="Sparkline / DonutChart (standalone)">
            <div className="flex flex-wrap items-center gap-8">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Sparkline</span>
                <Sparkline data={[4, 9, 6, 12, 10, 16, 14, 21]} color="#8b5cf6" />
              </div>
              <DonutChart
                data={[
                  { label: "Open", value: 42 },
                  { label: "In progress", value: 23 },
                  { label: "Done", value: 35 },
                ]}
                centerValue="100"
                centerLabel="orders"
              />
            </div>
          </Section>

          <Section title="SidebarNav (standalone) / useSidebarCollapsed / useMediaQuery">
            <SidebarNavDemo />
          </Section>
          </main>
        </div>
      </div>
    </div>
  );
}

function SearchDemo(): ReactElement {
  const [barQuery, setBarQuery] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelQuery, setPanelQuery] = useState("");
  const [mode, setMode] = useState("search");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          SearchBar — an always-visible pill input, e.g. filtering a table.
        </p>
        <SearchBar value={barQuery} onChange={setBarQuery} placeholder="Search customers…" className="max-w-md" />
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          SearchTrigger — an icon-only header button that opens a search overlay (here, a SearchPanel).
        </p>
        <div className="relative inline-block">
          <SearchTrigger onClick={() => setPanelOpen((v) => !v)} />
          {panelOpen && (
            <div className="absolute top-full left-0 z-10 mt-2 w-[420px]">
              <SearchPanel
                value={panelQuery}
                onChange={setPanelQuery}
                placeholder="Customers, visits, places…"
                shortcutHint="⌘K"
                trailingSlot={
                  <button type="button" className="text-muted-foreground hover:text-foreground" aria-label="Voice search">
                    <MagnifyingGlassIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                }
                modes={[
                  { key: "search", label: "Search", icon: MagnifyingGlassIcon },
                  { key: "ask", label: "Ask AI", icon: SparklesIcon },
                ]}
                activeMode={mode}
                onModeChange={setMode}
                expanded
              />
              <div className="rounded-b-2xl border border-t-0 border-border bg-card px-4 py-5 text-center text-[12px] text-muted-foreground shadow-sm">
                Results go here — SearchPanel owns none of this, just the input chrome above.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCardDemo(): ReactElement {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-3">
        <KpiCard
          label="Revenue"
          value="1.2M"
          variant="hero"
          icon={CurrencyDollarIcon}
          badge={{ text: "+12%", positive: true }}
          sub="vs. 1.07M last year"
          progress={72}
          progressLabel="72% of target"
          sparkline={[4, 6, 5, 8, 7, 9, 11, 10, 13]}
        />
        <div className="min-w-[200px] flex-1">
          <KpiCard
            label="New customers"
            value="248"
            icon={UsersIcon}
            badge={{ text: "+8%", positive: true }}
            sparkline={[3, 4, 3, 5, 6, 5, 7]}
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <KpiCard
            label="Orders"
            value="1'042"
            icon={ShoppingCartIcon}
            sub="12 kunden warten"
            subTone="warn"
            sparkline={[9, 7, 8, 6, 7, 5, 6]}
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <KpiCard label="Conversion" value="3.4 %" loading />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <KpiCard label="Open tasks" value="5" variant="mini" icon={ClipboardDocumentCheckIcon} href="#tasks" />
        <KpiCard
          label="Overdue"
          value="2"
          variant="mini"
          sub="since 3 days"
          subTone="danger"
          sparkline={[1, 2, 2, 3, 2]}
        />
        <KpiCard label="Won" value="18" variant="mini" badge={{ text: "+3", positive: true }} />
        <KpiCard label="Churn" value="1.1 %" variant="mini" subTone="warn" sub="above goal" />
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="min-w-[260px] flex-1">
          <KpiCard
            label="Revenue by channel"
            variant="donut"
            centerValue="1.2M"
            segments={[
              { label: "Direct", value: 52 },
              { label: "Partners", value: 31 },
              { label: "Online", value: 17 },
            ]}
          />
        </div>
        <div className="min-w-[260px] flex-1">
          <KpiCard
            label="Pipeline stage"
            variant="donut"
            sub="34 open deals"
            segments={[
              { label: "Won", value: 18 },
              { label: "Negotiation", value: 9 },
              { label: "Lost", value: 7 },
            ]}
          />
        </div>
        <div className="min-w-[260px] flex-1">
          <KpiCard label="Team load" variant="donut" loading />
        </div>
      </div>
    </div>
  );
}

function SidebarDemo(): ReactElement {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState("overview");

  const item = (key: string, icon: typeof Squares2X2Icon, label: string) => (
    <NavItem
      as="button"
      type="button"
      icon={icon}
      label={label}
      active={active === key}
      onClick={() => setActive(key)}
    />
  );

  return (
    <div className="flex h-[420px] overflow-hidden rounded-lg border border-border">
      <Sidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
        resizable
        header={(isCollapsed) => (
          <span className="truncate text-sm font-semibold">{isCollapsed ? "D" : "Demo App"}</span>
        )}
        footer="v0.7.0"
      >
        <NavGroup label="Work">
          {item("overview", Squares2X2Icon, "Overview")}
          {item("approvals", ClipboardDocumentCheckIcon, "Approvals")}
        </NavGroup>
        <NavGroup label="Bonus rules" defaultCollapsed>
          {item("rules", ReceiptPercentIcon, "Bonus Rules")}
          {item("templates", FunnelIcon, "Filter Templates")}
        </NavGroup>
        <NavGroup label="Info">
          {item("info", InformationCircleIcon, "Info")}
          {item("settings", Cog6ToothIcon, "Settings")}
        </NavGroup>
      </Sidebar>
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        Drag the sidebar's right edge to resize, or use the header button to rail-collapse it.
      </div>
    </div>
  );
}


function EmptyStateDemo(): ReactElement {
  return (
    <div data-testid="demo-empty-state" className="grid w-full gap-4 md:grid-cols-3">
      <Card>
        <EmptyState
          icon={InboxIcon}
          title="No tasks yet"
          description="Tasks you create or get assigned show up here."
          action={<Button size="sm">New task</Button>}
        />
      </Card>
      <Card>
        <FilteredEmptyState onReset={() => {}} />
      </Card>
      <Card className="p-2">
        <p className="px-2 pt-2 text-sm font-semibold">Open offers</p>
        <EmptyState size="sm" icon={MagnifyingGlassIcon} title="No open offers" />
      </Card>
    </div>
  );
}

function ToastDemo(): ReactElement {
  return (
    <div className="flex flex-wrap gap-2">
      <Toaster position="bottom-right" />
      <Button variant="outline" onClick={() => toast.success("Offer saved", { description: "Version 3 is now active." })}>
        Success
      </Button>
      <Button variant="outline" onClick={() => toast("Contact deleted", { action: { label: "Undo", onClick: () => toast("Restored") } })}>
        With action
      </Button>
      <Button variant="outline" onClick={() => toast.warning("Prices changed since you opened this offer")}>
        Warning
      </Button>
      <Button variant="outline" onClick={() => toast.error("Upload failed", { description: "The file is larger than 20 MB." })}>
        Error
      </Button>
    </div>
  );
}

function DateInputDemo(): ReactElement {
  const [due, setDue] = useState("2026-11-10");
  const [us, setUs] = useState("2026-11-10");
  const [ranged, setRanged] = useState("");
  const [rangedError, setRangedError] = useState<string>("");
  const [native, setNative] = useState("");
  const [submitted, setSubmitted] = useState("");
  return (
    <div data-testid="demo-date-input" className="grid w-full max-w-3xl gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm">
          Due (de-CH)
          <DateInput value={due} onValueChange={setDue} native="never" />
          <span className="text-xs text-muted-foreground">value: {due || "—"}</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Due (en-US)
          <DateInput locale="en-US" value={us} onValueChange={setUs} native="never" />
          <span className="text-xs text-muted-foreground">value: {us || "—"}</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Only November 2026 (min/max)
          <DateInput
            data-testid="demo-date-ranged"
            value={ranged}
            onValueChange={setRanged}
            onInvalidChange={(invalid, reason) => setRangedError(invalid ? (reason ?? "") : "")}
            min="2026-11-01"
            max="2026-11-30"
            native="never"
          />
          <span className="text-xs text-muted-foreground">
            value: {ranged || "—"} · invalid: {rangedError || "no"}
          </span>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        Try: type <code>31.02.2026</code> or <code>1.12.2026</code> and Tab · ArrowUp/ArrowDown steps a day, PageUp/PageDown a
        month (Shift: a year) · Alt+ArrowDown or the calendar button opens the browser's picker.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          Native control (what phones get automatically), min/max
          <DateInput value={native} onValueChange={setNative} min="2026-11-01" max="2026-11-30" native="always" />
          <span className="text-xs text-muted-foreground">value: {native || "—"}</span>
        </label>
        <form
          className="flex flex-col gap-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(String(new FormData(e.currentTarget).get("start") ?? ""));
          }}
        >
          <label className="flex flex-col gap-1">
            In a form (type junk, then Submit)
            <DateInput name="start" value={due} onValueChange={setDue} native="never" required />
          </label>
          <Button type="submit" variant="outline" className="w-fit">
            Submit
          </Button>
          <span className="text-xs text-muted-foreground" data-testid="demo-date-submitted">
            submitted: {submitted || "—"}
          </span>
        </form>
      </div>
    </div>
  );
}

const stepperSteps = [
  { n: 1, label: "Type", phase: "Setup" },
  { n: 2, label: "Details", phase: "Setup" },
  { n: 3, label: "Pricing", phase: "Review" },
  { n: 4, label: "Confirm", phase: "Review" },
  { n: 5, label: "Done", phase: "Finish" },
];

function StepperDemo(): ReactElement {
  const [step, setStep] = useState(1);
  const [maxStep, setMaxStep] = useState(1);

  return (
    <div className="flex w-full flex-col gap-4">
      <Stepper
        navLabel="Order steps (full)"
        step={step}
        maxStep={maxStep}
        onNavigate={setStep}
        onNew={() => {
          setStep(1);
          setMaxStep(1);
        }}
        newLabel="Start over"
        steps={stepperSteps}
      />
      <p className="text-xs text-muted-foreground">
        Compact: no phase captions, narrow column, no fixed minimum width, so every step still fits.
      </p>
      <Stepper
        className="max-w-md"
        navLabel="Order steps (compact)"
        step={step}
        maxStep={maxStep}
        onNavigate={setStep}
        steps={stepperSteps.map(({ n, label }) => ({ n, label }))}
      />
      <p className="text-xs text-muted-foreground">
        Wider track (<code>minWidth=&quot;48rem&quot;</code>) in a narrow column: scrolls horizontally.
      </p>
      <Stepper className="max-w-md" minWidth="48rem" navLabel="Order steps (scrollable)" step={step} maxStep={maxStep} onNavigate={setStep} steps={stepperSteps} />
      <div>
        <Button
          variant="outline"
          size="sm"
          disabled={step >= stepperSteps.length}
          onClick={() => {
            const next = Math.min(step + 1, stepperSteps.length);
            setStep(next);
            setMaxStep((m) => Math.max(m, next));
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

// Fake "model" call: the components take a promise, so a consuming app can
// wire any backend behind them -- this demo just delays and rewrites locally.
async function fakeModel(text: string): Promise<string> {
  await sleep(900);
  const cleaned = text.trim().replace(/\s+/g, " ");
  return `${cleaned.charAt(0).toUpperCase()}${cleaned.slice(1)}${/[.!?]$/.test(cleaned) ? "" : "."}`;
}

function AiActionsDemo(): ReactElement {
  const [summarizing, setSummarizing] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          AiButton — Button's three ai variants plus a built-in in-flight state (click Summarize).
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <AiButton variant="ai">Generate description</AiButton>
          <AiButton icon={SparklesIcon}>Rewrite</AiButton>
          <AiButton variant="ai-ghost" icon={BookOpenIcon}>
            Suggest tags
          </AiButton>
          <AiButton
            variant="ai"
            loading={summarizing}
            onClick={() => {
              setSummarizing(true);
              void sleep(1200).then(() => setSummarizing(false));
            }}
          >
            Summarize
          </AiButton>
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          AiExplainButton — a "why?" affordance next to a metric; the explanation loads on first open, not on mount.
        </p>
        <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
          <div>
            <p className="text-2xl font-semibold tabular-nums">CHF 2.4M</p>
            <p className="text-xs text-muted-foreground">Revenue, last 30 days</p>
          </div>
          <AiExplainButton
            title="Why is revenue up?"
            onExplain={async () => {
              await sleep(800);
              return (
                <>
                  <p>Revenue is 18% above the previous 30 days, driven by:</p>
                  <ul className="mt-2 list-disc pl-4">
                    <li>Two Q4 framework renewals (CHF 310k combined)</li>
                    <li>Higher average order value in the insulation category</li>
                  </ul>
                </>
              );
            }}
          />
        </div>
      </div>
    </div>
  );
}

function VoiceDemo(): ReactElement {
  const [note, setNote] = useState(
    "customer called about the insulation order they want two extra pallets delivered to the sion site before friday",
  );
  const [quick, setQuick] = useState("");

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          VoiceInputButton — dictation next to any field via the browser's own speech recognition; disabled (not hidden) where there is none.
        </p>
        <div className="flex items-center gap-2">
          <Input
            value={quick}
            onChange={(event) => setQuick(event.target.value)}
            placeholder="Customer note…"
          />
          <VoiceInputButton onTranscript={(text) => setQuick((v) => (v ? `${v} ${text}` : text))} />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          VoiceTranscript — dictate, edit, then hand the text to a model; Undo if the rewrite isn't better.
        </p>
        <VoiceTranscript value={note} onChange={setNote} onTransform={fakeModel} />
      </div>
    </div>
  );
}

function CheckboxSwitchDemo(): ReactElement {
  const [terms, setTerms] = useState(true);
  const [notifications, setNotifications] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Checkbox
          id="terms"
          checked={terms}
          onCheckedChange={(checked) => setTerms(checked === true)}
        />
        <Label htmlFor="terms">Include archived orders</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="terms-disabled" disabled />
        <Label htmlFor="terms-disabled" className="text-muted-foreground">
          Disabled
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="notify" checked={notifications} onCheckedChange={setNotifications} />
        <Label htmlFor="notify">Email me when a sync fails</Label>
      </div>
    </div>
  );
}

// `SidebarNav` on its own -- the same scroll-fade nav area `Sidebar` uses
// internally, for a mobile drawer that doesn't want the rest of the chrome.
function SidebarNavDemo(): ReactElement {
  const isWide = useMediaQuery("(min-width: 768px)");

  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-xs text-muted-foreground">
        useMediaQuery(&quot;(min-width: 768px)&quot;) → {String(isWide)}
      </p>
      <div className="h-40 w-56 overflow-hidden rounded-lg border border-border">
        <SidebarNav>
          <NavGroup label="Work">
            <NavItem icon={Squares2X2Icon} label="Overview" active />
            <NavItem icon={ClipboardDocumentCheckIcon} label="Approvals" />
            <NavItem icon={UsersIcon} label="Customers" />
            <NavItem icon={ShoppingCartIcon} label="Orders" />
            <NavItem icon={CurrencyDollarIcon} label="Invoices" />
            <NavItem icon={Cog6ToothIcon} label="Settings" />
          </NavGroup>
        </SidebarNav>
      </div>
      <CollapsedStateReadout />
    </div>
  );
}

// Outside any <Sidebar>, the context falls back to its default -- which is
// exactly what a consuming app's own nav row sees when it's rendered in a
// drawer rather than the rail.
function CollapsedStateReadout(): ReactElement {
  const collapsed = useSidebarCollapsed();
  return (
    <p className="text-xs text-muted-foreground">useSidebarCollapsed() → {String(collapsed)}</p>
  );
}

function MetadataListDemo(): ReactElement {
  return (
    <div data-testid="demo-metadata-list" className="grid w-full gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold">Vertical, 2 columns, copyable</p>
        <MetadataList
          columns={2}
          copyable
          items={[
            { label: "Customer no.", value: "100234" },
            { label: "VAT no.", value: "CHE-123.456.789 MWST" },
            { label: "Sales rep", value: <span className="inline-flex items-center gap-1.5"><Avatar name="Anna Muster" size="xs" decorative />Anna Muster</span>, copyable: false },
            { label: "Phone", value: null },
            { label: "Address", value: "Industriestrasse 12, 6010 Kriens", fullWidth: true },
          ]}
        />
      </Card>
      <Card className="p-4">
        <p className="mb-1 text-sm font-semibold">Horizontal, divided</p>
        <MetadataList
          layout="horizontal"
          divided
          labelWidth="8rem"
          items={[
            { label: "Status", value: <StatusDot status="active" /> },
            { label: "Created", value: <Timestamp value={Date.now() - 3 * 86400_000} format="datetime" /> },
            { label: "Modified", value: <Timestamp value={Date.now() - 12 * 60_000} /> },
            { label: "Owner", value: "" },
            { label: "Notes", value: "Prefers delivery before 10:00; ramp at the back of the building." },
          ]}
        />
      </Card>
    </div>
  );
}

function DemoField({ label, children, note }: { label: string; children: ReactElement; note?: string }): ReactElement {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
    </div>
  );
}

function ProgressDemo(): ReactElement {
  const [value, setValue] = useState(42);
  return (
    <div data-testid="demo-progress" className="grid w-full gap-6 md:grid-cols-2">
      <div className="flex flex-col gap-4">
        <ProgressBar value={value} label="Upload offer.pdf" />
        <ProgressBar value={18} max={24} label="Files imported" formatValue={(v, m) => `${v} / ${m}`} tone="success" />
        <ProgressBar value={87} label="Storage quota" tone="warning" size="sm" />
        <ProgressBar value={100} label="Sync" tone="error" size="lg" formatValue={() => "3 errors"} />
        <ProgressBar label="Preparing export…" />
        <div className="flex gap-2">
          <Button size="xs" variant="outline" onClick={() => setValue((v) => Math.max(0, v - 10))}>−10</Button>
          <Button size="xs" variant="outline" onClick={() => setValue((v) => Math.min(100, v + 10))}>+10</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <CircularProgress value={value} aria-label="Upload" />
        <CircularProgress value={value} aria-label="Upload" size={44} strokeWidth={4} showValue />
        <CircularProgress value={70} tone="success" aria-label="Done" size={44} strokeWidth={4} showValue />
        <CircularProgress value={92} tone="warning" aria-label="Quota" size={44} strokeWidth={4} showValue />
        <CircularProgress aria-label="Loading" />
        <CircularProgress aria-label="Loading" size={20} strokeWidth={2.5} />
      </div>
    </div>
  );
}

function NumberInputDemo(): ReactElement {
  const [amount, setAmount] = useState<number | null>(1234.5);
  const [qty, setQty] = useState<number | null>(3);
  const [pct, setPct] = useState<number | null>(null);
  return (
    <div data-testid="demo-number-input" className="grid w-full max-w-3xl gap-4 sm:grid-cols-4">
      <DemoField label="Amount (2 decimals)" note={`value: ${amount ?? "null"} — try 1234,5`}>
        <NumberInput value={amount} onValueChange={setAmount} decimals={2} aria-label="Amount (2 decimals)" />
      </DemoField>
      <DemoField label="Quantity (stepper, 0–10)" note={`value: ${qty ?? "null"}`}>
        <NumberInput value={qty} onValueChange={setQty} min={0} max={10} stepper aria-label="Quantity (stepper, 0–10)" />
      </DemoField>
      <DemoField label="Discount (sm)" note={`value: ${pct ?? "null"}`}>
        <NumberInput value={pct} onValueChange={setPct} size="sm" stepper step={0.5} placeholder="0.0" aria-label="Discount (sm)" />
      </DemoField>
      <DemoField label="Disabled">
        <NumberInput value={42} onValueChange={() => {}} stepper disabled aria-label="Disabled number" />
      </DemoField>
    </div>
  );
}

function TimestampDemo(): ReactElement {
  const now = Date.now();
  const rows: Array<[string, ReactElement]> = [
    ["Just now", <Timestamp key="a" value={now - 4000} />],
    ["Relative (de-CH)", <Timestamp key="b" value={now - 5 * 60_000} />],
    ["Relative long", <Timestamp key="c" value={now - 3 * 3600_000} relativeStyle="long" />],
    ["Yesterday", <Timestamp key="d" value={now - 26 * 3600_000} />],
    ["English", <Timestamp key="e" value={now - 2 * 86400_000} locale="en-GB" relativeStyle="long" />],
    ["Future", <Timestamp key="f" value={now + 3 * 86400_000} />],
    ["date", <Timestamp key="g" value={now} format="date" />],
    ["datetime", <Timestamp key="h" value={now} format="datetime" />],
    ["time + tooltip", <Timestamp key="i" value={now} format="time" tooltip />],
  ];
  return (
    <Card data-testid="demo-timestamp" className="w-full max-w-md p-4">
      <ul className="flex flex-col divide-y divide-border text-sm">
        {rows.map(([label, node]) => (
          <li key={label} className="flex items-center justify-between py-1.5">
            <span className="text-muted-foreground">{label}</span>
            {node}
          </li>
        ))}
      </ul>
    </Card>
  );
}

const DEMO_SHORTCUTS = [
  {
    title: "General",
    hint: "Work anywhere except while typing in a field.",
    items: [
      { label: "Command palette", keys: "Mod+K" },
      { label: "Show shortcuts", keys: "?" },
      { label: "New offer", keys: "N" },
      { label: "Dictate", keys: "Mod+Shift+M" },
    ],
  },
  {
    title: "Go to",
    items: [
      { label: "Offers", keys: "g o" },
      { label: "Customers", keys: "g c" },
    ],
  },
  {
    title: "In lists",
    items: [
      { label: "Next / previous row", keys: ["j", "ArrowDown"] },
      { label: "Open row", keys: "Enter" },
      { label: "Close panel", keys: "Escape" },
    ],
  },
];

function KbdDemo(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <div data-testid="demo-kbd" className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="inline-flex items-center gap-2">Search <KeyCombo keys="Mod+K" /></span>
        <span className="inline-flex items-center gap-2">PC spelling <KeyCombo keys="Mod+Shift+P" mac={false} /></span>
        <span className="inline-flex items-center gap-2">Mac spelling <KeyCombo keys="Mod+Shift+P" mac /></span>
        <span className="inline-flex items-center gap-2">Sequence <KeyCombo keys="g o" /></span>
        <span className="inline-flex items-center gap-2">Small <KeyCombo keys={["j", "ArrowDown"]} size="sm" /></span>
        <span className="inline-flex items-center gap-2">Single <Kbd>Esc</Kbd></span>
      </div>
      <div>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)} data-testid="open-shortcut-sheet">
          Show shortcuts <KeyCombo keys="?" size="sm" className="ml-1" />
        </Button>
      </div>
      <ShortcutSheet open={open} onOpenChange={setOpen} groups={DEMO_SHORTCUTS} />
    </div>
  );
}

function CalendarDemo(): ReactElement {
  const [day, setDay] = useState("2026-11-18");
  const [range, setRange] = useState({ from: "2026-11-09", to: "2026-11-20" });
  const [due, setDue] = useState("2026-11-10");
  const [period, setPeriod] = useState({ from: "2026-11-02", to: "2026-11-27" });
  return (
    <div data-testid="demo-calendar" className="flex w-full flex-wrap items-start gap-6">
      <Card className="border-input p-0">
        <Calendar value={day} onValueChange={setDay} today="2026-11-10" min="2026-11-03" isDateDisabled={(iso) => iso === "2026-11-25"} />
      </Card>
      <Card className="border-input p-0">
        <Calendar mode="range" value={range} onValueChange={setRange} today="2026-11-10" />
      </Card>
      <div className="grid w-72 gap-4">
        <DemoField label={'DateInput picker="calendar"'} note={`value: ${due || "—"}`}>
          <DateInput
            picker="calendar"
            native="never"
            value={due}
            onValueChange={setDue}
            today="2026-11-10"
            isDateDisabled={(iso) => [0, 6].includes(new Date(`${iso}T12:00:00`).getDay())}
            data-testid="demo-date-picker"
          />
        </DemoField>
        <DemoField label="DateRangePicker" note={`${period.from || "…"} → ${period.to || "…"}`}>
          <DateRangePicker value={period} onValueChange={setPeriod} today="2026-11-10" data-testid="demo-date-range-picker" />
        </DemoField>
        <DemoField label="DateRangePicker (sm, native=never)">
          <DateRangePicker value={{ from: "2026-12-21", to: "2026-12-24" }} onValueChange={() => {}} size="sm" native="never" />
        </DemoField>
      </div>
    </div>
  );
}

function SegmentedControlDemo(): ReactElement {
  const [view, setView] = useState("list");
  const [period, setPeriod] = useState("month");
  return (
    <div data-testid="demo-segmented-control" className="flex flex-wrap items-center gap-6">
      <SegmentedControl
        aria-label="View"
        value={view}
        onValueChange={setView}
        options={[
          { value: "list", label: "List", icon: ListBulletIcon },
          { value: "board", label: "Board", icon: ViewColumnsIcon },
          { value: "table", label: "Table", icon: TableCellsIcon },
        ]}
      />
      <SegmentedControl
        aria-label="Period"
        size="sm"
        value={period}
        onValueChange={setPeriod}
        options={[
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
          { value: "quarter", label: "Quarter" },
          { value: "year", label: "Year", disabled: true },
        ]}
      />
      <SegmentedControl aria-label="Disabled" disabled value="a" onValueChange={() => {}} options={[{ value: "a", label: "On" }, { value: "b", label: "Off" }]} />
    </div>
  );
}

const TEAM = [
  { name: "Anna Muster", status: "success" as const },
  { name: "Ben Keller" },
  { name: "Carla Rossi", status: "warning" as const },
  { name: "Dario Frei" },
  { name: "Eva Graf" },
  { name: "Fabio Huber" },
  { name: "Gina Weber" },
];

function AvatarDemo(): ReactElement {
  return (
    <div data-testid="demo-avatar" className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-center gap-6">
        <AvatarGroup items={TEAM} max={4} />
        <AvatarGroup items={TEAM} max={3} size="sm" />
        <AvatarGroup items={TEAM.slice(0, 3)} size="lg" />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Avatar name="Anna Muster" size="xs" />
        <Avatar name="Ben Keller" size="sm" />
        <Avatar name="Carla Rossi" size="md" status="success" statusLabel="online" />
        <Avatar name="Dario Frei" size="lg" status="warning" statusLabel="away" />
        <Avatar name="Eva Graf" size="xl" status="neutral" statusLabel="offline" />
        <Avatar name="Sika Schweiz AG" size="lg" shape="square" />
        <Avatar name="Broken Image" size="lg" src="/does-not-exist.png" />
        <Avatar
          name="Photo"
          size="lg"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%2394a3b8'/%3E%3Cstop offset='1' stop-color='%23475569'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='40' height='40' fill='url(%23g)'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23e2e8f0'/%3E%3Cellipse cx='20' cy='36' rx='13' ry='10' fill='%23e2e8f0'/%3E%3C/svg%3E"
        />
      </div>
    </div>
  );
}

function RadioDemo(): ReactElement {
  const [shipping, setShipping] = useState("standard");
  const [plan, setPlan] = useState("team");
  const [size, setSize] = useState("m");
  return (
    <div data-testid="demo-radio" className="grid w-full max-w-4xl gap-6 md:grid-cols-[1fr_2fr]">
      <div className="grid gap-4">
        <RadioList
          aria-label="Shipping"
          value={shipping}
          onValueChange={setShipping}
          options={[
            { value: "standard", label: "Standard", description: "3–5 working days, free" },
            { value: "express", label: "Express", description: "Next working day, CHF 12.–" },
            { value: "pickup", label: "Pick-up", description: "Not available for this order", disabled: true },
          ]}
        />
        <RadioGroup aria-label="Size" value={size} onValueChange={setSize} className="flex gap-4">
          {["s", "m", "l"].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <RadioGroupItem id={`size-${s}`} value={s} />
              <Label htmlFor={`size-${s}`}>{s.toUpperCase()}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
      <RadioList
        aria-label="Plan"
        variant="card"
        orientation="horizontal"
        value={plan}
        onValueChange={setPlan}
        options={[
          { value: "solo", label: "Solo", description: "One user, basic reports" },
          { value: "team", label: "Team", description: "Up to 20 users, shared views" },
          { value: "org", label: "Organisation", description: "SSO, audit log, support" },
        ]}
      />
    </div>
  );
}

function CollapsibleSectionDemo(): ReactElement {
  return (
    <div data-testid="demo-collapsible-section" className="grid w-full gap-4 md:grid-cols-2">
      <Card className="p-3">
        <CollapsibleSection title="Attachments" count={3} actions={<Button size="xs" variant="ghost">Add</Button>}>
          <ul className="flex flex-col gap-1 text-sm">
            <li>offer-2026-114.pdf</li>
            <li>floor-plan.dwg</li>
            <li>photo-site.jpg</li>
          </ul>
        </CollapsibleSection>
        <CollapsibleSection title="History" description="Changes in the last 30 days" count={0} defaultOpen={false}>
          <p className="text-sm text-muted-foreground">Nothing changed.</p>
        </CollapsibleSection>
      </Card>
      <div className="flex flex-col gap-3">
        <CollapsibleSection variant="card" title="Contacts" count={2}>
          <MetadataList
            layout="horizontal"
            labelWidth="6rem"
            items={[
              { label: "Primary", value: "Anna Muster" },
              { label: "Billing", value: "Ben Keller" },
            ]}
          />
        </CollapsibleSection>
        <CollapsibleSection variant="card" title="Internal notes" defaultOpen={false}>
          <p className="text-sm">Call before delivery.</p>
        </CollapsibleSection>
      </div>
    </div>
  );
}

function InputGroupDemo(): ReactElement {
  const [show, setShow] = useState(false);
  return (
    <div data-testid="demo-input-group" className="grid w-full max-w-3xl gap-4 sm:grid-cols-2">
      <DemoField label="Leading icon">
        <InputGroup>
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="Search customers" />
        </InputGroup>
      </DemoField>
      <DemoField label="Units">
        <InputGroup>
          <InputGroupAddon>CHF</InputGroupAddon>
          <InputGroupInput defaultValue="1'250.00" aria-label="Monthly amount" className="tabular-nums" />
          <InputGroupAddon>/ month</InputGroupAddon>
        </InputGroup>
      </DemoField>
      <DemoField label="Trailing buttons">
        <InputGroup>
          <InputGroupInput type={show ? "text" : "password"} defaultValue="hunter22" aria-label="Password" />
          <InputGroupButton aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)}>
            {show ? <EyeSlashIcon /> : <EyeIcon />}
          </InputGroupButton>
          <InputGroupButton aria-label="Copy">
            <ClipboardDocumentIcon />
          </InputGroupButton>
        </InputGroup>
      </DemoField>
      <DemoField label="sm, text button">
        <InputGroup size="sm">
          <InputGroupAddon>
            <AtSymbolIcon />
          </InputGroupAddon>
          <InputGroupInput placeholder="name@company.ch" />
          <InputGroupButton size="xs" variant="outline" className="h-6">
            Invite
          </InputGroupButton>
        </InputGroup>
      </DemoField>
    </div>
  );
}

function HoverCardDemo(): ReactElement {
  return (
    <div data-testid="demo-hover-card" className="flex min-h-48 w-full items-start gap-2 text-sm">
      <span>Assigned to</span>
      <HoverCard>
        <HoverCardTrigger
          href="#"
          data-testid="hover-card-trigger"
          className="rounded-sm font-medium underline decoration-muted-foreground/40 decoration-dotted underline-offset-4 hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Anna Muster
        </HoverCardTrigger>
        <HoverCardContent className="w-80">
          <div className="flex items-center gap-3">
            <Avatar name="Anna Muster" size="lg" status="success" statusLabel="online" />
            <div className="min-w-0">
              <p className="truncate font-semibold leading-5">Anna Muster</p>
              <p className="truncate text-xs text-muted-foreground">Key account manager · Kriens</p>
            </div>
          </div>
          <MetadataList
            className="mt-3 border-t border-foreground/10 pt-1 dark:border-border"
            layout="horizontal"
            labelWidth="3.5rem"
            items={[
              { label: "Phone", value: "+41 41 123 45 67" },
              { label: "Mail", value: "anna.muster@example.ch" },
            ]}
          />
        </HoverCardContent>
      </HoverCard>
    </div>
  );
}

function SliderDemo(): ReactElement {
  const [volume, setVolume] = useState([40]);
  const [price, setPrice] = useState<[number, number]>([1200, 8500]);
  return (
    <div data-testid="demo-slider" className="grid w-full max-w-3xl gap-8 sm:grid-cols-3">
      <DemoField label={`Volume: ${volume[0]}%`}>
        <Slider value={volume} onValueChange={setVolume} max={100} thumbLabels="Volume" />
      </DemoField>
      <DemoField label="Price range">
        <RangeSlider value={price} onValueChange={setPrice} min={0} max={10000} step={100} unit="CHF" />
      </DemoField>
      <DemoField label="Disabled">
        <Slider defaultValue={[30, 70]} disabled thumbLabels={["From", "To"]} />
      </DemoField>
    </div>
  );
}

function StatusDotDemo(): ReactElement {
  return (
    <div data-testid="demo-status-dot" className="flex flex-wrap items-center gap-5">
      <StatusDot status="active" />
      <StatusDot status="pending" />
      <StatusDot status="failed" />
      <StatusDot status="new" />
      <StatusDot status="archived" />
      <StatusDot tone="success" label="Online" pulse size="md" />
      <span className="inline-flex items-center gap-1.5 text-sm">
        Hidden label <StatusDot tone="error" label="Offline" hideLabel />
      </span>
    </div>
  );
}

function FileInputDemo(): ReactElement {
  const [files, setFiles] = useState<File[]>(() => [
    new File(["x".repeat(184_320)], "Offerte_2026-114.pdf", { type: "application/pdf" }),
    new File(["x".repeat(2_400_000)], "Leistungsverzeichnis Haus Seeblick.docx"),
  ]);
  const [single, setSingle] = useState<File[]>([]);
  return (
    <div data-testid="demo-file-input" className="grid w-full max-w-3xl gap-6 sm:grid-cols-2">
      <DemoField label="Multiple, PDF/Word, max 5 MB">
        <FileInput files={files} onFilesChange={setFiles} multiple accept=".pdf,.docx,.doc" maxSize={5 * 1024 * 1024} hint="PDF or Word, up to 5 MB" />
      </DemoField>
      <DemoField label="Single, compact (sm)">
        <FileInput files={single} onFilesChange={setSingle} size="sm" accept="image/*" hint="PNG, JPG" />
      </DemoField>
    </div>
  );
}
