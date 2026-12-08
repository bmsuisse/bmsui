import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import { DataGrid } from "../../src/grid/DataGrid";
import { TreeDataGrid } from "../../src/tree/TreeDataGrid";

interface Row {
  id: string;
  name: string;
  amount: number;
}

const rows: Row[] = [{ id: "1", name: "Alpha", amount: 10 }];

const columns: ColumnDef<Row>[] = [
  { id: "name", type: "string", header: "Name", accessorKey: "name" },
  { id: "amount", type: "number", header: "Amount", accessorKey: "amount", summary: () => 10 },
];

const HEADER_BG = "bg-[color:var(--grid-header-bg,var(--muted))]";
const HEADER_WEIGHT = "font-[weight:var(--grid-header-font-weight,500)]";
const HEADER_BORDER = "border-b-[color:var(--grid-header-border,var(--border))]";
const ROW_BORDER = "border-b-[color:var(--grid-border,var(--border))]";

describe("grid theme tokens", () => {
  it("DataGrid header, totals and body read the tokens, with fallbacks to the previous look", () => {
    render(<DataGrid columns={columns} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} showTotals />);
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveClass(
      HEADER_BG,
      HEADER_WEIGHT,
      HEADER_BORDER,
      "text-[color:var(--grid-header-foreground,inherit)]",
      "text-[length:var(--grid-header-font-size,inherit)]",
    );
    expect(screen.getByRole("cell", { name: "Alpha" })).toHaveClass(ROW_BORDER);
    expect(screen.getByText("10", { selector: "tfoot td" })).toHaveClass(HEADER_BG, HEADER_WEIGHT);
  });

  it("the table text size is themed, keeping text-sm's line height", () => {
    render(<DataGrid columns={columns} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} />);
    expect(screen.getByRole("table")).toHaveClass("text-sm", "[font-size:var(--grid-font-size,0.875rem)]");
  });

  it("a column's headerClassName beats the themed weight and size", () => {
    const styled: ColumnDef<Row>[] = [
      { id: "name", type: "string", header: "Name", accessorKey: "name", headerClassName: "font-bold text-lg" },
      columns[1] as ColumnDef<Row>,
    ];
    render(<DataGrid columns={styled} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} />);
    const header = screen.getByRole("columnheader", { name: /Name/ });
    expect(header).toHaveClass("font-bold", "text-lg");
    expect(header).not.toHaveClass(HEADER_WEIGHT);
  });

  it("TreeDataGrid header and body read the same tokens", () => {
    render(<TreeDataGrid columns={columns} data={rows} getRowId={(r) => r.id} getChildren={() => undefined} />);
    expect(screen.getByRole("columnheader", { name: /Name/ })).toHaveClass(HEADER_BG, HEADER_WEIGHT);
    expect(screen.getAllByRole("row")[1]).toHaveClass(ROW_BORDER);
  });
});
