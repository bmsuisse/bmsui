import { ChevronUpDownIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { ComponentProps, KeyboardEvent, ReactElement, ReactNode } from "react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useIsomorphicLayoutEffect } from "../../lib/useIsomorphicLayoutEffect";
import { type ErrorInput, toErrorInfo } from "../../lib/errorState";
import { cn } from "../../lib/utils";
import { InlineError } from "../error-state/ErrorState";
import { buildRenderChunks, groupMembers } from "../../lib/optionGrouping";
import { GridOptions, type GridColumn } from "../../lib/optionGrid";
import { groupCheckStates, OptionChunks, optionDomId, useActiveRow } from "../../lib/optionList";
import { Button } from "../../primitives/button";
import { Input } from "../../primitives/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../primitives/popover";
import { useIntegratedI18n } from "../../i18n/locale";

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
  /** Groups this option under a header with the given key, rendered as a bold label
   * (plus a tri-state "select all" checkbox in multi-select mode — see `groupLabels`
   * on the base props). Options sharing a `group` must be contiguous in `options` —
   * the component renders a header the first time a group key is seen and does not
   * re-sort the list, so interleaved groups would render more than one header for the
   * same key. Ungrouped options (no `group`) render individually, with no header.
   * Ignored when `columns` is set (see that prop's own doc). */
  group?: string;
  /** Extra fields for this option, surfaced as additional columns when the
   * base props' `columns` is set — e.g. `{ email: "a@b.com", role: "Admin" }`.
   * Ignored otherwise. */
  data?: Record<string, ReactNode>;
}

interface ComboboxBaseProps {
  /** The full option list. Filtering happens client-side against `label`. */
  options: ComboboxOption[];
  /** Trigger text shown when nothing is selected. Defaults to `"Select…"`. */
  placeholder?: string;
  /** Shows the search input inside the popover. Set `false` for a short list that needs no
   * search: the options are then listed as-is and `searchPlaceholder`/`onSearchChange` are
   * ignored. Defaults to `true`. */
  searchable?: boolean;
  /** Placeholder for the search input inside the popover. Defaults to `"Search…"`. */
  searchPlaceholder?: string;
  /** Shown when the search term matches nothing. Defaults to `"No matches."`. */
  emptyMessage?: string;
  disabled?: boolean;
  /** Shows `loadingMessage` on the trigger instead of the placeholder/selection, and
   * disables the trigger and clear affordance alongside `disabled`. For a combobox whose
   * `options` are still being fetched. Defaults to `false`. */
  loading?: boolean;
  /** Trigger text shown while `loading` is true. Defaults to `"Loading…"`. */
  loadingMessage?: string;
  /** The options fetch failed. The trigger stays openable and the list shows an `InlineError` (with Retry when `onRetry` is set) instead of the options. */
  error?: ErrorInput;
  /** Re-runs the failed options fetch. */
  onRetry?: () => void;
  /** Shows a clear ("x") affordance on the trigger when a value is selected. Defaults to `true`. */
  clearable?: boolean;
  className?: string;
  id?: string;
  /** Forwarded to the trigger button, for test targeting (e.g. Playwright/Testing Library). */
  "data-testid"?: string;
  /** Display label for a group key (`ComboboxOption.group`). Falls back to the raw key
   * when an entry is missing. Only relevant when at least one option sets `group`. */
  groupLabels?: Record<string, string>;
  /** Portal target for the popover, forwarded to the underlying `PopoverContent`.
   * Needed when the combobox is opened from inside a modal Dialog/Sheet — pass the
   * Dialog/Sheet content element so the popover portals inside it instead of
   * `document.body`, which would otherwise fight with the Dialog's focus trap. */
  container?: ComponentProps<typeof PopoverContent>["container"];
  /** Switches the search input to server-driven mode: called with the raw search
   * text on every keystroke (and with `""` when the popover opens), and `options`
   * is rendered as-is instead of being filtered locally against `label`. Omit for
   * the default client-side filtering behavior. */
  onSearchChange?: (search: string) => void;
  /** Fallback trigger label used when the current selection's `value`(s) aren't
   * present in `options` — the case in server-driven search mode where the
   * selected option was found by an earlier query and isn't part of the current
   * result page. Ignored once a matching option is found in `options`. */
  selectedLabel?: string;
  /** Renders the popup's option list as a multi-column grid instead of a flat
   * label list — one column per entry here, each reading either the option's
   * own `label` (`key: "label"`) or `option.data[key]`. Useful when users need
   * more context than a label to tell options apart (e.g. an id/email/role
   * table instead of a bare name). Mutually exclusive with `group` — a grid
   * row has no natural place for a group header spanning several unrelated
   * columns, so `group` is ignored on every option while this is set. The
   * popup grows to fit the columns (at least as wide as the trigger). */
  columns?: GridColumn[];
  /** Lets the popup grow to the widest option (at least as wide as the trigger, at most
   * `min(40rem, 90vw)`) and wraps a longer label instead of cutting it off with an ellipsis,
   * so the whole text is readable in the open list. For options with long labels, e.g.
   * an id plus a name. Grid mode (`columns`) already grows to fit its columns. Defaults to
   * `false`: the popup is as wide as the trigger and long labels are truncated. */
  fitContent?: boolean;
}

