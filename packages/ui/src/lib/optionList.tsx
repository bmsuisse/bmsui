import { CheckIcon } from "@heroicons/react/24/outline";
import type { ReactElement, RefObject } from "react";
import { memo } from "react";
import { cn } from "./utils";
import type { GroupCheckState, GroupableOption, RenderChunk } from "./optionGrouping";
import { useIsomorphicLayoutEffect } from "./useIsomorphicLayoutEffect";

/** DOM id of the option at `index`, for `aria-activedescendant`. */
export const optionDomId = (listId: string, index: number): string => `${listId}-option-${index}`;

interface OptionButtonProps {
  id: string;
  index: number;
  value: string;
  label: string;
  disabled?: boolean;
  selected: boolean;
  /** Leading checkbox (multi-select) instead of a check mark (single-select). */
  checkbox: boolean;
  /** Without a search box there is no keyboard cursor: only hover and focus highlight a row. */
  hoverHighlight: boolean;
  /** Wrap long labels instead of truncating them. */
  wrap: boolean;
  /** Keep a scrolled-to row clear of the group header that sticks to the top of the list. */
  underStickyHeader: boolean;
  testId?: string;
  onSelect: (index: number) => void;
  onHover: (index: number) => void;
}

/**
 * One row of a `Combobox`/`TagCombobox` list. Takes only primitives and stable callbacks, so toggling a
 * selection re-renders the rows whose `selected` flipped, not the whole list. The keyboard cursor is not a
 * prop: `useActiveRow` marks the row with `data-active`, so moving it re-renders nothing.
 */
export const OptionButton = memo(function OptionButton({
  id,
  index,
  value,
  label,
  disabled,
  selected,
  checkbox,
  hoverHighlight,
  wrap,
  underStickyHeader,
  testId,
  onSelect,
  onHover,
}: OptionButtonProps): ReactElement {
  return (
    <button
      id={id}
      type="button"
      role="option"
      aria-selected={selected}
      disabled={disabled}
      data-testid={testId ? `${testId}-option` : undefined}
      data-option-value={value}
      data-index={index}
      onMouseEnter={() => onHover(index)}
      onClick={() => onSelect(index)}
      className={cn(
        "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none disabled:pointer-events-none disabled:opacity-50",
        underStickyHeader && "scroll-mt-9",
        // Rows far outside the viewport skip layout and paint, which dominates in a list of thousands. Not with
        // `wrap`: there the popup is as wide as its widest row, and a skipped row would stop counting.
        !wrap && "[contain-intrinsic-size:auto_2rem] [content-visibility:auto]",
        hoverHighlight
          ? "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
          : "data-[active]:bg-accent data-[active]:text-accent-foreground",
      )}
    >
      {checkbox ? (
        <input
          type="checkbox"
          checked={selected}
          readOnly
          tabIndex={-1}
          className="pointer-events-none h-3.5 w-3.5 shrink-0 accent-primary"
        />
      ) : (
        <CheckIcon className={cn("h-4 w-4 shrink-0", selected ? "opacity-100" : "opacity-0")} />
      )}
      <span className={wrap ? "break-words" : "truncate"}>{label}</span>
    </button>
  );
});

/**
 * Tri-state "select all" state of every group in one pass over `options` -- the per-group
 * `groupCheckState` re-walks the whole list for each group, which is quadratic for a long grouped list.
 */
export function groupCheckStates<T extends GroupableOption>(
  options: T[],
  selected: ReadonlySet<string>,
): Map<string, GroupCheckState> {
  const counts = new Map<string, { members: number; selected: number }>();
  for (const option of options) {
    if (!option.group || option.disabled) continue;
    const entry = counts.get(option.group) ?? { members: 0, selected: 0 };
    entry.members += 1;
    if (selected.has(option.value)) entry.selected += 1;
    counts.set(option.group, entry);
  }
  const states = new Map<string, GroupCheckState>();
  for (const [group, { members, selected: n }] of counts) {
    states.set(group, n === 0 ? "unchecked" : n === members ? "checked" : "indeterminate");
  }
  return states;
}

/**
 * The keyboard cursor of an option list: marks the row at `activeIndex` with `data-active` (styled with
 * `data-[active]:`) and keeps it in view. Done on the DOM rather than as a per-row prop so that moving the
 * cursor in a list of thousands re-renders nothing -- the same approach `cmdk` takes with `data-selected`.
 *
 * Pointer hover also moves the cursor, but that row is already under the pointer, so `skipScroll` lets the
 * caller suppress the scroll for it. `rowsKey` must change whenever the rendered rows do (rows keep their
 * element but change index when the list is filtered).
 */
