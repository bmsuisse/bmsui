import { ChevronRightIcon } from "@heroicons/react/24/outline";
import type { HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from "react";
import { forwardRef, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMergedRefs } from "../../hooks/useMergedRefs";
import { useControllable } from "../../lib/radixCompat";
import { useIsomorphicLayoutEffect } from "../../lib/useIsomorphicLayoutEffect";
import { cn } from "../../lib/utils";
import { Checkbox } from "../../primitives/checkbox";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";

export interface TreeViewNode {
  id: string;
  /** Plain text: used for the default rendering, typeahead and `title`. */
  label: string;
  icon?: ReactNode;
  /** Already-known children. Omit for a lazy branch and set `hasChildren` instead. */
  children?: TreeViewNode[];
  /** Marks a branch whose children are not loaded yet (`onLoadChildren` fetches them on first expand). */
  hasChildren?: boolean;
  disabled?: boolean;
}

export interface TreeViewNodeState {
  level: number;
  expanded: boolean;
  selected: boolean;
  checked: boolean | "indeterminate";
  loading: boolean;
  error: boolean;
  isBranch: boolean;
}

export interface TreeViewLabels {
  loading: string;
  loadFailed: string;
  retry: string;
  empty: string;
}

export const treeViewLabelsFor = ({ t }: IntegratedI18n): TreeViewLabels => ({
  loading: t("treeView.loading"),
  loadFailed: t("treeView.loadFailed"),
  retry: t("treeView.retry"),
  empty: t("treeView.empty"),
});

export const defaultTreeViewLabels: TreeViewLabels = /* @__PURE__ */ treeViewLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface TreeViewProps extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect" | "defaultValue"> {
  nodes: TreeViewNode[];
  /** Controlled expanded node ids. */
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** `none` (default): rows are only expandable/activatable. `checkable` implies `multiple`. */
  selectionMode?: "none" | "single" | "multiple";
  /** Checkbox per row with tri-state parents (derived from loaded children). Selected ids hold the checked nodes. */
  checkable?: boolean;
  /** Controlled selected (or checked) node ids. */
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Click on a row (or Enter): open a page, show details. Fires in every selection mode. */
  onActivate?: (node: TreeViewNode) => void;
  /** Lazy children: called on the first expand of a branch without `children`. Rejecting shows an error row with Retry. */
  onLoadChildren?: (node: TreeViewNode) => Promise<TreeViewNode[]>;
  /** Replaces the icon + label content of a row. */
  renderNode?: (node: TreeViewNode, state: TreeViewNodeState) => ReactNode;
  labels?: Partial<TreeViewLabels>;
  /** Indent per level in px. Default 16. */
  indent?: number;
  /** Fades new rows in and rotates the chevron. Default true. */
  animated?: boolean;
  "aria-label"?: string;
}

type NodeRow = {
  kind: "node";
  node: TreeViewNode;
  level: number;
  setSize: number;
  posInSet: number;
  parentId: string | null;
  isBranch: boolean;
  expanded: boolean;
};
type Row = NodeRow | { kind: "loading" | "error"; id: string; level: number };

function computeCheckState(
  node: TreeViewNode,
  set: ReadonlySet<string>,
  childrenOf: (n: TreeViewNode) => TreeViewNode[] | undefined,
  memo: Map<string, boolean | "indeterminate">,
): boolean | "indeterminate" {
  const hit = memo.get(node.id);
  if (hit !== undefined) return hit;
  const rawKids = childrenOf(node);
  let hasEnabledKid = false;
  let allTrue = true;
  let allFalse = true;
  if (rawKids) {
    for (const k of rawKids) {
      if (k.disabled) continue;
      hasEnabledKid = true;
      const s = computeCheckState(k, set, childrenOf, memo);
      if (s !== true) allTrue = false;
      if (s !== false) allFalse = false;
      if (!allTrue && !allFalse) break;
    }
  }
  const state: boolean | "indeterminate" = !hasEnabledKid
    ? set.has(node.id)
    : allTrue
      ? true
      : allFalse
        ? false
        : "indeterminate";
  memo.set(node.id, state);
  return state;
}

interface TreeRowProps {
  node: TreeViewNode;
  level: number;
  setSize: number;
  posInSet: number;
  isBranch: boolean;
  expanded: boolean;
  selected: boolean;
  checked: boolean | "indeterminate";
  checkable: boolean;
  selectable: boolean;
  loading: boolean;
  error: boolean;
  tabbable: boolean;
  indent: number;
  fade: string;
  animated: boolean;
  renderNode: TreeViewProps["renderNode"];
  /** The three callbacks are stable (not recreated per render): rows are memoized on them. */
  onFocusRow: (id: string) => void;
  onClickRow: (id: string, target: HTMLElement, currentTarget: HTMLElement) => void;
  onToggleRow: (id: string) => void;
}

