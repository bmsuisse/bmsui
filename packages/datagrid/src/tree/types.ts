import type { ColumnSizingState } from "@tanstack/react-table";
import type { ReactNode, Ref } from "react";
import type { ErrorInput, GridStatusLabels } from "../components/status";
import type { ColumnDef } from "../column/types";
import type { ColumnVisibility } from "../column-selector/types";
import type { EditingOptions } from "../edit/types";
import type { FilterLabels } from "../filter/labels";
import type { GridState } from "../filter/types";
import type { MenuItem } from "../menu/types";

/**
 * Accessor-based node shape, matching `<DataGrid>`'s `getRowId` convention
 * rather than requiring `TRow` to carry specific field names.
 *
 * `hasChildren` and `getChildren` are deliberately independent, mirroring
 * a consuming app's contract tree model (`has_children: boolean` distinct
 * from an optional `children` array): a node can know it *has* children the backend
 * hasn't sent yet. A node only needs lazy-loading (`onLoadChildren` gets
 * called) when `hasChildren(row)` is true AND `getChildren(row)` returns
 * nothing usable yet.
 */
export interface TreeAccessors<TRow> {
  getRowId: (row: TRow) => string;
  /** Already-loaded children, if any — from eager data or a prior `onLoadChildren` call. */
  getChildren: (row: TRow) => TRow[] | undefined;
  /**
   * Whether this node has children at all, independent of whether they're
   * loaded yet. Defaults to `(row) => (getChildren(row)?.length ?? 0) > 0`
   * when omitted — i.e. purely eager trees (no lazy loading) don't need to
   * supply this.
   */
  hasChildren?: (row: TRow) => boolean;
}

/** Fourth argument of `getRowProps`: the row's own expansion state. */
export interface TreeRowState {
  /** Whether the row is currently expanded (always false when it has no children). */
  expanded: boolean;
  /** Whether the row has (or may lazily load) children. */
  hasChildren: boolean;
}

/** Imperative handle given to `TreeDataGridProps.apiRef`. */
export interface TreeDataGridApi {
  /**
   * Scrolls the row at `index` (its position among the visible, flattened
   * rows — the `index` `getRowProps` receives) into view, even when
   * virtualization has not drawn it yet. The row lands below the sticky
   * header (and a top totals row).
   */
  scrollToIndex(index: number): void;
}

