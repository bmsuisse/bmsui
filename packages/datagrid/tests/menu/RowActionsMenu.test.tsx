import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import { DataGrid } from "../../src/grid/DataGrid";
import type { MenuItem } from "../../src/menu/types";
import { TreeDataGrid } from "../../src/tree/TreeDataGrid";

interface Row {
  id: string;
  name: string;
  archived: boolean;
}

const rows: Row[] = [
  { id: "1", name: "Charlie", archived: false },
  { id: "2", name: "Alice", archived: true },
  { id: "3", name: "Bob", archived: false },
];

const columns: ColumnDef<Row>[] = [{ id: "name", type: "string", header: "Name", accessorKey: "name" }];

function renderGrid(rowActions: MenuItem<Row>[]) {
  return render(
    <DataGrid columns={columns} dataSource={{ mode: "client", data: rows }} getRowId={(row) => row.id} rowActions={rowActions} />,
  );
}

describe("rowActions menu (one shared menu for all rows)", () => {
  it("opens only the clicked row's actions and passes that row to onSelect", async () => {
    const onSelect = vi.fn();
    renderGrid([{ id: "edit", label: "Edit", onSelect }]);

    await userEvent.click(screen.getByRole("button", { name: "Row actions for 2" }));
    expect(await screen.findAllByRole("menu")).toHaveLength(1);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));

    expect(onSelect).toHaveBeenCalledWith({ row: rows[1] });
  });

  it("marks the trigger as a menu button and reflects the open state on the active row only", async () => {
    renderGrid([{ id: "edit", label: "Edit", onSelect: vi.fn() }]);
    const first = screen.getByRole("button", { name: "Row actions for 1" });
    const second = screen.getByRole("button", { name: "Row actions for 2" });
    expect(first).toHaveAttribute("aria-haspopup", "menu");
    expect(first).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(second);
    await screen.findByRole("menu");

    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("data-state", "open");
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(first).toHaveAttribute("data-state", "closed");
  });

  it.each([["{Enter}"], [" "], ["{ArrowDown}"]])("opens from the keyboard with %j and returns focus to the trigger on Escape", async (key) => {
    renderGrid([{ id: "edit", label: "Edit", onSelect: vi.fn() }]);
    const trigger = screen.getByRole("button", { name: "Row actions for 3" });
    trigger.focus();

    await userEvent.keyboard(key);
    expect(await screen.findByRole("menuitem", { name: "Edit" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });

  it("evaluates visible/disabled per row and omits the trigger when nothing is visible", async () => {
    const rowActions: MenuItem<Row>[] = [
      { id: "restore", label: "Restore", visible: (ctx) => ctx.row?.archived === true, onSelect: vi.fn() },
      { id: "delete", label: "Delete", disabled: (ctx) => ctx.row?.name === "Bob", onSelect: vi.fn() },
    ];
    renderGrid(rowActions);

    await userEvent.click(screen.getByRole("button", { name: "Row actions for 2" }));
    expect(await screen.findByRole("menuitem", { name: "Restore" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());

    await userEvent.click(screen.getByRole("button", { name: "Row actions for 3" }));
    expect(screen.queryByRole("menuitem", { name: "Restore" })).not.toBeInTheDocument();
    expect(await screen.findByRole("menuitem", { name: "Delete" })).toHaveAttribute("aria-disabled", "true");
  });

  it("renders no trigger for a row whose items are all hidden", () => {
    renderGrid([{ id: "restore", label: "Restore", visible: (ctx) => ctx.row?.archived === true, onSelect: vi.fn() }]);
    expect(screen.queryByRole("button", { name: "Row actions for 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Row actions for 2" })).toBeInTheDocument();
  });

  it("does not bubble the trigger click to a getRowProps row onClick", async () => {
    const onRowClick = vi.fn();
    render(
      <DataGrid
        columns={columns}
        dataSource={{ mode: "client", data: rows }}
        getRowId={(row) => row.id}
        getRowProps={() => ({ onClick: onRowClick })}
        rowActions={[{ id: "edit", label: "Edit", onSelect: vi.fn() }]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Row actions for 1" }));
    await screen.findByRole("menu");
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("works the same in TreeDataGrid", async () => {
    const onSelect = vi.fn();
    render(
      <TreeDataGrid
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        getChildren={() => undefined}
        rowActions={[{ id: "edit", label: "Edit", onSelect }]}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Row actions for 3" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    expect(onSelect).toHaveBeenCalledWith({ row: rows[2] });
  });
});
