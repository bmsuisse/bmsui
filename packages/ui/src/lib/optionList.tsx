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
        "group flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-none transition-colors duration-100 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
        underStickyHeader && "scroll-mt-9",
        hoverHighlight
          ? "hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground"
          : "data-[active]:bg-accent data-[active]:text-accent-foreground",
      )}
    >
      {checkbox ? (
        <span
          aria-hidden="true"
          data-option-checkbox=""
          data-state={selected ? "checked" : "unchecked"}
          className={cn(
            "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[min(3px,var(--radius,0.625rem))] border transition-colors duration-100 motion-reduce:transition-none",
            selected
              ? cn(
                  "border-primary bg-primary text-primary-foreground dark:border-ring dark:bg-accent dark:text-accent-foreground",
                  hoverHighlight
                    ? "group-hover:border-accent-foreground group-hover:bg-accent-foreground group-hover:text-accent group-focus-visible:border-accent-foreground group-focus-visible:bg-accent-foreground group-focus-visible:text-accent"
                    : "group-data-[active]:border-accent-foreground group-data-[active]:bg-accent-foreground group-data-[active]:text-accent",
                )
              : cn(
                  "border-foreground/30 bg-background",
                  hoverHighlight
                    ? "group-hover:border-accent-foreground/80 group-hover:bg-transparent group-focus-visible:border-accent-foreground/80 group-focus-visible:bg-transparent"
                    : "group-data-[active]:border-accent-foreground/80 group-data-[active]:bg-transparent",
                ),
          )}
        >
          {selected ? <CheckIcon className="h-3 w-3 stroke-[2.5]" /> : null}
        </span>
      ) : (
        // `invisible`, not `opacity-0`: thousands of faded SVGs each become their own paint effect and slow every repaint.
        <CheckIcon className={cn("h-4 w-4 shrink-0", !selected && "invisible")} />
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
 * caller suppress the scroll for it. `rowsKeys` must change whenever the rendered rows do: the list is
 * filtered (rows keep their element but change index) or switches between list and grid (new elements).
 * Always pass the same number of keys.
 */
export function useActiveRow(
  list: HTMLElement | null,
  activeIndex: number,
  enabled: boolean,
  skipScroll: RefObject<boolean>,
  rowsKeys: readonly unknown[],
): void {
  useIsomorphicLayoutEffect(() => {
    if (!list) return;
    list.querySelector("[data-active]")?.removeAttribute("data-active");
    if (!enabled) return;
    const row = list.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    if (!row) return;
    row.setAttribute("data-active", "");
    if (!skipScroll.current) row.scrollIntoView({ block: "nearest" });
  }, [list, activeIndex, enabled, skipScroll, ...rowsKeys]);
}

interface OptionChunksProps<T extends GroupableOption & { label: string }> {
  chunks: RenderChunk<T>[];
  selected: ReadonlySet<string>;
  groupStates: ReadonlyMap<string, GroupCheckState>;
  listId: string;
  /** Accessible name for ungrouped option listboxes when split around group headers. */
  listLabel?: string;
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
  listLabel,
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
  // WAI-ARIA 1.2 forbids interactive controls (the select-all checkbox) inside a
  // `role="listbox"` / `role="group"` owned subtree. When group checkboxes are shown,
  // the outer container switches to `role="group"` (in Combobox/TagCombobox) and each
  // group's options (plus any contiguous ungrouped run) get their own `role="listbox"`,
  // keeping sticky headers, real checkbox semantics, and indeterminate state intact.
  const splitListboxes = groupCheckbox && chunks.some((chunk) => chunk.kind === "group");
  const optionListClass = "flex flex-col gap-0.5";

  const nodes: ReactElement[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    if (chunk.kind === "single") {
      if (!splitListboxes) {
        nodes.push(renderOption(chunk.row));
        continue;
      }
      const run: typeof chunk.row[] = [chunk.row];
      while (i + 1 < chunks.length && chunks[i + 1]!.kind === "single") {
        i += 1;
        run.push((chunks[i] as Extract<RenderChunk<T>, { kind: "single" }>).row);
      }
      nodes.push(
        <div
          key={`singles-${run[0]!.option.value}`}
          role="listbox"
          aria-label={listLabel}
          aria-multiselectable={checkbox || undefined}
          className={optionListClass}
        >
          {run.map(renderOption)}
        </div>,
      );
      continue;
    }
    const headerState = groupStates.get(chunk.group) ?? "unchecked";
    const groupLabelId = `${listId}-group-${i}-label`;
    nodes.push(
      // The header and every one of its group's rows share this wrapper -- its
      // bounds are the sticky header's containing block, so `sticky top-0`
      // keeps the header pinned for the group's whole scroll extent instead of
      // just past its first row (see buildRenderChunks). Spacing above a group
      // lives on this wrapper's `pt-1`, not on the header itself -- a margin on
      // the sticky element would travel with it once stuck, leaving a gap at the
      // scrollport's top that the row behind it shows through.
      <div
        key={`group-${chunk.group}`}
        role="group"
        aria-labelledby={groupLabelId}
        className="flex flex-col gap-0.5 pt-1 first:pt-0"
      >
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
          <span id={groupLabelId} className="truncate">{groupLabel(chunk.group)}</span>
        </div>
        {splitListboxes ? (
          <div
            role="listbox"
            aria-labelledby={groupLabelId}
            aria-multiselectable={checkbox || undefined}
            className={optionListClass}
          >
            {chunk.rows.map(renderOption)}
          </div>
        ) : (
          chunk.rows.map(renderOption)
        )}
      </div>,
    );
  }
  return <>{nodes}</>;
}

export const OptionChunks = memo(OptionChunksImpl) as typeof OptionChunksImpl;
