import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMemo, useState } from "react";
import { describe, expect, it } from "vitest";
import type { ColumnDef } from "../../src/column/types";
import { TreeDataGrid } from "../../src/tree/TreeDataGrid";

interface Node {
  id: string;
  name: string;
  children?: Node[];
}

const data: Node[] = [
  { id: "a", name: "Alpha", children: [{ id: "a1", name: "Alpha One" }] },
  { id: "b", name: "Beta" },
  { id: "c", name: "Gamma" },
  { id: "d", name: "Delta" },
];

describe("TreeDataGrid row memoization", () => {
  it("re-renders only the toggled row on a selection change and toggles against the latest selection", async () => {
    const calls = new Map<string, number>();
    const columns: ColumnDef<Node>[] = [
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
    let selected: ReadonlySet<string> = new Set();
    function Harness() {
      const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
      selected = ids;
      const getRowId = useMemo(() => (n: Node) => n.id, []);
      const getChildren = useMemo(() => (n: Node) => n.children, []);
      return (
        <TreeDataGrid
          columns={columns}
          data={data}
          getRowId={getRowId}
          getChildren={getChildren}
          selectedIds={ids}
          onSelectedIdsChange={setIds}
        />
      );
    }
    render(<Harness />);
    calls.clear();

    await userEvent.click(screen.getByRole("checkbox", { name: "Select row b" }));
    expect([...calls.keys()]).toEqual(["b"]);
    await userEvent.click(screen.getByRole("checkbox", { name: "Select row d" }));
    expect([...selected].sort()).toEqual(["b", "d"]);
  });

  it("expands and collapses a row, rendering its children from the fresh flattened list", async () => {
    render(<TreeDataGrid columns={[{ id: "name", type: "string", header: "Name", accessorKey: "name" }]} data={data} getRowId={(n) => n.id} getChildren={(n) => n.children} />);
    await userEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(screen.getByText("Alpha One")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Collapse" }));
    expect(screen.queryByText("Alpha One")).not.toBeInTheDocument();
  });
});
