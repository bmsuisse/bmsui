import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ArrowDownTrayIcon, FunnelIcon, PlusIcon } from "@heroicons/react/24/outline";
import {
  Button,
  Pagination,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TablePage,
  TableResultCount,
  TableRow,
  TableSearch,
  TableShell,
  TableToolbar,
  useFillBodyHeight,
  useMediaQuery,
} from "@bmsuisse/ui";

const meta: Meta = {
  title: "Patterns/TableShell",
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj;

const MANY_ROWS = Array.from({ length: 60 }, (_, i) => ({
  id: `OF-${String(400 - i).padStart(4, "0")}`,
  customer: `Kunde ${String(i).padStart(2, "0")} AG`,
  status: ["approved", "pending", "draft", "rejected"][i % 4]!,
  total: `CHF ${(90_000 - i * 1_100).toLocaleString("de-CH")}`,
}));

function FillFromLgDemo() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  // Below lg the table flows at natural height: no measurement, no maxHeight.
  const { ref, height } = useFillBodyHeight<HTMLDivElement>({ min: 160, enabled: isDesktop });
  return (
    // A page: a flex column with a definite height from lg up (the Storybook decorator adds the 16px margin, so
    // subtract its 2x16px). The panel takes everything left: 16px on every side.
    <div className="flex flex-col lg:h-[calc(100dvh-2rem)]">
      <TableShell fill="lg" toolbar={<TableToolbar title="Offers" />} meta={<TableResultCount shown={MANY_ROWS.length} />}>
        {/* A virtualised grid takes `height` as its maxHeight; a plain scroller does the same here. */}
        <div ref={ref} className="min-h-0 flex-1">
          <div className="overflow-auto" style={{ maxHeight: height }}>
            <Body rows={MANY_ROWS} />
          </div>
        </div>
      </TableShell>
    </div>
  );
}

/**
 * `fill="lg"` + `useFillBodyHeight`: natural height below the `lg` breakpoint (narrow the canvas to see it),
 * leftover height with a 280px floor from `lg` up, the rows scrolling inside the panel.
 */
export const FillFromLg: Story = {
  parameters: { layout: "fullscreen" },
  render: () => <FillFromLgDemo />,
};

const ROWS = [
  { id: "OF-0312", customer: "Müller Haustechnik AG", status: "approved", total: "CHF 48'120" },
  { id: "OF-0311", customer: "Baumann Sanitär GmbH", status: "pending", total: "CHF 12'940" },
  { id: "OF-0310", customer: "Graf Bad & Küche", status: "draft", total: "CHF 7'310" },
  { id: "OF-0309", customer: "Steiner Bau AG", status: "rejected", total: "CHF 91'500" },
];

function Body({ rows }: { rows: typeof ROWS }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Offer</TableHead>
          <TableHead>Customer</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-mono text-xs">{r.id}</TableCell>
            <TableCell>{r.customer}</TableCell>
            <TableCell><StatusBadge status={r.status} /></TableCell>
            <TableCell className="text-right tabular-nums">{r.total}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function useFiltered() {
  const [query, setQuery] = useState("");
  const rows = ROWS.filter((r) => `${r.id} ${r.customer}`.toLowerCase().includes(query.toLowerCase()));
  return { query, setQuery, rows };
}

export const Default: Story = {
  render: () => {
    const { query, setQuery, rows } = useFiltered();
    return (
      <TableShell
        toolbar={
          <TableToolbar
            search={<TableSearch value={query} onChange={setQuery} placeholder="Search offers…" aria-label="Search offers" />}
            filters={<Button variant="outline" size="sm" className="rounded-full"><FunnelIcon /> Status</Button>}
            actions={<Button size="sm"><PlusIcon /> New</Button>}
          />
        }
        meta={<TableResultCount shown={rows.length} total={ROWS.length} />}
      >
        <Body rows={rows} />
      </TableShell>
    );
  },
};

export const WithFooter: Story = {
  render: () => {
    const [page, setPage] = useState(1);
    return (
      <TableShell
        meta={<TableResultCount shown={312} total={312} />}
        footer={<Pagination page={page} onPageChange={setPage} totalItems={312} pageSize={25} />}
      >
        <Body rows={ROWS} />
      </TableShell>
    );
  },
};

export const Flush: Story = {
  render: () => (
    <div className="overflow-hidden rounded-xl border border-border">
      <TableShell flush meta={<TableResultCount shown={ROWS.length} total={ROWS.length} />}>
        <Body rows={ROWS} />
      </TableShell>
    </div>
  ),
};

export const Page: Story = {
  parameters: { layout: "fullscreen" },
  render: () => {
    const { query, setQuery, rows } = useFiltered();
    return (
      <div className="h-[560px] p-4">
        <TablePage
          title="Offers"
          description="All offers of your team, newest first."
          actions={<Button variant="outline" size="sm"><ArrowDownTrayIcon /> Export</Button>}
          toolbar={<TableToolbar search={<TableSearch value={query} onChange={setQuery} placeholder="Search…" aria-label="Search" />} />}
          meta={<TableResultCount shown={rows.length} total={ROWS.length} />}
        >
          <Body rows={rows} />
        </TablePage>
      </div>
    );
  },
};
