import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import type { GridState } from "../../src/filter/types";
import { DataGrid } from "../../src/grid/DataGrid";

interface Row {
  id: string;
  name: string;
}

const columns: ColumnDef<Row>[] = [
  { id: "name", type: "string", header: "Name", accessorKey: "name", sortable: true, filterable: true },
];

function makeRows(n: number): Row[] {
  return Array.from({ length: n }, (_, i) => ({ id: String(i), name: `Item ${String(i).padStart(5, "0")}` }));
}

const state = (extra: Partial<GridState>): GridState => ({ filter: null, sort: [], page: 0, pageSize: 20, ...extra });
const byName = (value: string): GridState["filter"] => ({
  logic: "and",
  filters: [{ field: "name", operator: "eq", value }],
});
const rowIds = () => screen.queryAllByTestId(/^row-/).map((el) => el.getAttribute("data-testid"));

describe("DataGrid client-mode filtering on a large grid", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("applies a filter change after a pause, but a sort change immediately", () => {
    const data = makeRows(6000);
    const { rerender } = render(<DataGrid columns={columns} getRowId={(r) => r.id} dataSource={{ mode: "client", data }} gridState={state({})} />);
    expect(rowIds()).toHaveLength(20);

    rerender(<DataGrid columns={columns} getRowId={(r) => r.id} dataSource={{ mode: "client", data }} gridState={state({ filter: byName("Item 00007") })} />);
    expect(rowIds()).toHaveLength(20);
    act(() => void vi.advanceTimersByTime(500));
    expect(rowIds()).toEqual(["row-7"]);

    rerender(
      <DataGrid getRowId={(r) => r.id}
        columns={columns}
        dataSource={{ mode: "client", data }}
        gridState={state({ filter: byName("Item 00007"), sort: [{ field: "name", dir: "desc" }] })}
      />,
    );
    expect(rowIds()).toEqual(["row-7"]);
    rerender(
      <DataGrid columns={columns} getRowId={(r) => r.id} dataSource={{ mode: "client", data }} gridState={state({ sort: [{ field: "name", dir: "desc" }] })} />,
    );
    act(() => void vi.advanceTimersByTime(500));
    expect(rowIds()[0]).toBe("row-5999");
  });

  it("applies filter changes synchronously on a small grid", () => {
    const data = makeRows(50);
    const { rerender } = render(<DataGrid columns={columns} getRowId={(r) => r.id} dataSource={{ mode: "client", data }} gridState={state({})} />);
    rerender(<DataGrid columns={columns} getRowId={(r) => r.id} dataSource={{ mode: "client", data }} gridState={state({ filter: byName("Item 00007") })} />);
    expect(rowIds()).toEqual(["row-7"]);
  });
});
