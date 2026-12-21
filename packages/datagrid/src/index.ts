// Public entry point for @bmsuisse/datagrid.

// --- locale -----------------------------------------------------------------
export type { IntegratedI18n } from "./i18n/locale";
export { BmsLocaleProvider, useIntegratedI18n } from "./i18n/locale";
export type { BmsLanguage, Message, MessageKey, MessageParams, Messages, PluralMessage, Translate } from "./i18n/messages";
export { dateLocaleFor } from "./i18n/dateLocale";
export { LANGUAGES, formatMessage, resolveLanguage } from "./i18n/messages";

// --- filter/sort contract -------------------------------------------------
export type {
  CompositeFilterDescriptor,
  FilterDescriptor,
  FilterOperator,
  GridState,
  SortDescriptor,
} from "./filter/types";
export {
  FILTER_OPERATORS,
  UNARY_OPERATORS,
  fieldKey,
  isCompositeFilterDescriptor,
  isFilterDescriptor,
  leafFilters,
} from "./filter/types";
export type { FilterTuple, GridStateSearch, SortTuple } from "./filter/urlState";
export { decodeGridStateSearch, encodeGridStateSearch, validateGridStateSearch } from "./filter/urlState";

// --- client-mode filter evaluation ----------------------------------------
export { evaluateFilter } from "./filter/evaluate";

// --- filter widgets ---------------------------------------------------------
export type { FilterWidgetProps } from "./filter/widget-types";
export type { FilterLabels } from "./filter/labels";
export { FilterLabelsProvider, defaultFilterLabels, filterLabelsFor, mergeFilterLabels, useFilterLabels } from "./filter/labels";
export { BooleanFilter } from "./filter/BooleanFilter";
export { DateRangeFilter } from "./filter/DateRangeFilter";
export type { EnumFilterOption } from "./filter/EnumFilter";
export { EnumFilter } from "./filter/EnumFilter";
export type { ActiveFilterBarProps, FilterDescription } from "./filter/ActiveFilterBar";
export { ActiveFilterBar, describeFilter } from "./filter/ActiveFilterBar";
export { NumberComparisonFilter } from "./filter/NumberComparisonFilter";
export { NumberRangeFilter } from "./filter/NumberRangeFilter";
export type { NumberHistogramFilterProps } from "./filter/NumberHistogramFilter";
export { NumberHistogramFilter } from "./filter/NumberHistogramFilter";
export type { FacetOption } from "./filter/facetedValues";
export { facetedNumberValues, facetedSetOptions } from "./filter/facetedValues";
export { StringFilter } from "./filter/StringFilter";
export { renderDefaultFilterWidget } from "./filter/registry";

// --- column type system ------------------------------------------------------
export type {
  BaseColumn,
  BooleanColumn,
  ColumnAlign,
  ColumnDef,
  DateColumn,
  EnumColumn,
  EnumOption,
  NumberColumn,
  StringColumn,
} from "./column/types";
export { getColumnValue, isEditable, isFilterable, isSortable } from "./column/types";
export { alignClassName, defaultAlign, defaultFormat, toDate } from "./column/format";

// --- inline editing --------------------------------------------------------
export type { EditedRow, EditingOptions } from "./edit/types";
export type { EditWidgetProps } from "./edit/widget-types";
export { editErrorId } from "./edit/widget-types";
export { EditFieldError } from "./edit/EditFieldError";
export { BooleanEditor } from "./edit/BooleanEditor";
export { DateEditor } from "./edit/DateEditor";
export { EnumEditor } from "./edit/EnumEditor";
export { MultilineStringEditor } from "./edit/MultilineStringEditor";
export { NumberEditor } from "./edit/NumberEditor";
export { StringEditor } from "./edit/StringEditor";
export { renderDefaultEditWidget } from "./edit/registry";
export type { EditingCellContext, EditingState, PendingRowEdit } from "./edit/editingState";
export { useEditingState } from "./edit/editingState";
export { renderEditableCell } from "./edit/renderEditableCell";
export type { EditingBarProps } from "./edit/EditingBar";
export { EditingBar } from "./edit/EditingBar";

