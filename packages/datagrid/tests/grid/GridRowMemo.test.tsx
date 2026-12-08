import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import { DataGrid } from "../../src/grid/DataGrid";

interface Row {
  id: string;
  name: string;
}

const rows: Row[] = Array.from({ length: 5 }, (_, i) => ({ id: String(i + 1), name: `Name ${i + 1}` }));

function makeColumns(calls: Map<string, number>): ColumnDef<Row>[] {
  return [
    {
      id: "name",
      type: "string",
      header: "Name",
      accessorKey: "name",
      cell: (value, row) => {
        calls.set(row.id, (calls.get(row.id) ?? 0) + 1);
        return String(value);
      },
    },
  ];
}

describe("DataGrid row memoization", () => {
  it("re-renders only the toggled row on a controlled selection change, and toggles against the latest selection", async () => {
    const calls = new Map<string, number>();
    const columns = makeColumns(calls);
    let selected: ReadonlySet<string> = new Set();
    function Harness() {
      const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
      selected = ids;
      return (
        <DataGrid
          columns={columns}
          dataSource={{ mode: "client", data: rows }}
          getRowId={(r) => r.id}
          selectedIds={ids}
          onSelectedIdsChange={setIds}
        />
      );
    }
    render(<Harness />);
    calls.clear();

    await userEvent.click(screen.getByRole("checkbox", { name: "Select row 2" }));
    expect([...calls.keys()]).toEqual(["2"]);
    expect(screen.getByRole("checkbox", { name: "Select row 2" })).toBeChecked();

    // Row 4's handler was never re-created since the first click, yet must see row 2 as selected.
    await userEvent.click(screen.getByRole("checkbox", { name: "Select row 4" }));
    expect([...selected].sort()).toEqual(["2", "4"]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select row 2" }));
    expect([...selected]).toEqual(["4"]);
  });

  it("re-renders only the active row when activeRowId changes and reports changes with the latest callback", async () => {
    const calls = new Map<string, number>();
    const columns = makeColumns(calls);
    const seen: (string | null)[] = [];
    function Harness() {
      const [active, setActive] = useState<string | null>(null);
      return (
        <DataGrid
          columns={columns}
          dataSource={{ mode: "client", data: rows }}
          getRowId={(r) => r.id}
          activeRowId={active}
          onActiveRowChange={(id) => {
            seen.push(id);
            setActive(id);
          }}
        />
      );
    }
    render(<Harness />);
    calls.clear();

    await userEvent.click(screen.getByText("Name 3"));
    expect([...calls.keys()]).toEqual(["3"]);
    expect(screen.getByTestId("row-3")).toHaveAttribute("data-active", "true");
    await userEvent.click(screen.getByText("Name 1"));
    expect(seen).toEqual(["3", "1"]);
    expect(screen.getByTestId("row-3")).not.toHaveAttribute("data-active");
    expect(screen.getByTestId("row-1")).toHaveAttribute("data-active", "true");
  });

  it("applies a changed getRowProps result (className, style, handler) to its row", async () => {
    const columns = makeColumns(new Map());
    const clicked: string[] = [];
    function Harness() {
      const [flagged, setFlagged] = useState("");
      return (
        <>
          <button onClick={() => setFlagged("2")}>flag</button>
          <DataGrid
            columns={columns}
            dataSource={{ mode: "client", data: rows }}
            getRowId={(r) => r.id}
            getRowProps={(r) => ({
              className: r.id === flagged ? "flagged" : undefined,
              style: { opacity: r.id === flagged ? 0.5 : 1 },
              onClick: () => clicked.push(`${r.id}:${flagged}`),
            })}
          />
        </>
      );
    }
    render(<Harness />);
    expect(screen.getByTestId("row-2")).not.toHaveClass("flagged");
    await userEvent.click(screen.getByText("flag"));
    expect(screen.getByTestId("row-2")).toHaveClass("flagged");
    expect(screen.getByTestId("row-2").style.opacity).toBe("0.5");
    expect(screen.getByTestId("row-1")).not.toHaveClass("flagged");
    await userEvent.click(screen.getByText("Name 1"));
    expect(clicked).toEqual(["1:2"]);
  });

  it("shows the current renderDetail output for an expanded row and the latest expansion set on toggle", async () => {
    const columns = makeColumns(new Map());
    function Harness() {
      const [label, setLabel] = useState("A");
      return (
        <>
          <button onClick={() => setLabel("B")}>relabel</button>
          <DataGrid
            columns={columns}
            dataSource={{ mode: "client", data: rows }}
            getRowId={(r) => r.id}
            renderDetail={(r) => `detail ${label} ${r.id}`}
          />
        </>
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getByRole("button", { name: "Expand row 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Expand row 3" }));
    expect(screen.getByText("detail A 1")).toBeInTheDocument();
    expect(screen.getByText("detail A 3")).toBeInTheDocument();
    await userEvent.click(screen.getByText("relabel"));
    expect(screen.getByText("detail B 1")).toBeInTheDocument();
    expect(screen.getByText("detail B 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Collapse row 1" }));
    expect(screen.queryByText("detail B 1")).not.toBeInTheDocument();
    expect(screen.getByText("detail B 3")).toBeInTheDocument();
  });

  it("re-renders every row when the columns change", () => {
    const calls = new Map<string, number>();
    const { rerender } = render(
      <DataGrid columns={makeColumns(calls)} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} />,
    );
    calls.clear();
    act(() => {
      rerender(<DataGrid columns={makeColumns(calls)} dataSource={{ mode: "client", data: rows }} getRowId={(r) => r.id} />);
    });
    expect(calls.size).toBe(rows.length);
  });
});
