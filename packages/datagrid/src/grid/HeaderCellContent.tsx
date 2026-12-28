import { BarsArrowDownIcon, BarsArrowUpIcon, FunnelIcon } from "@heroicons/react/24/outline";
import type { MouseEvent, ReactElement, ReactNode } from "react";
import { defaultAlign } from "../column/format";
import type { ColumnDef } from "../column/types";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { firstTextInput } from "../filter/focus";
import { useFilterLabels } from "../filter/labels";
import { MOBILE_MEDIA_QUERY, useMediaQuery } from "../hooks/useMediaQuery";
import { cn } from "../lib/utils";

export interface HeaderCellContentProps<TRow> {
  column: ColumnDef<TRow>;
  /** Id of the label element; the `<th>` points `aria-labelledby` at it. */
  labelId: string;
  sortDir?: "asc" | "desc";
  /** Set = the column renders as a sort toggle. */
  onToggleSort?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Set = the column gets a header funnel + popover holding this widget. */
  renderFilter?: () => ReactNode;
  filterActive?: boolean;
  /** `data-testid` of the filter funnel button; defaults to `filter-trigger-${column.id}`. */
  filterTriggerTestId?: string;
}

/**
 * A header cell's content — sort toggle (or plain label) plus the filter
 * funnel popover (a modal on mobile) — shared by `<DataGrid>` and `<TreeDataGrid>`. The `<th>`
 * itself (sizing, pinning, `aria-sort`, resize handle) stays with each grid.
 */
export function HeaderCellContent<TRow>({
  column,
  labelId,
  sortDir,
  onToggleSort,
  renderFilter,
  filterActive = false,
  filterTriggerTestId,
}: HeaderCellContentProps<TRow>): ReactElement {
  const labels = useFilterLabels();
  const isMobile = useMediaQuery(MOBILE_MEDIA_QUERY);
  const headerContent = column.renderHeader ? column.renderHeader(column) : column.header;
  const filterLabel = labels.filterAriaLabel(column.header);
  const filterTrigger = (
    <Button
      variant="ghost"
      size="icon"
      className="group shrink-0 data-[state=open]:bg-primary/15 data-[state=open]:ring-1 data-[state=open]:ring-primary/50"
      data-testid={filterTriggerTestId ?? `filter-trigger-${column.id}`}
      aria-label={filterLabel}
    >
      <FunnelIcon
        className={cn(
          "h-3 w-3 group-data-[state=open]:text-foreground group-data-[state=open]:opacity-100",
          filterActive ? "opacity-100 text-primary dark:text-ring" : "opacity-60",
        )}
        aria-hidden
      />
    </Button>
  );
  const align = defaultAlign(column);
  return (
    <div
      className={cn(
        "flex items-center gap-1",
        align === "right" && "justify-end",
        align === "center" && "justify-center",
      )}
    >
      {onToggleSort ? (
        <button
          type="button"
          id={labelId}
          data-testid={`sort-button-${column.id}`}
          className="-ml-1 flex items-center gap-1 rounded-sm px-1 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onToggleSort}
        >
          {headerContent}
          {sortDir === "asc" && <BarsArrowUpIcon className="h-3 w-3" aria-hidden />}
          {sortDir === "desc" && <BarsArrowDownIcon className="h-3 w-3" aria-hidden />}
        </button>
      ) : (
        // Not wrapped in a `<button>` (unlike the sortable branch above): a
        // disabled `<button>` swallows pointer events for its entire subtree,
        // silently breaking any interactive content a column's own `renderHeader`
        // embeds directly (bare filter inputs, "select/reject all" buttons) —
        // clicks never reach them at all, even though nothing looks wrong visually.
        <div id={labelId} className="-ml-1 flex items-center gap-1 px-1">
          {headerContent}
        </div>
      )}
      {renderFilter &&
        (isMobile ? (
          <Dialog>
            <DialogTrigger asChild>{filterTrigger}</DialogTrigger>
            <DialogContent
              className="max-h-[85vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto"
              focusOnOpen={firstTextInput}
            >
              <DialogTitle>{filterLabel}</DialogTitle>
              <DialogDescription className="sr-only">{filterLabel}</DialogDescription>
              {/* Widgets carry popover-era fixed widths; in the modal they fill it instead (the widget root, and the capped panel inside it). */}
              <div className="mt-4 [&>*]:w-full! [&>*]:max-w-none! [&>*>*]:max-w-none!">{renderFilter()}</div>
              <DialogFooter className="mt-4">
                <DialogClose render={<Button type="button" data-testid={`filter-done-${column.id}`} />}>
                  {labels.filterDone}
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : (
          <Popover>
            <PopoverTrigger asChild>{filterTrigger}</PopoverTrigger>
            <PopoverContent
              className="w-auto max-w-[var(--available-width)]"
              focusOnOpen={firstTextInput}
            >
              {renderFilter()}
            </PopoverContent>
          </Popover>
        ))}
    </div>
  );
}