export interface ComboboxSingleProps extends ComboboxBaseProps {
  /** Omitted or `false` for the (default) single-select shape below. */
  multiple?: false;
  /** Selected option's `value`, or `null`/`undefined` for no selection. */
  value?: string | null;
  /** Called with the newly selected option's `value`, or `null` when cleared. */
  onChange: (value: string | null) => void;
}

export interface ComboboxMultiProps extends ComboboxBaseProps {
  /** `true` selects the multi-select shape below. */
  multiple: true;
  /** Selected options' `value`s. */
  value: string[];
  /** Called with the full updated selection after a toggle, or `[]` when cleared. */
  onChange: (value: string[]) => void;
}

/**
 * Discriminated on `multiple`: the default (omitted/`false`) shape is the
 * original single-select API, unchanged (`value: string | null`); passing
 * `multiple: true` switches to the array-valued shape (`value: string[]`).
 */
export type ComboboxProps = ComboboxSingleProps | ComboboxMultiProps;

/** If the current multi-select selection is exactly one or more *fully* selected
 * groups and nothing else, returns those groups' labels joined by ", " (e.g. "Team A"
 * or "Team A, Team B") — so picking a manager's whole team via its header checkbox
 * shows the team's name on the trigger instead of a bare "6 selected". A group
 * selected alongside anything it doesn't fully cover (a partial group, or a full
 * group plus an extra individual pick) returns `null`, falling back to the count. */
function resolveGroupTriggerLabel(
  options: ComboboxOption[],
  selectedValues: string[],
  selectedSet: ReadonlySet<string>,
  groupLabel: (group: string) => string,
): string | null {
  const groupsPresent = Array.from(
    new Set(options.filter((o) => selectedSet.has(o.value) && o.group).map((o) => o.group as string)),
  );
  if (groupsPresent.length === 0) return null;

  const coveredValues = new Set<string>();
  const fullyCoveredGroups: string[] = [];
  for (const group of groupsPresent) {
    const members = groupMembers(options, group);
    if (members.length > 0 && members.every((v) => selectedSet.has(v))) {
      fullyCoveredGroups.push(group);
      for (const v of members) coveredValues.add(v);
    }
  }
  const hasLeftover = selectedValues.some((v) => !coveredValues.has(v));
  if (fullyCoveredGroups.length === 0 || hasLeftover) return null;
  return fullyCoveredGroups.map(groupLabel).join(", ");
}

/**
 * A searchable dropdown ("autocomplete box"), single- or multi-select
 * depending on the `multiple` prop: a button trigger showing the current
 * selection, opening a popover with a text filter above a scrollable option
 * list. Deliberately built on the existing `Popover` + `Input` primitives
 * rather than a `cmdk`-based `Command` component — this mirrors
 * `@bmsuisse/datagrid`'s `EnumFilter` (plain substring filter over a manually
 * rendered list), keeping the dependency footprint the same as the rest of
 * this package instead of introducing a new list/command library.
 */
