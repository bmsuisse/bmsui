import { ArrowPathIcon, ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import type { ReactElement, ReactNode } from "react";
import { memo } from "react";
import type { ColumnDef } from "../column/types";
import { getColumnValue } from "../column/types";
import { GridInlineError, type GridStatusLabels } from "../components/status";
import { Checkbox } from "../components/ui/checkbox";
import type { EditingCellContext } from "../edit/editingState";
import { renderEditableCell } from "../edit/renderEditableCell";
import type { Translate } from "../i18n/messages";
import { ACTIVE_ROW_CLASS, activeRowProps } from "../lib/activeRow";
import { SELECTION_COLUMN_WIDTH } from "../lib/structuralColumns";
import { cn, stopRowClick } from "../lib/utils";
import type { RowActionsHandle } from "../menu/RowActionsMenu";
import { RowActionsTrigger } from "../menu/RowActionsMenu";
import type { MenuItem } from "../menu/types";
import type { FlatTreeRow } from "./flattenTree";

export function renderCell<TRow>(
  column: ColumnDef<TRow>,
  row: TRow,
  editingCtx: EditingCellContext<TRow> | undefined,
): ReactNode {
  return renderEditableCell(column, row, getColumnValue(column, row), editingCtx);
}

interface TreeCellProps<TRow> {
  flatRow: FlatTreeRow<TRow>;
  column: ColumnDef<TRow>;
  hasAnyChildren: boolean;
  indentSize: number;
  isLoading: boolean;
  error: string | undefined;
  labels: GridStatusLabels | undefined;
  onToggle: () => void;
  onRetry: () => void;
  editingCtx: EditingCellContext<TRow> | undefined;
  t: Translate;
}

function TreeCell<TRow>({
  flatRow,
  column,
  hasAnyChildren,
  indentSize,
  isLoading,
  error,
  labels,
  onToggle,
  onRetry,
  editingCtx,
  t,
}: TreeCellProps<TRow>): ReactElement {
  return (
    <div className="flex items-center gap-1" style={{ paddingLeft: flatRow.depth * indentSize }}>
      {flatRow.hasChildren ? (
        <button
          type="button"
          onClick={(event) => {
            stopRowClick(event);
            onToggle();
          }}
          disabled={isLoading}
          aria-label={t(flatRow.isExpanded ? "grid.collapse" : "grid.expand")}
          aria-expanded={flatRow.isExpanded}
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring text-muted-foreground hover:text-foreground disabled:opacity-50"
        >
          {isLoading ? (
            <ArrowPathIcon className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : flatRow.isExpanded ? (
            <ChevronDownIcon className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      ) : hasAnyChildren || flatRow.depth > 0 ? (
        <span className="h-4 w-4 shrink-0" aria-hidden="true" />
      ) : null}
      {/* `min-w-0 flex-1` (added alongside editing support) lets this span
          actually shrink/grow within the flex row instead of relying on its
          content's natural size — needed for the default editors' own
          `w-full` inputs to size correctly next to the indentation/chevron;
          `truncate` still applies to (and only visibly affects) static text
          content, same as before. */}
      <span className="min-w-0 flex-1 truncate">{renderCell(column, flatRow.row, editingCtx)}</span>
      {/* Rendered on the parent row itself rather than as a synthetic extra
          row, so the flattened row count (and the virtualizer's count) never
          has to account for error state — see useTreeState's module doc for
          why a failed fetch surfaces via errorIds instead of throwing. */}
      {flatRow.isExpanded && error && labels ? (
        <GridInlineError
          error={{ message: labels.nodeLoadFailed, details: error }}
          onRetry={onRetry}
          labels={labels}
          className="ml-1 shrink-0"
        />
      ) : null}
    </div>
  );
}


export interface TreeGridRowProps<TRow> {
  flatRow: FlatTreeRow<TRow>;
  /** Position in the flattened list: the zebra stripe and the `data-index` the virtualizer reads back. */
  index: number;
  measureRef: ((el: Element | null) => void) | undefined;
  /** What `getRowProps` returned for this row; compared shallowly. */
  rowProps: Record<string, unknown> | undefined;
  rowTestId: string;
  isOdd: boolean;
  isActive: boolean;
  hasActiveRowState: boolean;
  onActiveRowChange: ((id: string | null) => void) | undefined;
  bodyRowClass: string;
  oddBodyRowClass: string;
  showSelectionColumn: boolean;
  selectionChecked: boolean | "indeterminate";
  selectionDisabled: boolean;
  onToggleSelected: (id: string) => void;
  visibleColumns: readonly ColumnDef<TRow>[];
  bodyTdClassByColumn: ReadonlyMap<string, string>;
  treeColId: string | undefined;
  hasAnyChildren: boolean;
  indentSize: number;
  isLoading: boolean;
  error: string | undefined;
  /** Only passed while the row shows its load error. */
  labels: GridStatusLabels | undefined;
  onToggleRow: (flatRow: FlatTreeRow<TRow>) => void;
  onRetryRow: (row: TRow) => void;
  /** Live inline-editing context (a fresh object per grid render while `editing` is on, so editing re-renders the rows); undefined otherwise. */
  editingCtx: EditingCellContext<TRow> | undefined;
  rowActions: readonly MenuItem<TRow>[] | undefined;
  rowActionsHandle: RowActionsHandle<TRow>;
  cellPad: string;
  t: Translate;
}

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

// `flattenTree` builds new `FlatTreeRow` objects on every expand/collapse, so compare their fields.
function sameFlatRow<TRow>(a: FlatTreeRow<TRow>, b: FlatTreeRow<TRow>): boolean {
  return (
    a === b ||
    (a.id === b.id && a.row === b.row && a.depth === b.depth && a.hasChildren === b.hasChildren && a.isExpanded === b.isExpanded)
  );
}

function propsAreEqual<TRow>(prev: TreeGridRowProps<TRow>, next: TreeGridRowProps<TRow>): boolean {
  for (const key of Object.keys(next) as (keyof TreeGridRowProps<TRow>)[]) {
    if (key === "rowProps") {
      if (!shallowEqualRecord(prev.rowProps, next.rowProps, true)) return false;
    } else if (key === "flatRow") {
      if (!sameFlatRow(prev.flatRow, next.flatRow)) return false;
    } else if (!Object.is(prev[key], next[key])) return false;
  }
  return true;
}

/** One body row of `<TreeDataGrid>`, memoized so scroll commits and selection/expansion changes only re-render the rows whose own inputs changed. */
function TreeGridRowImpl<TRow>({
  flatRow,
  index,
  measureRef,
  rowProps,
  rowTestId,
  isOdd,
  isActive,
  hasActiveRowState,
  onActiveRowChange,
  bodyRowClass,
  oddBodyRowClass,
  showSelectionColumn,
  selectionChecked,
  selectionDisabled,
  onToggleSelected,
  visibleColumns,
  bodyTdClassByColumn,
  treeColId,
  hasAnyChildren,
  indentSize,
  isLoading,
  error,
  labels,
  onToggleRow,
  onRetryRow,
  editingCtx,
  rowActions,
  rowActionsHandle,
  cellPad,
  t,
}: TreeGridRowProps<TRow>): ReactElement {
  const activeRowId = hasActiveRowState ? (isActive ? flatRow.id : null) : undefined;
  return (
    <tr
      ref={measureRef}
      {...rowProps}
      {...activeRowProps(flatRow.id, activeRowId, onActiveRowChange, rowProps)}
      // Required by `@tanstack/react-virtual`'s `measureElement` (wired
      // via `measureRef`): it reads this attribute back off the
      // measured node to know which row it just measured. Without it,
      // `indexFromElement` falls back to -1 for every row (logging its own
      // "Missing attribute name 'data-index={index}' on measured element"
      // warning), which the virtualizer's `resizeItem` then discards
      // outright (`index < 0` bails before recording the size) — so a
      // row's real rendered height, e.g. this one growing well past
      // `estimatedRowHeight` once a caller renders an expanded editor
      // inside a cell, never overwrites the estimate. The virtualizer's
      // start/end offsets then drift from the real DOM layout as more
      // dynamically-sized rows accumulate, which can push a still-relevant
      // row out of the computed visible range — unmounting it (and
      // anything with local state/focus inside it) even though it's still
      // meant to be on screen.
      data-index={index}
      data-testid={rowTestId}
      // Same reasoning as <DataGrid>'s own row className: full `cn()`
      // conflict resolution is only needed when a caller-supplied
      // `getRowProps().className` might collide with the zebra stripe's
      // `bg-*` utility — skip straight to a plain string otherwise.
      // Caller's class (then the active wash) after the zebra stripe, so
      // twMerge keeps the caller's `bg-*` on odd rows too.
      className={
        rowProps?.className || isActive
          ? cn(bodyRowClass, isOdd && "bg-foreground/5", rowProps?.className as string | undefined, isActive && ACTIVE_ROW_CLASS)
          : isOdd
            ? oddBodyRowClass
            : bodyRowClass
      }
    >
      {showSelectionColumn && (
        <td className="p-1" style={{ width: SELECTION_COLUMN_WIDTH }}>
          <Checkbox
            aria-label={t("grid.selectRow", { id: flatRow.id })}
            checked={selectionChecked}
            disabled={selectionDisabled}
            onCheckedChange={() => onToggleSelected(flatRow.id)}
            onClick={stopRowClick}
          />
        </td>
      )}
      {visibleColumns.map((column) => (
        <td key={column.id} className={bodyTdClassByColumn.get(column.id)}>
          {column.id === treeColId ? (
            <TreeCell
              flatRow={flatRow}
              column={column}
              hasAnyChildren={hasAnyChildren}
              indentSize={indentSize}
              isLoading={isLoading}
              error={error}
              labels={labels}
              onToggle={() => onToggleRow(flatRow)}
              onRetry={() => onRetryRow(flatRow.row)}
              editingCtx={editingCtx}
              t={t}
            />
          ) : (
            renderCell(column, flatRow.row, editingCtx)
          )}
        </td>
      ))}
      {rowActions && (
        <td className={cellPad}>
          <RowActionsTrigger
            handle={rowActionsHandle}
            items={rowActions}
            row={flatRow.row}
            triggerLabel={t("grid.rowActionsFor", { id: flatRow.id })}
          />
        </td>
      )}
    </tr>
  );
}

export const TreeGridRow = memo(TreeGridRowImpl, propsAreEqual) as typeof TreeGridRowImpl;