/** One node row. Memoized so moving focus or toggling one node re-renders that row, not all of them. */
const TreeRow = memo(function TreeRow({
  node,
  level,
  setSize,
  posInSet,
  isBranch,
  expanded,
  selected,
  checked,
  checkable,
  selectable,
  loading,
  error,
  tabbable,
  indent,
  fade,
  animated,
  renderNode,
  onFocusRow,
  onClickRow,
  onToggleRow,
}: TreeRowProps): ReactElement {
  const state: TreeViewNodeState = { level, expanded, selected, checked, loading, error, isBranch };
    return (
      <div
        role="treeitem"
        data-node-id={node.id}
        data-state={selected ? "selected" : undefined}
        tabIndex={tabbable ? 0 : -1}
        aria-level={level}
        aria-setsize={setSize}
        aria-posinset={posInSet}
        aria-expanded={isBranch ? expanded : undefined}
        aria-selected={checkable || !selectable ? undefined : selected}
        aria-checked={checkable ? (checked === "indeterminate" ? "mixed" : checked) : undefined}
        aria-disabled={node.disabled || undefined}
        aria-busy={loading || undefined}
        onFocus={(e) => {
          if (e.target === e.currentTarget) onFocusRow(node.id);
        }}
        onClick={(e) => onClickRow(node.id, e.target as HTMLElement, e.currentTarget)}
        style={{ paddingLeft: `${(level - 1) * indent + 4}px` }}
        className={cn(
          "flex min-h-8 min-w-0 cursor-default select-none items-center gap-1 rounded-md pr-2 outline-none pointer-coarse:min-h-11",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          "hover:bg-foreground/6",
          selected && "bg-primary/15 dark:bg-ring/25",
          node.disabled && "cursor-not-allowed opacity-50 hover:bg-transparent",
          fade,
        )}
      >
        <span
          aria-hidden
          className={cn("flex size-6 shrink-0 items-center justify-center text-muted-foreground", isBranch && !node.disabled && "cursor-pointer")}
          onClick={(e) => {
            if (!isBranch || node.disabled) return;
            e.stopPropagation();
            onToggleRow(node.id);
          }}
        >
          {isBranch && (
            <ChevronRightIcon
              className={cn("size-4", animated && "transition-transform duration-150 ease-out motion-reduce:transition-none", expanded && "rotate-90")}
            />
          )}
        </span>
        {checkable && (
          <Checkbox
            aria-hidden
            tabIndex={-1}
            checked={checked}
            disabled={node.disabled}
            className="pointer-events-none mr-1 shrink-0"
          />
        )}
        <span className="flex min-w-0 flex-1 items-center gap-2 py-1">
          {renderNode ? (
            renderNode(node, state)
          ) : (
            <>
              {node.icon && (
                <span aria-hidden className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-4">
                  {node.icon}
                </span>
              )}
              <span className="min-w-0 break-words" title={node.label}>
                {node.label}
              </span>
            </>
          )}
        </span>
      </div>
    );
});

/**
 * Standalone tree following the WAI-ARIA tree pattern: roving tabindex, Up/Down/Left/Right/Home/End,
 * Enter/Space, `*` (expand siblings) and typeahead. Optional single/multiple selection or tri-state
 * checkboxes, and lazy children with a loading and an error + retry row.
 */
