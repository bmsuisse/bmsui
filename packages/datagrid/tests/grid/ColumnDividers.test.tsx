import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import { DataGrid } from "../../src/grid/DataGrid";
import { TreeDataGrid } from "../../src/tree/TreeDataGrid";

interface Row {
  id: string;
  name: string;
  amount: number;
}

const rows: Row[] = [
  { id: "1", name: "Alpha", amount: 10 },
  { id: "2", name: "Beta", amount: 20 },
  { id: "3", name: "Gamma", amount: 30 },
];

const columns: ColumnDef<Row>[] = [
  { id: "name", type: "string", header: "Name", accessorKey: "name" },
  { id: "amount", type: "number", header: "Amount", accessorKey: "amount", summary: (all) => all.reduce((s, r) => s + r.amount, 0) },
];

function renderFlat(props: Partial<Parameters<typeof DataGrid<Row>>[0]> = {}) {
  return render(
    <DataGrid columns={columns} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} showTotals {...props} />,
  );
}

function renderTree(props: Partial<Parameters<typeof TreeDataGrid<Row>>[0]> = {}) {
  return render(
    <TreeDataGrid columns={columns} data={rows} getRowId={(r) => r.id} getChildren={() => undefined} showTotals {...props} />,
  );
}

/** Every `<tr>` of the grid: header, body and totals rows. */
const allRows = () => screen.getAllByRole("row");

describe("columnDividers", () => {
  it("DataGrid draws vertical lines in the header, body and totals rows by default", () => {
    renderFlat();
    for (const row of allRows()) expect(row).toHaveClass("divide-x");
  });

  it("DataGrid leaves only the horizontal separators when columnDividers is false", () => {
    renderFlat({ columnDividers: false });
    expect(allRows().length).toBeGreaterThan(3);
    for (const row of allRows()) {
      expect(row).not.toHaveClass("divide-x");
      expect(row).not.toHaveClass("divide-[color:var(--grid-column-border,var(--border))]");
    }
    for (const row of screen.getAllByTestId(/^row-/)) {
      for (const cell of within(row).getAllByRole("cell")) expect(cell).toHaveClass("border-b");
    }
  });

  it("DataGrid keeps the zebra stripe and a caller's row class without dividers", () => {
    renderFlat({ columnDividers: false, getRowProps: (r) => (r.id === "3" ? { className: "custom-row" } : {}) });
    const [first, second, third] = screen.getAllByTestId(/^row-/);
    expect(first).not.toHaveClass("bg-foreground/5");
    expect(second).toHaveClass("bg-foreground/5");
    expect(third).toHaveClass("custom-row");
    for (const row of [first!, second!, third!]) expect(row).not.toHaveClass("divide-x");
  });

  it("TreeDataGrid draws vertical lines by default and drops them when columnDividers is false", () => {
    const { unmount } = renderTree();
    for (const row of allRows()) expect(row).toHaveClass("divide-x");
    unmount();

    renderTree({ columnDividers: false });
    expect(allRows().length).toBeGreaterThan(3);
    for (const row of allRows()) expect(row).not.toHaveClass("divide-x");
    for (const row of screen.getAllByRole("row").slice(1, 4)) expect(row).toHaveClass("border-b");
  });
});