export function Combobox(props: ComboboxProps): ReactElement {
  const {
    options,
    placeholder: placeholderProp,
    searchable = true,
    searchPlaceholder: searchPlaceholderProp,
    emptyMessage: emptyMessageProp,
    disabled,
    loading = false,
    loadingMessage: loadingMessageProp,
    error,
    onRetry,
    clearable = true,
    className,
    id,
    groupLabels,
    container,
    onSearchChange,
    selectedLabel,
    columns,
    fitContent = false,
  } = props;
  const { t } = useIntegratedI18n();
  const placeholder = placeholderProp ?? t("combobox.placeholder");
  const searchPlaceholder = searchPlaceholderProp ?? t("combobox.searchPlaceholder");
  const emptyMessage = emptyMessageProp ?? t("combobox.emptyMessage");
  const loadingMessage = loadingMessageProp ?? t("combobox.loadingMessage");
  const testId = props["data-testid"];
  const hasError = toErrorInfo(error) !== undefined;
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [listEl, setListEl] = useState<HTMLDivElement | null>(null);
  // True while the cursor was last moved by the pointer: that row is already on screen, so no scrolling.
  const pointerMovedActive = useRef(false);
  const listId = `${useId()}-listbox`;

  // Normalize both modes to an array so the rest of the component (rendering,
  // active-index bookkeeping) doesn't need to branch on `multiple` at all —
  // only `selectOption` and the clear affordance need mode-specific behavior.
  const selectedValues = useMemo<string[]>(
    () => (props.multiple ? props.value : props.value ? [props.value] : []),
    [props.multiple, props.value],
  );

  // A Set, so each of the (up to thousands of) rows checks its selection in O(1).
  const selectedSet = useMemo(() => new Set(selectedValues), [selectedValues]);

  const selectedOptions = useMemo(
    () => options.filter((option) => selectedSet.has(option.value)),
    [options, selectedSet],
  );

  // In server-driven search mode (`onSearchChange` given), `options` is assumed
  // to already be the caller's current result set — filtering it again locally
  // against a possibly-stale `search` term would double-filter and could hide
  // options the server already matched on fields other than `label`.
  const visibleOptions = useMemo(() => {
    if (!searchable || onSearchChange) return options;
    const term = search.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) => option.label.toLowerCase().includes(term));
  }, [options, search, searchable, onSearchChange]);

  // Reset the search box and re-point `activeIndex` at the current selection
  // each time the popover opens — intentionally NOT reactive to `options`/
  // `value` changes while it stays open, only to the open transition itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    setSearch("");
    if (searchable) onSearchChange?.("");
    const firstSelected = selectedValues[0];
    const selectedIdx = firstSelected ? options.findIndex((option) => option.value === firstSelected) : -1;
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    inputRef.current?.focus();
  }, [open]);

  // Keep the active index in range as the visible list shrinks/grows while typing.
  useEffect(() => {
    setActiveIndex((i) => Math.min(i, Math.max(visibleOptions.length - 1, 0)));
  }, [visibleOptions.length]);

  function selectOption(option: ComboboxOption): void {
    if (option.disabled) return;
    pointerMovedActive.current = false;
    if (props.multiple) {
      const next = props.value.includes(option.value)
        ? props.value.filter((v) => v !== option.value)
        : [...props.value, option.value];
      props.onChange(next);
      return; // multi-select stays open so the user can pick several
    }
    props.onChange(option.value);
    setOpen(false);
  }

  const groupLabel = useCallback((group: string): string => groupLabels?.[group] ?? group, [groupLabels]);

  // Rows are memoized, so they get callbacks that never change identity and read the latest state from here.
  const latest = useRef({ visibleOptions, selectOption, toggleGroup });
  useIsomorphicLayoutEffect(() => {
    latest.current = { visibleOptions, selectOption, toggleGroup };
  });
  const onToggleGroup = useCallback((group: string) => latest.current.toggleGroup(group), []);
  const selectAllLabel = useCallback(
    (group: string) => t("combobox.selectAllOfGroup", { group: groupLabel(group) }),
    [t, groupLabel],
  );
  const onSelectIndex = useCallback((index: number) => {
    const option = latest.current.visibleOptions[index];
    if (option) latest.current.selectOption(option);
  }, []);
  const onHoverIndex = useCallback((index: number) => {
    pointerMovedActive.current = true;
    setActiveIndex(index);
  }, []);

  useActiveRow(listEl, activeIndex, open && !hasError, pointerMovedActive, [visibleOptions, columns]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    // The list is replaced by the error line, so any option under the cursor is hidden.
    if (hasError) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      pointerMovedActive.current = false;
      setActiveIndex((i) => Math.min(i + 1, visibleOptions.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      pointerMovedActive.current = false;
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = visibleOptions[activeIndex];
      if (option) selectOption(option);
    }
  }


  // Only multi-select has group checkboxes. Over the full `options`, not `visibleOptions`: a group's
  // checkbox reflects members the search is hiding too.
  const groupStates = useMemo(
    () => (props.multiple ? groupCheckStates(options, selectedSet) : new Map<string, "checked">()),
    [props.multiple, options, selectedSet],
  );

  function toggleGroup(group: string): void {
    if (!props.multiple) return;
    const members = groupMembers(options, group);
    const next =
      groupStates.get(group) === "checked"
        ? props.value.filter((v) => !members.includes(v))
        : Array.from(new Set([...props.value, ...members]));
    props.onChange(next);
  }

  // "N selected" once 2+ are picked (multi-select only — single-select never exceeds
  // 1); the single label at exactly 1; the placeholder at 0; a fully-selected group's
  // own label(s) in place of the count when that applies (see resolveGroupTriggerLabel).
  const groupTriggerLabel = useMemo(
    () =>
      props.multiple && selectedOptions.length > 1
        ? resolveGroupTriggerLabel(options, selectedValues, selectedSet, groupLabel)
        : null,
    [props.multiple, selectedOptions.length, options, selectedValues, selectedSet, groupLabel],
  );
  const triggerLabel = loading
    ? loadingMessage
    : selectedOptions.length === 0
      ? (selectedValues.length > 0 ? (selectedLabel ?? placeholder) : placeholder)
      : selectedOptions.length === 1
        ? (selectedOptions[0]?.label ?? placeholder)
        : (groupTriggerLabel ?? t("combobox.selectedCount", { count: selectedOptions.length }));

  // Skipped entirely in grid mode (`columns` set) — its result is only ever
  // read from the flat/grouped rendering branch below, so building it there
  // would just re-walk `visibleOptions` on every keystroke for a value
  // nothing then reads.
  const renderChunks = useMemo(() => (columns ? [] : buildRenderChunks(visibleOptions)), [visibleOptions, columns]);
  const hasGroupCheckboxes = Boolean(props.multiple) && !columns && renderChunks.some((c) => c.kind === "group");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          data-testid={testId}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={hasError || undefined}
          // The trigger truncates a long selection: the title keeps the whole text readable on hover.
          title={selectedOptions.length > 0 && !loading ? selectedOptions.map((o) => o.label).join(", ") : undefined}
          disabled={disabled || loading}
          className={cn(
            "w-full justify-between font-normal hover:bg-foreground/5 hover:text-foreground aria-expanded:bg-foreground/5 aria-expanded:text-foreground",
            hasError && "border-destructive",
            (selectedOptions.length === 0 || loading) && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">{triggerLabel}</span>
          <span className="flex shrink-0 items-center gap-1">
            {clearable && !loading && selectedValues.length > 0 ? (
              <span
                role="button"
                aria-label={t("combobox.clearSelection")}
                tabIndex={-1}
                className="rounded-sm p-0.5 text-muted-foreground transition-[color,background-color,opacity,scale] duration-150 ease-out starting:scale-75 starting:opacity-0 hover:bg-foreground/10 hover:text-foreground motion-reduce:starting:scale-100 motion-reduce:transition-none"
                onClick={(event) => {
                  event.stopPropagation();
                  if (props.multiple) {
                    props.onChange([]);
                  } else {
                    props.onChange(null);
                  }
                }}
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </span>
            ) : null}
            <ChevronUpDownIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        container={container}
        className={cn(
          "w-[var(--radix-popover-trigger-width)] min-w-[10rem] p-2",
          (columns || fitContent) &&
            "w-max min-w-[var(--radix-popover-trigger-width)] max-w-[min(40rem,90vw)]",
        )}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <div className="flex flex-col gap-2">
          {searchable ? (
            <Input
              ref={inputRef}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                onSearchChange?.(event.target.value);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={
                !hasError && visibleOptions[activeIndex] ? optionDomId(listId, activeIndex) : undefined
              }
            />
          ) : null}
          <div
            ref={setListEl}
            id={listId}
            role={hasError ? undefined : hasGroupCheckboxes ? "group" : "listbox"}
            aria-label={hasError ? undefined : placeholder}
            aria-multiselectable={props.multiple && !hasError && !hasGroupCheckboxes ? true : undefined}
            className={cn("max-h-60 overflow-y-auto", !columns && "flex flex-col gap-0.5")}
          >
            {hasError ? (
              <div className="flex justify-center py-2">
                <InlineError error={error} onRetry={onRetry} />
              </div>
            ) : visibleOptions.length === 0 ? (
              <p className="py-2 text-center text-sm text-muted-foreground">{emptyMessage}</p>
            ) : columns ? (
              <GridOptions
                columns={columns}
                options={visibleOptions}
                multiple={Boolean(props.multiple)}
                selected={selectedSet}
                onSelect={onSelectIndex}
                onHover={onHoverIndex}
                listId={listId}
                testId={testId}
              />
            ) : (
              <OptionChunks
                chunks={renderChunks}
                selected={selectedSet}
                groupStates={groupStates}
                listId={listId}
                listLabel={placeholder}
                checkbox={Boolean(props.multiple)}
                groupCheckbox={Boolean(props.multiple)}
                hoverHighlight={!searchable}
                wrap={fitContent}
                testId={testId}
                onSelect={onSelectIndex}
                onHover={onHoverIndex}
                onToggleGroup={onToggleGroup}
                groupLabel={groupLabel}
                selectAllLabel={selectAllLabel}
              />
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