// --- cell (spreadsheet-style) editing ---------------------------------------
export type { CellAddress, CellChange, CellEditingOptions, CellRange } from "./cell-editing/types";
export type { NormalizedRange } from "./cell-editing/rangeUtils";
export { buildIndexMap, cellsInRange, extendRangeForFill, isCellInRange, normalizeRange } from "./cell-editing/rangeUtils";
export type { CellSelectionController, CellSelectionOptions, NavigationDirection } from "./cell-editing/useCellSelection";
export { useCellSelection } from "./cell-editing/useCellSelection";
export type { CellEditingCellContext, CellEditingState } from "./cell-editing/useCellEditingState";
export { useCellEditingState } from "./cell-editing/useCellEditingState";
export { renderCellModeCell } from "./cell-editing/renderCellModeCell";
export { SelectionOverlay } from "./cell-editing/SelectionOverlay";
export { coerceValueForColumn } from "./cell-editing/coerce";
export { parseTsv, rangeToTsv } from "./cell-editing/clipboard";
export type { FillMode, FillOptions, FillResult } from "./cell-editing/fillHandle";
export type { SkipReason, SkippedCell } from "./cell-editing/adaptValue";
export { computeFill, computeFillChanges } from "./cell-editing/fillHandle";
export type { CellEditingLabels } from "./cell-editing/FillOptionsMenu";
export { cellEditingLabelsFor, defaultCellEditingLabels } from "./cell-editing/FillOptionsMenu";

// --- column selector -----------------------------------------------------
export type { ColumnVisibility } from "./column-selector/types";
export type { ColumnSelectorProps } from "./column-selector/ColumnSelector";
export { ColumnSelector } from "./column-selector/ColumnSelector";
export type { ColumnGroup } from "./column-selector/visibility";
export {
  canHideColumn,
  canHideGroup,
  countVisible,
  groupColumns,
  isColumnVisible,
  sameVisibility,
} from "./column-selector/visibility";
export {
  storageKeyFor,
  orderStorageKeyFor,
  sizingStorageKeyFor,
  parseStoredWidths,
  readPersistedColumnSizing,
  writePersistedColumnSizing,
  clearPersistedVisibility,
} from "./column-selector/persistence";
export { applyColumnOrder, moveColumnBefore, moveColumnWithinGroup } from "./column-selector/ordering";

// --- menus -------------------------------------------------------------------
export type { MenuItem, MenuItemContext } from "./menu/types";
export type { ResolvedMenuItem } from "./menu/resolveMenuItems";
export { resolveMenuItems } from "./menu/resolveMenuItems";
export { ActionsMenu } from "./menu/ActionsMenu";

// --- the grid ------------------------------------------------------------------
export type { DataGridProps, DataSource } from "./grid/types";
export type { ColumnSizingState } from "@tanstack/react-table";
export { DataGrid } from "./grid/DataGrid";
export type { GridStateController } from "./grid/useGridState";
export { useGridState } from "./grid/useGridState";
export { processClientData } from "./grid/processClientData";
export type { ClientProcessingResult } from "./grid/processClientData";

// --- hooks -----------------------------------------------------------------
export type { DebouncedCallback } from "./hooks/useDebouncedCallback";
export { useDebouncedCallback } from "./hooks/useDebouncedCallback";
export type { GroupExpansionController } from "./hooks/useGroupExpansion";
export { useGroupExpansion } from "./hooks/useGroupExpansion";
export type { StickyGroupHeaderTop } from "./hooks/useStickyGroupHeaderTop";
export { useStickyGroupHeaderTop } from "./hooks/useStickyGroupHeaderTop";
export { useVisibleColumns } from "./hooks/useVisibleColumns";
export type { PersistedColumnSizing } from "./hooks/usePersistedColumnSizing";
export { mergeSizing, usePersistedColumnSizing } from "./hooks/usePersistedColumnSizing";

// --- tree grid ---------------------------------------------------------------
export type { TreeAccessors, TreeDataGridApi, TreeDataGridProps, TreeRowState } from "./tree/types";
export { TreeDataGrid } from "./tree/TreeDataGrid";
export type { FlatTreeRow } from "./tree/flattenTree";
export { flattenTree } from "./tree/flattenTree";
export type { FilteredSortedTree, FilterSortTreeOptions } from "./tree/filterSortTree";
export { filterSortTree } from "./tree/filterSortTree";
export type { TreeStateController, UseTreeStateOptions } from "./tree/useTreeState";
export { useTreeState } from "./tree/useTreeState";
export type { ErrorInfo, ErrorInput, GridStatusLabels } from "./components/status";
export { defaultGridStatusLabels, statusLabelsFor, toErrorInfo } from "./components/status";
