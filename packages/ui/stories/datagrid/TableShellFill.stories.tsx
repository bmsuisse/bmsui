import type { Meta, StoryObj } from "@storybook/react-vite";
import { DataGrid } from "@bmsuisse/datagrid";
import { TableResultCount, TableShell, TableToolbar, useFillBodyHeight, useMediaQuery } from "@bmsuisse/ui";
import { getOrderId, makeOrders, orderColumns } from "./sampleData";

const meta: Meta = {
  title: "DataGrid/Fill the page height",
  // The page itself is the story: a flex column that is `100dvh` tall from `lg` up.
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

const rows = makeOrders(400);

function FillPage() {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  // `enabled` off below lg: the grid has no maxBodyHeight there and grows with its rows, the page scrolls.
  const { ref, height } = useFillBodyHeight<HTMLDivElement>({ min: 160, enabled: isDesktop });
  return (
    // The Storybook decorator adds a 16px margin, so subtract its 2x16px: the panel keeps 16px on every side.
    <div className="flex flex-col lg:h-[calc(100dvh-2rem)]">
      <TableShell fill="lg" toolbar={<TableToolbar title="Orders" />} meta={<TableResultCount shown={rows.length} />}>
        <div ref={ref} className="min-h-0 flex-1">
          <DataGrid
            columns={orderColumns}
            dataSource={{ mode: "client", data: rows }}
            getRowId={getOrderId}
            showPagination={false}
            virtualize={height === undefined ? undefined : { maxBodyHeight: height, threshold: 0, estimatedRowHeight: 41 }}
          />
        </div>
      </TableShell>
    </div>
  );
}

/**
 * The real use case: a virtualised `DataGrid` (400 rows) in a `TableShell fill="lg"`, its `maxBodyHeight`
 * fed by `useFillBodyHeight`. From `lg` up the panel runs to the bottom of the viewport (16px margin) and the
 * rows scroll inside it; below `lg` it flows at natural height and the page scrolls.
 */
export const DataGridFillsThePage: Story = {
  render: () => <FillPage />,
};