export interface TreeDataGridProps<TRow> extends TreeAccessors<TRow> {
  columns: ColumnDef<TRow>[];
  /** Root-level rows. */
  data: TRow[];
  /**
   * Whether the root `data` set is still being fetched. Purely cosmetic —
   * unlike `<DataGrid>`'s `loading` (a full-overlay spinner over the whole
   * body), `<TreeDataGrid>` has no existing rows to obscure while `data` is
   * empty, so this only swaps the empty-state row from "No results." to a
   * spinner + "Loading..." for as long as `data.length === 0`. Once real
   * rows arrive, this stops mattering — a background refetch never re-shows
   * the empty state, so there's nothing for a full overlay to add here.
   * Defaults to `false`.
   */
  loading?: boolean;
  /**
   * The root data fetch failed. With no rows, the body shows an error state (title,
   * message, collapsible details, Retry); with rows, they stay and a slim banner
   * appears above. Per-node lazy-load failures are handled separately (inline, per row).
   */
  error?: ErrorInput;
  /** Shows a Retry action in the error state/banner. */
  onRetry?: () => void;
  /** Overrides the grid's "Loading...", "No results." and error-state strings. */
  statusLabels?: Partial<GridStatusLabels>;
  /**
   * The column whose cell gets the depth indentation + expand/collapse
   * chevron prepended. Defaults to the first column in `columns`.
   */
  treeColumnId?: string;
  /**
   * Controlled column visibility, e.g. driven by a `<ColumnSelector>` next
   * to the grid — same convention as `<DataGrid>`'s own `columnVisibility`.
   * `<TreeDataGrid>` never owns this state itself; omit to render every
   * column in `columns`. Note that hiding `treeColumnId` itself (or the
   * first column, when `treeColumnId` is omitted) hides the indentation/
   * expand-collapse chevron along with it, since those are only ever
   * attached to that one column's cell.
   */
  columnVisibility?: ColumnVisibility;
  /**
   * Column ids in display order -- same contract as `<DataGrid>`'s own
   * `columnOrder`. Reordering the `treeColumnId` column (or, when that's
   * omitted, whichever column ends up first) is not special-cased: the tree
   * column is looked up by id, so it keeps its indentation wherever it lands;
   * without `treeColumnId`, the first column *in `columns`* stays the tree one.
   */
  columnOrder?: string[];
  /**
   * Fetches a node's children on demand. Omit this entirely for a fully
   * eager tree (all children already present via `getChildren`) — a node
   * with `hasChildren(row)` true but no `onLoadChildren` is treated as a
   * dead end (chevron renders, but expanding it just shows "No children.").
   * Results are cached per node id for the component's lifetime: collapsing
   * and re-expanding a node never refetches.
   */
  onLoadChildren?: (row: TRow) => Promise<TRow[]>;
  /** How many levels to auto-expand on first render (0 = collapsed root only). Defaults to 0. */
  initialExpandedLevel?: number;
  /** Controlled expanded state, keyed by node id. Omit for the grid to own this itself. */
  expanded?: Record<string, boolean>;
  onExpandedChange?: (expanded: Record<string, boolean>) => void;
  /**
   * Controlled lazy-children cache, keyed by node id — same
   * controlled/uncontrolled convention as `expanded` above. Omit for the
   * grid to own this itself (the common case, and the only way earlier
   * versions of this component worked).
   *
   * Supply this when a caller needs to force a specific node's cached batch
   * to be replaced with fresher data fetched *outside* the normal
   * expand/collapse flow above (`onLoadChildren` only ever runs once per
   * node id per the doc on it) — e.g. after an edit made to one of that
   * node's children was saved, and the caller re-fetched that batch via its
   * own `onLoadChildren` function to pick up the server's new state. Setting
   * `childrenMap` to a new map containing that node's id (typically via
   * `onChildrenMapChange`'s own setter, called by the caller's re-fetch
   * logic) makes this component's flattened rows use the fresh batch on the
   * very next render — without this, a caller's own separate copy of that
   * data has nowhere to feed back into what actually gets rendered, no
   * matter how it's refreshed, since only this component's internal cache
   * (or an eager `getChildren(row)`) is ever consulted for a lazily-loaded
   * node's children.
   */
  childrenMap?: ReadonlyMap<string, TRow[]>;
  onChildrenMapChange?: (childrenMap: ReadonlyMap<string, TRow[]>) => void;
  /** Pixels of left padding added per depth level to the tree column's cell. Defaults to 20. */
  indentSize?: number;
  /**
   * Extra props (className, onClick, data-* attributes, etc.) spread onto a
   * row's own `<tr>`. Applied AFTER `<TreeDataGrid>`'s own `data-testid`/
   * `ref`, so those stay intact even if this returns keys that would
   * otherwise collide — use it to make a whole row clickable (an `onClick`
   * `<TreeDataGrid>` has no other way to express — `rowActions` is a kebab
   * menu, not a row-wide click target), or to attach a `className`/other
   * `data-*` attribute an existing test suite already depends on. A
   * `data-testid` returned here specifically is NOT one of those — see
   * `getRowTestId` below for overriding that one. `depth` and `index` are
   * the row's tree depth and its position among the currently visible
   * (flattened) rows, e.g. for depth-aware indentation or index-aware
   * striping. Typed as a plain `Record` (not `HTMLAttributes<HTMLTableRowElement>`)
   * since that interface has no index signature — a return value with only
   * `data-*` keys and no standard HTML attributes would fail TypeScript's
   * "no properties in common" excess-property check against it.
   *
   * `onClick` specifically is safe to combine with the expand/collapse
   * chevron or a `rowActions` kebab — each of those controls stops its own
   * click from bubbling up to this `onClick`. That guard only covers
   * `click`, though: an `onMouseDown`/`onDoubleClick`/`onContextMenu`
   * returned here would still fire from inside either control too, since
   * nothing stops those event types from bubbling.
   */
  getRowProps?: (
    row: TRow,
    depth: number,
    index: number,
    /** Expansion state of this row, e.g. to set `aria-expanded` on rows that have children. */
    state: TreeRowState,
  ) => Record<string, unknown>;
  /**
   * Overrides the per-row `data-testid` (default `tree-row-${getRowId(row)}`).
   * Note this is NOT something `getRowProps` above can do despite what its
   * own doc says about "a caller-specific data-testid" — `<TreeDataGrid>`
   * always re-applies its own `data-testid` after spreading `getRowProps`'s
   * result, specifically so a colliding key there can't accidentally break
   * e2e selectors depending on the default convention. Use this prop instead
   * when a consumer's existing test suite selects rows by a different,
   * entity-specific convention that predates adopting `<TreeDataGrid>`.
   */
  getRowTestId?: (row: TRow) => string;
  /** Per-row kebab menu — same `MenuItem` contract as `<DataGrid>`'s `rowActions`. */
  rowActions?: MenuItem<TRow>[];
  /**
   * Enables row virtualization once the flattened (visible) row count
   * exceeds this threshold. Defaults to 100 — small trees just render every
   * row directly (simpler DOM, no virtualizer overhead); large/deep trees
   * switch to `@tanstack/react-virtual`. Set to `0` to always virtualize, or
   * `Infinity` to never.
   */
  virtualizeThreshold?: number;
  /** Row height estimate in pixels, used by the virtualizer for rows not measured yet. Defaults to the height of the first measured row (40 before that). */
  estimatedRowHeight?: number;
  /**
   * Max height of the scroll container: pixels, or any CSS length (`"65vh"`,
   * or `"100%"` to fill a bounded parent). Defaults to 480. The virtualizer
   * measures the scroll element itself, so any length works.
   */
  maxBodyHeight?: number | string;
  /**
   * `data-testid` for the tree's own scrollable container — the element
   * `maxBodyHeight` actually applies to once virtualized. Omit for no
   * attribute at all. Useful for an e2e test that needs to scroll this
   * specific tree or assert on its scroll position; the outer
   * `data-testid="tree-datagrid"` wrapper isn't it, and isn't unique per
   * tree on a page with more than one — same convention as `<DataGrid>`'s
   * own `testId`.
   */
  testId?: string;
  /**
   * Controlled row selection — same convention as `<DataGrid>`'s own
   * `selectedIds`/`onSelectedIdsChange`. Both must be supplied together to
   * render a checkbox column at all; there is no internal/uncontrolled
   * fallback here, unlike `<DataGrid>` — `<TreeDataGrid>` has no
   * `headerActions` bulk-toolbar concept that would need selection state
   * even without external control, so there's nothing for an uncontrolled
   * default to serve.
   *
   * Clicking a row's checkbox always toggles exactly that row's own id in
   * this set — never its children or parent. Any cascade ("select whole
   * group" / "select all descendants") is the caller's job, done by
   * recomputing the desired final set inside `onSelectedIdsChange` before
   * committing it to their own state.
   */
  selectedIds?: ReadonlySet<string>;
  onSelectedIdsChange?: (ids: ReadonlySet<string>) => void;
  /**
   * Fully overrides a row's checked/indeterminate display, replacing the
   * default derivation below. Needed for selection semantics this component
   * won't build in — e.g. a "select whole group vs. split into individual
   * children once loaded" cascade, where a parent should read as checked
   * even though not every descendant id is literally in `selectedIds`.
   * Return `undefined` for a given row to fall back to the default
   * derivation for just that row.
   *
   * Omitted (the default): `checked` is exactly `selectedIds.has(getRowId(row))`
   * — `selectedIds` always stays the single source of truth for "is this id
   * selected." `indeterminate` is true only when the row itself isn't
   * checked but at least one *currently loaded* descendant (recursively, via
   * the same `getChildren`/`onLoadChildren` cache this component already
   * maintains) is checked or itself indeterminate. A selected descendant
   * hidden behind a node that's never been expanded (so its children were
   * never fetched) can't be inspected — that ancestor reads as unchecked,
   * not indeterminate, until the fetch happens.
   */
  getRowSelectionState?: (row: TRow) => { checked: boolean; indeterminate?: boolean } | undefined;
  /** Disables just the checkbox for a specific row. Defaults to `() => false`. */
  isRowSelectionDisabled?: (row: TRow) => boolean;
  /**
   * Buckets the *root-level* rows in `data` into groups, rendering one
   * full-width `colSpan`'d group-header row before each bucket's own
   * (recursively flattened, depth-first) rows — same convention as
   * `<DataGrid>`'s own `groupBy`. Single level only, and only ever applied
   * to roots: a node's children are never split across groups from their
   * parent, since grouping an already-hierarchical tree by anything other
   * than "which root it belongs to" wouldn't have a sensible rendering.
   * Groups appear in first-seen bucket order — roots are never re-sorted to
   * cluster a group together. Omit entirely to disable — no grouping, no
   * header rows, unchanged default rendering. A caller wanting a value
   * aligned under one or more specific columns (rather than folded into
   * `renderGroupHeader`'s single label) sets `ColumnDef.summary` on those
   * columns — see its own doc — which renders a second row of per-column
   * cells, computed from that bucket's own *root* rows, right below the
   * label once at least one visible column defines it.
   *
   * Not supported together with virtualization — when both are set,
   * virtualization is silently disabled and the tree renders as a plain,
   * fully-rendered (but still grouped) `<table>` instead, same limitation
   * `<DataGrid>` has.
   */
  groupBy?: (row: TRow) => string;
  /** Customizes a group-header row's content. Defaults to `` `${key} (${rootCount})` `` — `rootCount` counts only that group's root rows, not their descendants. */
  renderGroupHeader?: (key: string, roots: TRow[], expanded: boolean) => ReactNode;
  /** Whether a newly-seen group starts expanded. Defaults to true. */
  defaultGroupsExpanded?: boolean;
  /**
   * Controlled per-group expand/collapse state, keyed by the `groupBy` key.
   * Both must be supplied together to control it — omit both for
   * `<TreeDataGrid>` to own this state internally.
   */
  expandedGroups?: Record<string, boolean>;
  onExpandedGroupsChange?: (expanded: Record<string, boolean>) => void;
  /** Alternates body row backgrounds for readability on wide/dense tables. Defaults to true. */
  zebra?: boolean;
  /**
   * Vertical lines between columns (header, body, summary and totals rows). Defaults to true; `false`
   * leaves only the horizontal row separators, for a lighter look. Pinned columns keep their edge line.
   */
  columnDividers?: boolean;
  /**
   * Renders a `<tfoot>` totals row below the tree, with one cell per visible
   * column computed via that column's own `ColumnDef.summary(data)` — the
   * root-level rows in `data`, NOT the flattened tree (a child's value is
   * usually already reflected in its parent's, so summing every flattened
   * row would typically double-count). A column with no `summary` renders a
   * blank cell. Independent of `groupBy` — the two compose (a per-group
   * summary row under each bucket, plus one grand-total row at the very
   * bottom) but neither requires the other. Defaults to false.
   */
  showTotals?: boolean;
  /**
   * A pre-computed total row (e.g. from the server), rendered with every
   * visible column's own cell renderer (`cell`, number format, ...) as one
   * extra `<tr data-testid="totals-row">`. Unlike `showTotals` it needs no
   * `ColumnDef.summary`. Where it renders is `totalsPosition`; when a bottom
   * `totals` is given it takes the place of the `showTotals` summary row.
   * Omit for no total row (nothing changes).
   */
  totals?: TRow;
  /**
   * Where `totals` renders: `"bottom"` (default; pinned to the bottom edge of
   * the scroll box, like `showTotals`) or `"top"` (pinned directly under the
   * header, in the `<thead>`). Only used with `totals`.
   */
  totalsPosition?: "top" | "bottom";
  /**
   * Extra props spread on the total row's `<tr>` (test id, `className`, `data-*`).
   * A `className` is merged; a `data-testid` replaces the default `totals-row`.
   */
  totalsRowProps?: Record<string, unknown>;
  /**
   * Extra props spread on the `<table>` (`aria-rowcount`, `data-*`, ...).
   * A `className` is merged with the grid's own; the grid's own `style` and
   * `data-fixed-layout` win.
   */
  tableProps?: Record<string, unknown>;
  /**
   * Imperative handle (see `TreeDataGridApi`), e.g. to scroll to a row the
   * virtualizer has not drawn.
   */
  apiRef?: Ref<TreeDataGridApi>;
  /**
   * Cell padding of body, header and total cells: `"default"` (`p-2`) or
   * `"compact"` (`px-2 py-0.5`) for dense, matrix-like tables. Defaults to `"default"`.
   */
  cellPadding?: "compact" | "default";
  /**
   * `data-testid` of a column's filter funnel button; defaults to
   * `filter-trigger-${columnId}`. Lets a host keep an existing test-id convention.
   */
  filterTriggerTestId?: (columnId: string) => string;
  /**
   * Opt-in: defaults to false. Gives every header a drag handle (and
   * ArrowLeft/ArrowRight keyboard resize) on its trailing edge, and switches
   * the table to `table-layout: fixed` so a dragged width is exactly the
   * rendered width. A column without an explicit `width` stays flexible and
   * absorbs the leftover space until it is resized itself.
   */
  enableColumnResizing?: boolean;
  /**
   * Controlled column widths in px, keyed by column id. Both must be supplied
   * together to control it — omit both for `<TreeDataGrid>` to own the state.
   */
  columnSizing?: ColumnSizingState;
  onColumnSizingChange?: (sizing: ColumnSizingState) => void;
  /**
   * Enables the same built-in inline-editing workflow `<DataGrid>` has:
   * any column with `editable` set renders as an interactive editor
   * (clicking one editable cell activates every editable column in that
   * row, one row active at a time), edits accumulate locally, and a
   * Save/Discard bar appears above the tree once at least one exists. Omit
   * entirely to disable — every `editable` column then just falls back to
   * its normal static `cell`/`defaultFormat` rendering, same as if
   * `editable` were never set. See `EditingOptions` (shared with
   * `<DataGrid>`) for the full contract.
   */
  editing?: EditingOptions<TRow>;
  /**
   * Sort and filter, fully controlled — both must be supplied. Then every
   * `sortable`/`filterable` column gets the same header sort toggle and
   * filter popover `<DataGrid>` has, and the grid applies
   * `filterSortTree`: a node stays when it or a loaded descendant matches,
   * ancestors of a match open automatically, siblings sort at every level.
   * Omit both for the original unsorted, unfiltered tree.
   */
  gridState?: Pick<GridState, "filter" | "sort">;
  /** Shift-click a header to add a secondary sort level, same as `<DataGrid>`. Defaults to false. */
  enableMultiSort?: boolean;
  onGridStateChange?: (state: Pick<GridState, "filter" | "sort">) => void;
  /**
   * The highlighted ("active") row, by id — e.g. the row whose details a side
   * panel shows. Independent of checkbox selection. The row gets
   * `aria-selected`, `data-active` and a wash. With `onActiveRowChange` the
   * row is also focusable, and a click (outside any inner control) or
   * Enter/Space on the row itself toggles it.
   */
  activeRowId?: string | null;
  onActiveRowChange?: (id: string | null) => void;
  /** Translated filter UI strings, same as `<DataGrid filterLabels>`. */
  filterLabels?: Partial<FilterLabels>;
  /** Language of the built-in texts, same as `<DataGrid locale>`. */
  locale?: string;
}