export function useActiveRow(
  list: HTMLElement | null,
  activeIndex: number,
  enabled: boolean,
  skipScroll: RefObject<boolean>,
  rowsKey: unknown,
): void {
  useIsomorphicLayoutEffect(() => {
    if (!list) return;
    list.querySelector("[data-active]")?.removeAttribute("data-active");
    if (!enabled) return;
    const row = list.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    if (!row) return;
    row.setAttribute("data-active", "");
    if (!skipScroll.current) row.scrollIntoView({ block: "nearest" });
  }, [list, activeIndex, enabled, skipScroll, rowsKey]);
}

interface OptionChunksProps<T extends GroupableOption & { label: string }> {
  chunks: RenderChunk<T>[];
  selected: ReadonlySet<string>;
  groupStates: ReadonlyMap<string, GroupCheckState>;
  listId: string;
  /** Leading checkbox on each row (multi-select) instead of a check mark. */
  checkbox: boolean;
  /** Tri-state "select all" checkbox on each group header. */
  groupCheckbox: boolean;
  hoverHighlight: boolean;
  wrap: boolean;
  testId?: string;
  /** Stable (not recreated per render): the list is memoized on it. */
  onSelect: (index: number) => void;
  /** Stable (not recreated per render): the list is memoized on it. */
  onHover: (index: number) => void;
  /** Stable (not recreated per render): the list is memoized on it. */
  onToggleGroup: (group: string) => void;
  /** Stable (not recreated per render): the list is memoized on it. */
  groupLabel: (group: string) => string;
  /** Stable (not recreated per render): the list is memoized on it. */
  selectAllLabel: (group: string) => string;
}

/**
 * The flat/grouped option list of `Combobox` and `TagCombobox`, memoized as a whole: it does not take the
 * keyboard cursor, so ArrowDown/hover skip it entirely instead of reconciling every row.
 */
function OptionChunksImpl<T extends GroupableOption & { label: string }>({
  chunks,
  selected,
  groupStates,
  listId,
  checkbox,
  groupCheckbox,
  hoverHighlight,
  wrap,
  testId,
  onSelect,
  onHover,
  onToggleGroup,
  groupLabel,
  selectAllLabel,
}: OptionChunksProps<T>): ReactElement {
  const renderOption = ({ option, index }: { option: T; index: number }): ReactElement => (
    <OptionButton
      key={option.value}
      id={optionDomId(listId, index)}
      index={index}
      value={option.value}
      label={option.label}
      disabled={option.disabled}
      selected={selected.has(option.value)}
      checkbox={checkbox}
      hoverHighlight={hoverHighlight}
      wrap={wrap}
      underStickyHeader={Boolean(option.group)}
      testId={testId}
      onSelect={onSelect}
      onHover={onHover}
    />
  );
  return (
    <>
      {chunks.map((chunk) => {
        if (chunk.kind === "single") return renderOption(chunk.row);
        const headerState = groupStates.get(chunk.group) ?? "unchecked";
        return (
          // The header and every one of its group's rows share this wrapper -- its
          // bounds are the sticky header's containing block, so `sticky top-0`
          // keeps the header pinned for the group's whole scroll extent instead of
          // just past its first row (see buildRenderChunks). Spacing above a group
          // lives on this wrapper's `pt-1`, not on the header itself -- a margin on
          // the sticky element would travel with it once stuck, leaving a gap at the
          // scrollport's top that the row behind it shows through.
          <div key={`group-${chunk.group}`} className="flex flex-col gap-0.5 pt-1 first:pt-0">
            <div
              data-group-header
              className="sticky top-0 z-10 flex items-center gap-2 rounded-sm bg-muted px-2 py-1.5 text-sm font-semibold text-foreground"
            >
              {groupCheckbox ? (
                <input
                  type="checkbox"
                  checked={headerState === "checked"}
                  ref={(el) => {
                    if (el) el.indeterminate = headerState === "indeterminate";
                  }}
                  onChange={() => onToggleGroup(chunk.group)}
                  onClick={(event) => event.stopPropagation()}
                  className="h-3.5 w-3.5 shrink-0 accent-primary"
                  aria-label={selectAllLabel(chunk.group)}
                />
              ) : null}
              <span className="truncate">{groupLabel(chunk.group)}</span>
            </div>
            {chunk.rows.map(renderOption)}
          </div>
        );
      })}
    </>
  );
}

export const OptionChunks = memo(OptionChunksImpl) as typeof OptionChunksImpl;
