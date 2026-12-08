import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { EllipsisVerticalIcon } from "@heroicons/react/24/outline";
import type { ReactElement } from "react";
import { memo, useMemo, useState } from "react";
import { Button } from "../components/ui/button";
import { DropdownMenuContent, DropdownMenuItem } from "../components/ui/dropdown-menu";
import { openTrigger } from "../components/ui/trigger";
import { stopRowClick } from "../lib/utils";
import { resolveMenuItems } from "./resolveMenuItems";
import type { MenuItem, MenuItemContext } from "./types";

/**
 * The per-row `rowActions` menu without one Base UI menu per row. A grid renders ONE
 * `<RowActionsMenuHost>` and every row only a `<RowActionsTrigger>` (a button wired to that host
 * through a Base UI detached-trigger handle, the row as the payload), so mounting or re-rendering
 * a row never pays for a menu's popup/floating state. Rendering and behavior match `ActionsMenu`.
 */
export type RowActionsHandle<TRow> = MenuPrimitive.Handle<MenuItemContext<TRow>>;

/** One stable handle for the lifetime of the grid. */
export function useRowActionsHandle<TRow>(): RowActionsHandle<TRow> {
  const [handle] = useState(() => MenuPrimitive.createHandle<MenuItemContext<TRow>>());
  return handle;
}

interface RowActionsMenuHostProps<TRow> {
  handle: RowActionsHandle<TRow>;
  items: readonly MenuItem<TRow>[];
}

/** The single menu all row triggers of one grid open. Renders no DOM until opened. */
export function RowActionsMenuHost<TRow>({ handle, items }: RowActionsMenuHostProps<TRow>): ReactElement {
  return (
    <MenuPrimitive.Root handle={handle}>
      {({ payload }) => (payload ? <RowActionsMenuContent items={items} ctx={payload} /> : null)}
    </MenuPrimitive.Root>
  );
}

function RowActionsMenuContent<TRow>({ items, ctx }: { items: readonly MenuItem<TRow>[]; ctx: MenuItemContext<TRow> }): ReactElement {
  const resolved = useMemo(() => resolveMenuItems(items, ctx), [items, ctx]);
  return (
    <DropdownMenuContent align="end">
      {resolved.map((item) => (
        <DropdownMenuItem key={item.id} danger={item.danger} disabled={item.isDisabled} onClick={() => item.onSelect(ctx)}>
          {item.label}
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  );
}

interface RowActionsTriggerProps<TRow> {
  handle: RowActionsHandle<TRow>;
  items: readonly MenuItem<TRow>[];
  row: TRow;
  /** Accessible label for the trigger button, e.g. "Row actions for 42". */
  triggerLabel: string;
}

function RowActionsTriggerImpl<TRow>({ handle, items, row, triggerLabel }: RowActionsTriggerProps<TRow>): ReactElement | null {
  // The payload is what the host resolves and calls `onSelect` with; keyed on the row so it only changes with the data.
  const ctx = useMemo<MenuItemContext<TRow>>(() => ({ row }), [row]);
  const hasItems = useMemo(() => resolveMenuItems(items, ctx).length > 0, [items, ctx]);
  if (!hasItems) return null;
  return (
    <MenuPrimitive.Trigger
      handle={handle}
      payload={ctx}
      {...openTrigger(
        true,
        <Button variant="ghost" size="icon" aria-label={triggerLabel} onClick={stopRowClick}>
          <EllipsisVerticalIcon className="h-4 w-4" aria-hidden />
        </Button>,
      )}
    />
  );
}

export const RowActionsTrigger = memo(RowActionsTriggerImpl) as typeof RowActionsTriggerImpl;
