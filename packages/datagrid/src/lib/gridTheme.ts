/**
 * Theme hooks of the grid. Each class reads a CSS custom property and falls back to the look the grid
 * always had, so an app that sets none of them sees no change. A brand sets them next to its other
 * tokens (see the "Data grid tokens" section of the UI getting-started docs):
 *
 * - `--grid-header-bg` (default `--muted`): the header cells, and the totals row that mirrors them
 * - `--grid-header-foreground` (default: inherited text color)
 * - `--grid-header-font-weight` (default `500`)
 * - `--grid-header-font-size` (default: inherited size)
 * - `--grid-header-border` (default `--border`): the line under the header (above the totals row)
 * - `--grid-font-size` (default `0.875rem`): the text size of the whole table
 * - `--grid-pager-font-size` (default `0.875rem`): the paging / status line under the table
 * - `--grid-border` (default `--border`): the lines between body rows
 * - `--grid-column-border` (default `--border`): the vertical lines between columns (`transparent` hides them
 *   for every grid, `columnDividers={false}` drops them for one)
 *
 * Tailwind needs each class as a literal string in the source, so they are spelled out here in full.
 */
export const GRID_HEADER_BG = "bg-[color:var(--grid-header-bg,var(--muted))]";
export const GRID_HEADER_TEXT =
  "text-[color:var(--grid-header-foreground,inherit)] text-[length:var(--grid-header-font-size,inherit)]";
export const GRID_HEADER_WEIGHT = "font-[weight:var(--grid-header-font-weight,500)]";
export const GRID_HEADER_BORDER_B = "border-b border-b-[color:var(--grid-header-border,var(--border))]";
export const GRID_HEADER_BORDER_T = "border-t border-t-[color:var(--grid-header-border,var(--border))]";
export const GRID_COLUMN_DIVIDERS = "divide-x divide-[color:var(--grid-column-border,var(--border))]";
/** The line height of `text-sm` stays; only the size is themed. */
export const GRID_FONT_SIZE = "[font-size:var(--grid-font-size,0.875rem)]";
export const GRID_PAGER_FONT_SIZE = "[font-size:var(--grid-pager-font-size,0.875rem)]";
export const GRID_ROW_BORDER_B = "border-b border-b-[color:var(--grid-border,var(--border))]";
