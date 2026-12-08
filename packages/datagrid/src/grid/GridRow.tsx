import { ChevronRightIcon } from "@heroicons/react/24/outline";
import type { Row as TanstackRow, RowData } from "@tanstack/react-table";
import { flexRender } from "@tanstack/react-table";
import type { CSSProperties, ReactElement, ReactNode } from "react";
import { memo } from "react";
import { Button } from "../components/ui/button";
import type { Translate } from "../i18n/messages";
import { ACTIVE_ROW_CLASS, activeRowProps } from "../lib/activeRow";
import { cn, stopRowClick } from "../lib/utils";
import { GRID_ROW_BORDER_B } from "../lib/gridTheme";
import type { RowActionsHandle } from "../menu/RowActionsMenu";
import { RowActionsTrigger } from "../menu/RowActionsMenu";
import type { MenuItem } from "../menu/types";
import type { GridTableFeatures } from "./tableFeatures";

interface StructuralCellProps {
  className: string;
  classNameOdd: string;
  style: CSSProperties;
}

export interface BodyCellProps {
  className: string;
  classNameOdd: string;
  style?: CSSProperties;
}

export interface GridRowProps<TRow extends RowData> {
  row: TanstackRow<GridTableFeatures, TRow>;
  /** Position in the (virtualized) render list, read back by the virtualizer's `measureElement`. */
  dataIndex: number;
  measureRef: ((el: Element | null) => void) | undefined;
  rowTestId: string;
  /** What `getRowProps` returned for this row; compared shallowly. */
  rowProps: Record<string, unknown> | undefined;
  isOdd: boolean;
  isActive: boolean;
  /** `undefined`: no `activeRowId` given; otherwise whether this grid has an active-row concept (an id or `null`). */
  hasActiveRowState: boolean;
  onActiveRowChange: ((id: string | null) => void) | undefined;
  dividerX: string | undefined;
  oddRowClass: string;
  hasCellEditing: boolean;
  /** Pinned/resizing per-column cell props; a new map whenever the columns or their widths change. */
  bodyCellProps: ReadonlyMap<string, BodyCellProps>;
  /** The visible-column list the row's cells were built from. */
  columnsKey: unknown;
  /** Live inline/cell-editing contexts. Cells read them through refs at render time, so a changed one must re-render the row; undefined when the mode is off. */
  editingCtx: unknown;
  cellEditingCtx: unknown;
  atomicGesture: unknown;
  bodyCellBaseClass: string;
  showDetailColumn: boolean;
  isExpanded: boolean;
  /** Only passed while the row is expanded, so an inline `renderDetail` doesn't re-render collapsed rows. */
  renderDetail: ((row: TRow) => ReactNode) | undefined;
  totalColumnCount: number;
  detailCellProps: StructuralCellProps;
  onToggleExpanded: (id: string) => void;
  showSelectionColumn: boolean;
  selected: boolean;
  singleSelect: boolean;
  selectionGroupName: string;
  selectionCellProps: StructuralCellProps;
  onToggleSelected: (id: string) => void;
  rowActions: readonly MenuItem<TRow>[] | undefined;
  rowActionsHandle: RowActionsHandle<TRow>;
  rowActionsCellProps: StructuralCellProps;
  t: Translate;
}

// Fresh per `getRowProps()` call, so compare its keys' values, and one level into plain objects (an inline `style`).
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
}

function shallowEqualRecord(a: Record<string, unknown> | undefined, b: Record<string, unknown> | undefined, deep: boolean): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const aKeys = Object.keys(a);
  if (aKeys.length !== Object.keys(b).length) return false;
  for (const key of aKeys) {
    if (!(key in b)) return false;
    const x = a[key];
    const y = b[key];
    if (Object.is(x, y)) continue;
    if (deep && isPlainObject(x) && isPlainObject(y) && shallowEqualRecord(x, y, false)) continue;
    return false;
  }
  return true;
}

function propsAreEqual<TRow extends RowData>(prev: GridRowProps<TRow>, next: GridRowProps<TRow>): boolean {
  for (const key of Object.keys(next) as (keyof GridRowProps<TRow>)[]) {
    if (key === "rowProps") {
      if (!shallowEqualRecord(prev.rowProps, next.rowProps, true)) return false;
    } else if (!Object.is(prev[key], next[key])) return false;
  }
  return true;
}

/**
 * One body row (`<tbody>` with its `<tr>` and optional detail row). A memoized component so that a
 * scroll commit, a selection toggle or a resize tick only re-renders the rows whose own inputs
 * changed instead of every mounted row; everything that varies per row arrives as a primitive or a
 * stable reference.
 */
