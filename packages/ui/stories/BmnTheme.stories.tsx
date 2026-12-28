import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import {
  ArrowDownTrayIcon,
  BuildingOffice2Icon,
  ChartBarIcon,
  CheckCircleIcon,
  Squares2X2Icon,
  UserIcon,
} from "@heroicons/react/24/outline";
import {
  AlertBox,
  Avatar,
  Badge,
  BottomNavigation,
  Button,
  Checkbox,
  Chip,
  Input,
  KpiCard,
  PageHeader,
  ProgressBar,
  SearchBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusBadge,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TopNav,
  TopNavItem,
} from "@bmsuisse/ui";
import { type ColumnDef, DataGrid } from "@bmsuisse/datagrid";

/**
 * Reference page for the BMN brand: pick Brand -> BMN in the toolbar (it stays switchable, like on every story). The theme applied to a whole screen, on the
 * warm canvas it is designed for (`--muted` is the canvas, cards and inputs stay white on `--background`).
 * Other brands render the same page with their own tokens, so it doubles as a cross-brand check.
 */
const meta: Meta = {
  title: "Themes/BMN",
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

interface Customer {
  id: string;
  name: string;
  code: string;
  city: string;
  segment: string;
  visits: number;
  revenue: number;
  change: number;
  status: "new" | "loyal" | "at-risk" | "lost";
}

const CUSTOMERS: Customer[] = [
  { id: "1", name: "Alder Construction", code: "K001", city: "Zürich", segment: "General contractor", visits: 10, revenue: 16240, change: -0.111, status: "at-risk" },
  { id: "2", name: "Birch & Partners", code: "K002", city: "Bern", segment: "Roofing", visits: 62, revenue: 48120, change: 0.084, status: "loyal" },
  { id: "3", name: "Cedar Interiors", code: "K005", city: "Zürich", segment: "Interiors", visits: 0, revenue: 0, change: 0, status: "new" },
  { id: "4", name: "Delta Facades", code: "K007", city: "Basel", segment: "Facades", visits: 33, revenue: 91500, change: 0.212, status: "loyal" },
  { id: "5", name: "Elm Developments", code: "K011", city: "Luzern", segment: "Developer", visits: 5, revenue: 7310, change: -1, status: "lost" },
  { id: "6", name: "Fir Timber Works", code: "K014", city: "Basel", segment: "Carpentry", visits: 48, revenue: 22940, change: 0.031, status: "loyal" },
  { id: "7", name: "Grove Plumbing", code: "K019", city: "Genève", segment: "Installer", visits: 18, revenue: 12100, change: -0.054, status: "at-risk" },
];

const chf = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF", maximumFractionDigits: 0 });

const columns: ColumnDef<Customer>[] = [
  { id: "name", type: "string", header: "Name", accessorKey: "name", sortable: true, filterable: true },
  { id: "code", type: "string", header: "Code", accessorKey: "code", sortable: true },
  { id: "city", type: "string", header: "City", accessorKey: "city", sortable: true, filterable: true },
  { id: "segment", type: "string", header: "Segment", accessorKey: "segment", sortable: true },
  { id: "visits", type: "number", cellClassName: "text-right", headerClassName: "text-right", header: "Visits", accessorKey: "visits", sortable: true },
  { id: "revenue", type: "number", cellClassName: "text-right", headerClassName: "text-right", header: "Revenue YTD", accessorKey: "revenue", sortable: true, cell: (_v, row) => chf.format(row.revenue) },
  {
    id: "change",
    type: "number",
    cellClassName: "text-right",
    headerClassName: "text-right",
    header: "Change",
    accessorKey: "change",
    sortable: true,
    cell: (_v, row) => `${row.change > 0 ? "+" : ""}${(row.change * 100).toFixed(1)}%`,
  },
  {
    id: "status",
    type: "string",
    header: "Status",
    accessorKey: "status",
    sortable: true,
    cell: (_v, row) => <StatusBadge status={row.status} tone={TONES[row.status]} />,
  },
];

const TONES = { new: "info", loyal: "success", "at-risk": "warning", lost: "error" } as const;

const NAV = [
  { label: "Dashboard", icon: Squares2X2Icon },
  { label: "Customers", icon: UserIcon },
  { label: "Projects", icon: BuildingOffice2Icon },
  { label: "Tasks", icon: CheckCircleIcon },
  { label: "Indicators", icon: ChartBarIcon },
];

function Page() {
  const [filter, setFilter] = useState<Customer["status"] | null>("at-risk");
  const [query, setQuery] = useState("");
  const rows = useMemo(
    () =>
      CUSTOMERS.filter((c) => (filter ? c.status === filter : true)).filter((c) =>
        `${c.name} ${c.code} ${c.city}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [filter, query],
  );
  const count = (s: Customer["status"]) => CUSTOMERS.filter((c) => c.status === s).length;
  const tile = (s: Customer["status"], label: string) => (
    <KpiCard
      variant="mini"
      layout="inline"
      label={label}
      value={count(s)}
      background="var(--background)"
      selected={filter === s}
      onClick={() => setFilter(filter === s ? null : s)}
    />
  );
  return (
    <div className="flex min-h-screen flex-col bg-muted text-foreground">
      <div className="hidden md:block">
      <TopNav aria-label="Main" start={<span className="text-sm font-semibold tracking-tight">Acme</span>} end={<Avatar name="Anna Meier" size="sm" />}>
        {NAV.map(({ label, icon }) => (
          <TopNavItem key={label} href="#" icon={icon} label={label} active={label === "Customers"} />
        ))}
      </TopNav>
      </div>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4">
        <PageHeader title="My customers" description="Anna Meier · 7 customers" />
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {tile("new", "New customer")}
          {tile("loyal", "Loyal")}
          {tile("at-risk", "At risk")}
          {tile("lost", "Lost")}
        </div>
        <div className="flex items-center gap-2">
          <SearchBar value={query} onChange={setQuery} placeholder="Search customer, code or city" className="min-w-0 flex-1 sm:w-72 sm:flex-none" />
          <span className="hidden flex-1 sm:block" />
          <Button variant="outline" aria-label="Export">
            <ArrowDownTrayIcon className="size-4" /> <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
        <div className="rounded-md bg-background p-2 shadow-sm">
          <DataGrid
            columns={columns}
            dataSource={{ mode: "client", data: rows }}
            getRowId={(r: Customer) => r.id}
            zebra={false}
            columnDividers={false}
            initialState={{ pageSize: 10 }}
          />
        </div>
      </main>
      <div className="md:hidden">
        <BottomNavigation
          aria-label="Main"
          position="static"
          value="customers"
          items={NAV.slice(0, 5).map(({ label, icon }) => ({ id: label.toLowerCase(), label, icon }))}
        />
      </div>
    </div>
  );
}

export const CustomerList: Story = { render: () => <Page /> };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-md bg-background p-4 shadow-sm">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}

function Controls() {
  const [chip, setChip] = useState(true);
  return (
    <div className="min-h-screen bg-muted p-4 text-foreground">
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <Section title="Buttons">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
        </Section>
        <Section title="Fields">
          <Input placeholder="Text field" className="w-56" />
          <Input defaultValue="With a value" aria-label="Text with value" className="w-56" />
          <Input aria-invalid placeholder="Invalid" className="w-56" />
          <Select defaultValue="all">
            <SelectTrigger aria-label="Segment" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All segments</SelectItem>
              <SelectItem value="roofing">Roofing</SelectItem>
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox defaultChecked /> Checked
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch defaultChecked /> Switch
          </label>
        </Section>
        <Section title="Status and labels">
          <StatusBadge status="approved" />
          <StatusBadge status="pending" />
          <StatusBadge status="rejected" />
          <StatusBadge status="new" />
          <StatusBadge status="inactive" />
          <Badge>Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Chip selected={chip} onClick={() => setChip(!chip)}>
            Toggle chip
          </Chip>
          <Chip>Plain chip</Chip>
        </Section>
        <Section title="Tabs and progress">
          <Tabs defaultValue="a" variant="underline">
            <TabsList aria-label="Sections">
              <TabsTrigger value="a">Overview</TabsTrigger>
              <TabsTrigger value="b">Visits</TabsTrigger>
              <TabsTrigger value="c">Offers</TabsTrigger>
            </TabsList>
          </Tabs>
          <Tabs defaultValue="a">
            <TabsList aria-label="View">
              <TabsTrigger value="a">List</TabsTrigger>
              <TabsTrigger value="b">Map</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="w-64">
            <ProgressBar value={67} label="Visit target" />
          </div>
          <Avatar name="Anna Meier" />
        </Section>
        <Section title="Alerts">
          <div className="flex w-full flex-col gap-2">
            <AlertBox variant="info" title="Heads up">Prices are as of yesterday.</AlertBox>
            <AlertBox variant="warning" title="Overdue">2 offers have passed their action date.</AlertBox>
            <AlertBox variant="error" title="Could not save">The server answered with 503.</AlertBox>
            <AlertBox variant="success" title="Saved">The visit report is recorded.</AlertBox>
          </div>
        </Section>
      </div>
    </div>
  );
}

export const AllControls: Story = { name: "Controls", render: () => <Controls /> };
