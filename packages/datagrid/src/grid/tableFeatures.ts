import { columnResizingFeature, columnSizingFeature, tableFeatures } from "@tanstack/react-table";

// `<DataGrid>` never uses TanStack's own sorted/filtered/paginated row
// models — `useGridState`/`processClientData` own all of that (see their
// module docs) — so no stock row-model features are registered here, only
// the automatic core row model. `columnSizingFeature`/`columnResizingFeature`
// are the exception: `enableColumnResizing` (a table-level option, not a
// stock row model) gates whether they actually do anything, so registering
// them unconditionally costs nothing when a given <DataGrid> doesn't use
// resize. Declared once at module scope, per TanStack's own guidance, rather
// than recreated on every render.
export const gridTableFeatures = tableFeatures({ columnSizingFeature, columnResizingFeature });
export type GridTableFeatures = typeof gridTableFeatures;