export const TreeView = /* @__PURE__ */ forwardRef<HTMLDivElement, TreeViewProps>(function TreeView(
  {
    nodes,
    expandedIds,
    defaultExpandedIds,
    onExpandedChange,
    selectionMode = "none",
    checkable = false,
    selectedIds,
    defaultSelectedIds,
    onSelectedChange,
    onActivate,
    onLoadChildren,
    renderNode,
    labels,
    indent = 16,
    animated = true,
    className,
    onKeyDown,
    ...rest
  },
  ref,
) {
  const l = useLabels(treeViewLabelsFor, labels);
  const mode = checkable ? "multiple" : selectionMode;
  const [expanded, setExpanded] = useControllable(expandedIds, defaultExpandedIds ?? [], onExpandedChange);
  const [selected, setSelected] = useControllable(selectedIds, defaultSelectedIds ?? [], onSelectedChange);
  const [loaded, setLoaded] = useState<Record<string, TreeViewNode[]>>({});
  const [loadingIds, setLoadingIds] = useState<ReadonlySet<string>>(new Set());
  const [errorIds, setErrorIds] = useState<ReadonlySet<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mounted = useRef(true);
  const requested = useRef<Set<string>>(new Set());
  const typed = useRef<{ text: string; timer: ReturnType<typeof setTimeout> | undefined }>({ text: "", timer: undefined });

  useEffect(() => {
    mounted.current = true;
    const t = typed.current;
    return () => {
      mounted.current = false;
      clearTimeout(t.timer);
    };
  }, []);

  const childrenOf = useCallback((node: TreeViewNode): TreeViewNode[] | undefined => node.children ?? loaded[node.id], [loaded]);
  const isBranch = useCallback(
    (node: TreeViewNode): boolean => node.hasChildren === true || (childrenOf(node)?.length ?? 0) > 0,
    [childrenOf],
  );

  const expandedSet = useMemo(() => new Set(expanded), [expanded]);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  // id -> node and parent, over everything currently known.
  const index = useMemo(() => {
    const map = new Map<string, { node: TreeViewNode; parentId: string | null }>();
    const walk = (list: TreeViewNode[], parentId: string | null): void => {
      for (const node of list) {
        map.set(node.id, { node, parentId });
        const kids = node.children ?? loaded[node.id];
        if (kids) walk(kids, node.id);
      }
    };
    walk(nodes, null);
    return map;
  }, [nodes, loaded]);

  const rows = useMemo(() => {
    const out: Row[] = [];
    const walk = (list: TreeViewNode[], level: number, parentId: string | null): void => {
      list.forEach((node, i) => {
        const branch = isBranch(node);
        const open = branch && expandedSet.has(node.id);
        out.push({ kind: "node", node, level, setSize: list.length, posInSet: i + 1, parentId, isBranch: branch, expanded: open });
        if (!open) return;
        const kids = childrenOf(node);
        if (kids) walk(kids, level + 1, node.id);
        else if (loadingIds.has(node.id)) out.push({ kind: "loading", id: node.id, level: level + 1 });
        else if (errorIds.has(node.id)) out.push({ kind: "error", id: node.id, level: level + 1 });
      });
    };
    walk(nodes, 1, null);
    return out;
  }, [nodes, expandedSet, loadingIds, errorIds, childrenOf, isBranch]);

  const nodeRows = useMemo(() => rows.filter((r): r is NodeRow => r.kind === "node"), [rows]);

  const load = useCallback(
    (node: TreeViewNode): void => {
      if (!onLoadChildren) return;
      requested.current.add(node.id);
      setErrorIds((prev) => {
        if (!prev.has(node.id)) return prev;
        const next = new Set(prev);
        next.delete(node.id);
        return next;
      });
      setLoadingIds((prev) => new Set(prev).add(node.id));
      const finish = (): void =>
        setLoadingIds((prev) => {
          const next = new Set(prev);
          next.delete(node.id);
          return next;
        });
      onLoadChildren(node).then(
        (kids) => {
          if (!mounted.current) return;
          setLoaded((prev) => ({ ...prev, [node.id]: kids }));
          finish();
        },
        () => {
          if (!mounted.current) return;
          setErrorIds((prev) => new Set(prev).add(node.id));
          finish();
        },
      );
    },
    [onLoadChildren],
  );

  // Lazy branches load as soon as they are open, however they got opened (click, key, defaultExpandedIds).
  useEffect(() => {
    if (!onLoadChildren) return;
    for (const row of nodeRows) {
      const { node } = row;
      if (!row.expanded || node.children || loaded[node.id]) continue;
      if (requested.current.has(node.id) || loadingIds.has(node.id) || errorIds.has(node.id)) continue;
      load(node);
    }
  }, [nodeRows, loaded, loadingIds, errorIds, load, onLoadChildren]);

  // ---- selection ----
  const checkStates = useMemo(() => {
    const map = new Map<string, boolean | "indeterminate">();
    if (!checkable) return map;
    const visit = (node: TreeViewNode): boolean | "indeterminate" => {
      const rawKids = node.children ?? loaded[node.id];
      let hasEnabledKid = false;
      let allTrue = true;
      let allFalse = true;
      if (rawKids) {
        for (const k of rawKids) {
          const s = visit(k);
          if (k.disabled) continue;
          hasEnabledKid = true;
          if (s !== true) allTrue = false;
          if (s !== false) allFalse = false;
        }
      }
      const state: boolean | "indeterminate" = !hasEnabledKid
        ? selectedSet.has(node.id)
        : allTrue
          ? true
          : allFalse
            ? false
            : "indeterminate";
      map.set(node.id, state);
      return state;
    };
    for (const node of nodes) visit(node);
    return map;
  }, [nodes, loaded, selectedSet, checkable]);

  const toggleChecked = (node: TreeViewNode): void => {
    const next = new Set(selectedSet);
    const target = (checkStates.get(node.id) ?? false) !== true;
    const apply = (n: TreeViewNode): void => {
      if (n.disabled) return;
      if (target) next.add(n.id);
      else next.delete(n.id);
      for (const k of childrenOf(n) ?? []) apply(k);
    };
    apply(node);
    const memo = new Map<string, boolean | "indeterminate">();
    let parentId = index.get(node.id)?.parentId ?? null;
    while (parentId !== null) {
      const parent = index.get(parentId);
      if (!parent) break;
      if (computeCheckState(parent.node, next, childrenOf, memo) === true) next.add(parentId);
      else next.delete(parentId);
      parentId = parent.parentId;
    }
    setSelected([...next]);
  };

  const select = (node: TreeViewNode): void => {
    if (node.disabled) return;
    if (checkable) toggleChecked(node);
    else if (mode === "single") {
      if (!selectedSet.has(node.id) || selected.length !== 1) setSelected([node.id]);
    } else if (mode === "multiple") {
      setSelected(selectedSet.has(node.id) ? selected.filter((id) => id !== node.id) : [...selected, node.id]);
    }
  };

  // ---- expansion ----
  const setOpen = (id: string, open: boolean): void => {
    if (open === expandedSet.has(id)) return;
    setExpanded(open ? [...expanded, id] : expanded.filter((x) => x !== id));
  };

  const retry = (id: string): void => {
    const node = index.get(id)?.node;
    if (node) load(node);
  };

  // ---- focus ----
  const effectiveActive =
    activeId !== null && nodeRows.some((r) => r.node.id === activeId)
      ? activeId
      : (nodeRows.find((r) => selectedSet.has(r.node.id))?.node.id ?? nodeRows[0]?.node.id ?? null);

  const focusNode = (id: string): void => {
    setActiveId(id);
    const items = Array.from(containerRef.current?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []);
    items.find((item) => item.dataset.nodeId === id)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    const id = target.dataset?.nodeId;
    if (target.getAttribute("role") !== "treeitem" || !id) return;
    const pos = nodeRows.findIndex((r) => r.node.id === id);
    const row = nodeRows[pos];
    if (!row) return;
    const { node } = row;
    const key = event.key;
    const go = (r: NodeRow | undefined): void => {
      event.preventDefault();
      if (r) focusNode(r.node.id);
    };
    if (key === "ArrowDown") return go(nodeRows[pos + 1]);
    if (key === "ArrowUp") return go(nodeRows[pos - 1]);
    if (key === "Home") return go(nodeRows[0]);
    if (key === "End") return go(nodeRows[nodeRows.length - 1]);
    if (key === "ArrowRight") {
      event.preventDefault();
      if (!row.isBranch || node.disabled) return;
      if (errorIds.has(node.id)) retry(node.id);
      else if (!row.expanded) setOpen(node.id, true);
      else {
        const nextRow = nodeRows[pos + 1];
        if (nextRow?.parentId === node.id) focusNode(nextRow.node.id);
      }
      return;
    }
    if (key === "ArrowLeft") {
      event.preventDefault();
      if (row.expanded && !node.disabled) setOpen(node.id, false);
      else if (row.parentId !== null) focusNode(row.parentId);
      return;
    }
    if (key === "*") {
      event.preventDefault();
      const siblings = nodeRows.filter((r) => r.parentId === row.parentId && r.isBranch && !r.node.disabled);
      const add = siblings.filter((r) => !expandedSet.has(r.node.id)).map((r) => r.node.id);
      if (add.length > 0) setExpanded([...expanded, ...add]);
      return;
    }
    if (key === " " || key === "Enter") {
      event.preventDefault();
      if (node.disabled) return;
      if (mode !== "none") select(node);
      else if (key === "Enter" && row.isBranch) setOpen(node.id, !row.expanded);
      if (key === "Enter") onActivate?.(node);
      return;
    }
    // Typeahead: printable characters build a prefix; a lone or repeated letter cycles from the next row.
    if (key.length === 1) {
      const t = typed.current;
      clearTimeout(t.timer);
      t.text += key.toLowerCase();
      t.timer = setTimeout(() => {
        t.text = "";
      }, 500);
      const repeated = t.text.split("").every((c) => c === t.text[0]);
      const needle = repeated ? t.text.slice(0, 1) : t.text;
      const start = repeated ? pos + 1 : pos;
      const order = [...nodeRows.slice(start), ...nodeRows.slice(0, start)];
      const hit = order.find((r) => !r.node.disabled && r.node.label.toLowerCase().startsWith(needle));
      if (hit) focusNode(hit.node.id);
    }
  };

  const setRefs = useMergedRefs(containerRef, ref);

  // Rows are memoized, so they get callbacks that never change identity and read the latest state from here.
  const latest = useRef({ rows: nodeRows, mode, select, setOpen, onActivate });
  useIsomorphicLayoutEffect(() => {
    latest.current = { rows: nodeRows, mode, select, setOpen, onActivate };
  });
  const onFocusRow = useCallback((id: string) => setActiveId(id), []);
  const onClickRow = useCallback((id: string, target: HTMLElement, currentTarget: HTMLElement) => {
    // Controls rendered by `renderNode` (buttons, links, menus) handle their own clicks.
    const inner = target.closest?.("button, a, input, select, textarea, [role=menuitem]");
    if (inner && inner !== currentTarget && currentTarget.contains(inner)) return;
    setActiveId(id);
    const { rows, mode: currentMode, select: pick, setOpen: open, onActivate: activate } = latest.current;
    const row = rows.find((r) => r.node.id === id);
    if (!row || row.node.disabled) return;
    if (currentMode !== "none") pick(row.node);
    else if (row.isBranch) open(id, !row.expanded);
    activate?.(row.node);
  }, []);
  const onToggleRow = useCallback((id: string) => {
    const row = latest.current.rows.find((r) => r.node.id === id);
    if (!row || !row.isBranch || row.node.disabled) return;
    setActiveId(id);
    latest.current.setOpen(id, !row.expanded);
  }, []);

  if (nodes.length === 0) {
    return (
      <p className={cn("p-2 text-sm text-muted-foreground", className)} data-slot="tree-view-empty">
        {l.empty}
      </p>
    );
  }

  const fade = animated ? "transition-opacity duration-150 ease-out starting:opacity-0 motion-reduce:transition-none" : "";

  return (
    <div
      ref={setRefs}
      role="tree"
      aria-multiselectable={mode === "multiple" && !checkable ? true : undefined}
      data-slot="tree-view"
      className={cn("flex min-w-0 flex-col text-sm", className)}
      onKeyDown={handleKeyDown}
      {...rest}
    >
      {rows.map((row) => {
        if (row.kind !== "node") {
          const pad = { paddingLeft: `${(row.level - 1) * indent + 4}px` };
          return (
            <div
              key={`${row.kind}-${row.id}`}
              role="treeitem"
              aria-level={row.level}
              aria-disabled="true"
              style={pad}
              className={cn("flex min-h-8 items-center gap-2 py-1 pr-2", fade)}
            >
              <span className="size-6 shrink-0" aria-hidden />
              {row.kind === "loading" ? (
                <span role="status" className="text-muted-foreground">
                  {l.loading}
                </span>
              ) : (
                <>
                  <span role="alert" className="min-w-0 break-words text-red-700 dark:text-red-300">
                    {l.loadFailed}
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => retry(row.id)}
                    className="shrink-0 rounded-md px-2 py-1 font-medium underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:min-h-11"
                  >
                    {l.retry}
                  </button>
                </>
              )}
            </div>
          );
        }
        const { node } = row;
        const isChecked = checkable ? (checkStates.get(node.id) ?? false) : false;
        const isSelected = !checkable && mode !== "none" && selectedSet.has(node.id);
        return (
          <TreeRow
            key={node.id}
            node={node}
            level={row.level}
            setSize={row.setSize}
            posInSet={row.posInSet}
            isBranch={row.isBranch}
            expanded={row.expanded}
            selected={isSelected}
            checked={isChecked}
            checkable={checkable}
            selectable={mode !== "none"}
            loading={loadingIds.has(node.id)}
            error={errorIds.has(node.id)}
            tabbable={node.id === effectiveActive}
            indent={indent}
            fade={fade}
            animated={animated}
            renderNode={renderNode}
            onFocusRow={onFocusRow}
            onClickRow={onClickRow}
            onToggleRow={onToggleRow}
          />
        );
      })}
    </div>
  );
});