function GridRowImpl<TRow extends RowData>({
  row,
  dataIndex,
  measureRef,
  rowTestId,
  rowProps,
  isOdd,
  isActive,
  hasActiveRowState,
  onActiveRowChange,
  dividerX,
  oddRowClass,
  hasCellEditing,
  bodyCellProps,
  bodyCellBaseClass,
  showDetailColumn,
  isExpanded,
  renderDetail,
  totalColumnCount,
  detailCellProps,
  onToggleExpanded,
  showSelectionColumn,
  selected,
  singleSelect,
  selectionGroupName,
  selectionCellProps,
  onToggleSelected,
  rowActions,
  rowActionsHandle,
  rowActionsCellProps,
  t,
}: GridRowProps<TRow>): ReactElement {
  // Each row gets its own `<tbody>` (a `<table>` can hold more than one)
  // instead of every row sharing one big one — a virtualizer's
  // `measureElement` observes exactly one DOM node per index, and a
  // `<tbody>`'s own bounding rect already reflects the combined height of
  // every `<tr>` inside it, INCLUDING an expanded detail row right below
  // it. Measuring the row's own `<tr>` alone (the alternative) would never
  // notice the detail panel's height at all once virtualized.
  const activeRowId = hasActiveRowState ? (isActive ? row.id : null) : undefined;
  return (
    <tbody ref={measureRef} data-index={dataIndex}>
      <tr
        {...rowProps}
        {...activeRowProps(row.id, activeRowId, onActiveRowChange, rowProps)}
        data-testid={rowTestId}
        // `cn()` (clsx+twMerge) is only needed here when a caller-supplied
        // `getRowProps().className` might itself carry a conflicting
        // `bg-*` utility that needs resolving against the zebra stripe —
        // the overwhelmingly common case (no `getRowProps` at all) skips
        // straight to a plain string, avoiding that per-row allocation
        // for every grid that doesn't use the feature.
        // The caller's class (then the active wash) comes after the zebra
        // stripe so twMerge keeps *its* `bg-*` on odd rows too.
        className={
          rowProps?.className || isActive
            ? cn(
                dividerX,
                isOdd && "bg-foreground/5",
                rowProps?.className as string | undefined,
                isActive && ACTIVE_ROW_CLASS,
              )
            : isOdd
              ? oddRowClass
              : dividerX
        }
      >
        {showDetailColumn && (
          <td className={isOdd ? detailCellProps.classNameOdd : detailCellProps.className} style={detailCellProps.style}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t(isExpanded ? "grid.collapseRow" : "grid.expandRow", { id: row.id })}
              aria-expanded={isExpanded}
              onClick={(event) => {
                stopRowClick(event);
                onToggleExpanded(row.id);
              }}
            >
              <ChevronRightIcon className={`h-4 w-4 transition-transform${isExpanded ? " rotate-90" : ""}`} aria-hidden />
            </Button>
          </td>
        )}
        {showSelectionColumn && (
          <td className={isOdd ? selectionCellProps.classNameOdd : selectionCellProps.className} style={selectionCellProps.style}>
            <input
              type={singleSelect ? "radio" : "checkbox"}
              name={singleSelect ? selectionGroupName : undefined}
              className="h-4 w-4 accent-primary dark:accent-ring"
              aria-label={t("grid.selectRow", { id: row.id })}
              checked={selected}
              onClick={stopRowClick}
              onChange={() => onToggleSelected(row.id)}
            />
          </td>
        )}
        {/* getVisibleCells() moved behind columnVisibilityFeature in
            v9, which isn't registered here — visibility is already
            resolved above via `visibleColumns`, so every column
            reaching the table is meant to render; getAllCells() is
            the core-only equivalent for that already-filtered set. */}
        {row.getAllCells().map((cell) => {
          const cellProps = bodyCellProps.get(cell.column.id);
          return (
            <td
              key={cell.id}
              style={cellProps?.style}
              className={(isOdd ? cellProps?.classNameOdd : cellProps?.className) ?? bodyCellBaseClass}
              // Only present under `cellEditing` — the anchor `handleCellMouseDown`/
              // the window drag listener/`SelectionOverlay` all look these up by
              // attribute selector; see `useCellSelection`'s own doc for why
              // row-id/column-id (not DOM index) is the addressing scheme.
              data-cell-row={hasCellEditing ? row.id : undefined}
              data-cell-col={hasCellEditing ? cell.column.id : undefined}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </td>
          );
        })}
        {rowActions && (
          <td className={isOdd ? rowActionsCellProps.classNameOdd : rowActionsCellProps.className} style={rowActionsCellProps.style}>
            <RowActionsTrigger
              handle={rowActionsHandle}
              items={rowActions}
              row={row.original}
              triggerLabel={t("grid.rowActionsFor", { id: row.id })}
            />
          </td>
        )}
      </tr>
      {showDetailColumn && isExpanded && renderDetail && (
        <tr data-testid={`${rowTestId}-detail`}>
          <td colSpan={totalColumnCount} className={`${GRID_ROW_BORDER_B} p-2`}>
            {renderDetail(row.original)}
          </td>
        </tr>
      )}
    </tbody>
  );
}

export const GridRow = memo(GridRowImpl, propsAreEqual) as typeof GridRowImpl;
