import type { ReactElement, ReactNode } from "react";
import { memo } from "react";
import { cn } from "./utils";
import { optionDomId } from "./optionList";
import type { GroupableOption } from "./optionGrouping";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../primitives/table";

/** A column shown in a grid-style option popup (see `GridOptions`). `key`
 * selects what each row shows in that column: the literal string `"label"` reads
 * the option's own `label`, anything else reads `option.data?.[key]`. */
export interface GridColumn {
  key: string;
  header: string;
  className?: string;
}

/** Minimal shape `GridOptions` needs from an option — both `ComboboxOption`
 * and `TagComboboxOption` satisfy this once they carry `data`. */
export interface GridableOption extends GroupableOption {
  label: string;
  data?: Record<string, ReactNode>;
}

interface GridOptionsProps<T extends GridableOption> {
  columns: GridColumn[];
  options: T[];
  multiple: boolean;
  selected: ReadonlySet<string>;
  /** Stable (not recreated per render): rows are memoized on it. */
  onSelect: (index: number) => void;
  /** Stable (not recreated per render): rows are memoized on it. */
  onHover: (index: number) => void;
  /** Prefix of each row's DOM id, for `aria-activedescendant` (see `optionDomId`). */
  listId: string;
  testId?: string;
}

interface GridOptionRowProps {
  id: string;
  index: number;
  option: GridableOption;
  columns: GridColumn[];
  selected: boolean;
  multiple: boolean;
  testId?: string;
  onSelect: (index: number) => void;
  onHover: (index: number) => void;
}

const GridOptionRow = memo(function GridOptionRow({
  id,
  index,
  option,
  columns,
  selected,
  multiple,
  testId,
  onSelect,
  onHover,
}: GridOptionRowProps): ReactElement {
  return (
    <TableRow
      id={id}
      role="option"
      aria-selected={selected}
      // Otherwise a screen reader reads every column's text as the option's
      // name (e.g. "Germany Berlin Europe") instead of just its label,
      // unlike the flat list's <button>, whose accessible name is the
      // label alone.
      aria-label={option.label}
      aria-disabled={option.disabled}
      data-testid={testId ? `${testId}-option` : undefined}
      data-option-value={option.value}
      data-index={index}
      onMouseEnter={() => onHover(index)}
      onClick={() => {
        if (!option.disabled) onSelect(index);
      }}
      className={cn(
        // Keeps a scrolled-to row clear of the sticky header row.
        "scroll-mt-10 cursor-pointer outline-none",
        // `hover:bg-accent` repeats the active row's own background under
        // `:hover` -- otherwise TableRow's default `hover:bg-muted/50`
        // would win over the plain `bg-accent` below (later in the
        // stylesheet) and flash the active/keyboard-selected row to the
        // wrong color the instant the mouse sits over it.
        "data-[active]:bg-accent data-[active]:text-accent-foreground data-[active]:hover:bg-accent data-[active]:hover:text-accent-foreground",
        option.disabled && "pointer-events-none opacity-50",
      )}
    >
      {multiple && (
        <TableCell className="w-6">
          <input
            type="checkbox"
            checked={selected}
            readOnly
            tabIndex={-1}
            className="pointer-events-none h-3.5 w-3.5 shrink-0 accent-primary"
          />
        </TableCell>
      )}
      {columns.map((column) => (
        // Wraps rather than truncates: a `<td>` never shrinks below its
        // nowrap text, so long cells would push the table wider than the
        // popup (capped at 40rem) and force a horizontal scrollbar.
        <TableCell key={column.key} className={cn("whitespace-normal break-words", column.className)}>
          {column.key === "label" ? option.label : option.data?.[column.key]}
        </TableCell>
      ))}
    </TableRow>
  );
});

/**
 * Renders `options` as a table (built on the same `Table`/`TableRow`/`TableCell`
 * primitives every other table in this package uses, so a future styling tweak
 * there — borders, checkbox-column padding, etc. — reaches this too) instead of
 * the default flat label list — the `columns` counterpart to `buildRenderChunks`'s
 * grouped-label rendering. Deliberately ignores each option's `group` (an
 * option-grid header spanning several unrelated columns has no obvious layout,
 * and no caller has asked for it yet) — grid mode and grouping are mutually
 * exclusive, documented on the `columns` prop of both `Combobox` and `TagCombobox`.
 */
function GridOptionsImpl<T extends GridableOption>({
  columns,
  options,
  multiple,
  selected,
  onSelect,
  onHover,
  listId,
  testId,
}: GridOptionsProps<T>): ReactElement {
  return (
    <Table className="text-sm">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {multiple && <TableHead className="sticky top-0 z-10 w-6 bg-muted" />}
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={cn("sticky top-0 z-10 whitespace-nowrap bg-muted text-xs", column.className)}
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {options.map((option, index) => (
          <GridOptionRow
            key={option.value}
            id={optionDomId(listId, index)}
            index={index}
            option={option}
            columns={columns}
            selected={selected.has(option.value)}
            multiple={multiple}
            testId={testId}
            onSelect={onSelect}
            onHover={onHover}
          />
        ))}
      </TableBody>
    </Table>
  );
}

/** Memoized as a whole, and without the keyboard cursor (`useActiveRow` marks the active row), so moving it re-renders nothing. */
export const GridOptions = memo(GridOptionsImpl) as typeof GridOptionsImpl;
