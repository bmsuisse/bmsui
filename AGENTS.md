# AGENTS.md

```
packages/ui/         @bmsuisse/ui        React primitives + composed patterns
packages/datagrid/   @bmsuisse/datagrid  React datagrid (TanStack Table v9)
packages/ui-native/  @bmsuisse/ui-native React Native counterpart of ui (jest + RNTL)
python/datagrid/     bmsdna-datagrid     filter/sort contract -> SQL / Meilisearch
plugins/bmsui/       Claude Code plugin for apps that consume the packages
e2e/server/          FastAPI harness for packages/datagrid/e2e
php/bmsui-blade/     the BMS design as Blade components for PHP/Laravel
```

## Where to look

- What exists, exact props and signatures: `packages/*/api-report.md`, TSDoc in the source
- Usage and examples: `docs-site/docs/`, `packages/*/README.md`, `packages/ui/stories/`
- Running it: `packages/*/demo`, `bun run check`, `python/datagrid` (`uv run pytest`)

## Rules

- Public API change: `bun run build && bun run api-report` and commit the result (CI diffs it).
- The filter contract exists twice, by hand: `packages/datagrid/src/filter/types.ts` and
  `python/datagrid/bmsdna/datagrid/filters.py`. A new operator goes in both, plus `evaluate.ts`,
  `sql.py` and `meili.py`.
- One query uses `sql.py` or `meili.py`, never both. `meili.py` raising `UnsupportedOperatorError`
  (`contains`/`startsWith`/`endsWith`, and `ignoreCase` with `eq`/`neq`/`in`/`notIn`) is intended, not a bug
  to patch: Meilisearch has no such filter. For substring/prefix matching use its full-text `q`;
  case-insensitive exact matches have no filter equivalent.
- `ColumnDef.sortable` / `filterable` default to `false`; set them for the column to show a sort or filter control.
- `packages/ui/src/primitives/` — shadcn/ui-based base components (`Button`,
  `Input`, `Label`, `Textarea`, `Card`, `Badge`, `Dialog`, `Popover`,
  `Select`, `Skeleton`, `DropdownMenu`, `Sheet`, `Tooltip`). These were
  independently copy-pasted across a sales app, a contract-management app,
  and separately in **5 different master-data-management apps** — this
  package is meant to be the one copy going forward.
  `DropdownMenu` is intentionally more complete than the datagrid package's
  internal one (`packages/datagrid/src/components/ui/dropdown-menu.tsx`,
  which only has what `ActionsMenu` needs) — it also has
  `CheckboxItem`/`RadioItem`/`RadioGroup`/`Sub*`/`Shortcut` for general use.
  `Sheet` and `Tooltip` (added in v0.2.0, driven by real gaps found
  integrating the sales app) have no `tailwindcss-animate` dependency anywhere in
  this monorepo — `Sheet`'s slide transition uses a plain
  `transition-transform` + `translate-x`/`translate-y` toggle off Radix's own
  `data-[state=...]` attribute instead of assuming that plugin is installed;
  `Tooltip`'s content has no enter/exit animation classes at all, for the
  same reason. `Button` also gained `secondary`/`link` variants and
  `xs`/`lg`/`icon-xs`/`icon-sm`/`icon-lg` sizes, and `DialogContent` gained
  an opt-out `showCloseButton` prop (default `true`) — all purely additive,
  found missing when comparing against the sales app's own (base-ui-based, see
  below) `Button`/`Dialog` APIs. `DialogContent` also gained a
  `max-h-[85vh] overflow-y-auto` safety net (v0.2.1) — the base primitive
  previously had no built-in scroll handling at all for content taller than
  the viewport, discovered migrating the sales app's `ComposeMailDialog` (a
  tiptap editor + address-chip inputs that can genuinely overflow a short
  viewport). `DialogContent` became a real `flex flex-col` layout with a new
  `DialogBody` (v0.16.1) — that v0.2.1 safety net let `DialogContent` scroll
  as one single box, but that meant `DialogHeader`/`DialogFooter` scrolled
  away with the body too, *and* the scrollbar it grew ran the full height of
  the dialog even though only the body content between them ever needed one
  — both found migrating CCMT2's bonus-rule edit modal once a new panel
  pushed it past 85vh for the first time, the second only after trying (and
  discarding) a `position: sticky` header/footer as this version's first fix,
  which kept title/actions in place but didn't move the scrollbar off
  `DialogContent`. `DialogHeader`/`DialogFooter` are now `shrink-0` and own
  their own padding directly (`DialogContent` itself carries none anymore);
  `DialogBody` is the one `flex-1 overflow-y-auto` region, so its scrollbar
  only ever runs alongside the body, and the close `X` button goes back to
  plain `absolute right-4 top-4` (`DialogContent` no longer scrolls, so an
  absolute child of it just stays put with no extra work). `min-h-0` on
  `DialogBody` is load-bearing, not decorative — flexbox's default
  `min-height: auto` on a flex item refuses to shrink below its content's
  natural height, which silently defeats `overflow-y-auto` and lets
  `DialogContent` grow past `max-h-[85vh]` instead of ever scrolling.
  v0.16.2 removed v0.16.1's `DialogFooter` `-mt-6` overlap: the footer
  pulled itself up over the scrolling body's `pb-6` with no background, so
  scrolled content showed through under the buttons (bmsui#70, CCMT2
  #29642), and the header had no gap to the first field (bmsui#71, CCMT2
  #29632). Now nothing overlaps: `DialogHeader`/`DialogFooter` are opaque
  `bg-background` and deliberately *not* positioned (ResponsivePanel's
  absolute corner resize handles must stay on top of them). Spacing is split
  so the 1px focus ring of the first/last field is never clipped by the
  scroll container: header `pb-3` + body `pt-1`, body `pb-1` + footer `pt-3`
  (16px each); body `pb-6` when no footer follows (`:has(+[data-slot=
  dialog-footer])`), footer `pt-1` directly after a header or an empty body,
  an empty body before a footer (`ConfirmDialog`/`QuestionDialog`) is hidden
  so their description-to-buttons gap stays 16px, and without a footer it
  tops the header's `pb-3` up to the 24px bottom inset. `DialogBody` (now
  `forwardRef`) toggles `data-overflow-top`/`data-overflow-bottom` on itself
  from a scroll listener + Resize/MutationObserver (set on the DOM node, no
  re-render); the header/footer show an inset `--dialog-divider` hairline
  (12% foreground in light, since `--color-border` is near-invisible on the
  light surface; `--color-border` in dark) only
  while content is actually hidden behind them. The layout relies on `:has()`
  and data-slot sibling selectors, fine for Tailwind v4's browser baseline.
  One accepted, permanent behavior change from before *any* of this:
  `DialogFooter`'s gap above it can no longer margin-collapse with a
  trailing body element's own bottom margin the way a plain `mt-4` on a
  non-flex `DialogContent` could — margins never collapse across flex-item
  boundaries at all, which is inherent to `DialogContent`
  being flex-based now, not a further choice made on top of it. `Modal`/
  `FormModal`/`ResponsivePanel` all wrap their `children` in the new
  `DialogBody`; `FormModal`'s `<form>` additionally needs its own
  `flex min-h-0 flex-1 flex-col` — it's `DialogContent`'s only direct child
  (wrapping `DialogHeader`+`DialogBody`+`DialogFooter` together), so without
  making the form itself a flex column too, `DialogBody` inside it isn't a
  flex item at all and its `flex-1`/`min-h-0` do nothing. `Button` gained
  `[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0` on its base
  classes (v0.4.5) — the contract-management app's own `Button` had this and
  relied on it everywhere a bare `lucide-react` icon is passed as a child
  with no explicit sizing classes; without it, migrating that app to this
  `Button` would have rendered oversized/unconstrained icons in every icon
  button. `Badge` gained a `warning` variant (v0.4.5, `bg-amber-100`/
  `text-amber-900` with `dark:` shades) for the same reason — the
  contract-management app had one and uses it for pending/warning states
  (e.g. the approvals page), and no equivalent tone existed on this
  package's `Badge` (only `StatusBadge` had warning/amber via its own
  fixed-palette tone map). `Input` gained `min-w-0`, `file:*`, and
  `selection:*` classes (v0.4.6) — the contract-management app's own
  `Input` had these (needed for its `<input type="file">` usages and to
  shrink inside flex rows) and this package's lacked them entirely; found
  after some of that app's call sites had already switched to this `Input`
  while others hadn't, mid-migration. Ref-forwarding was already correct,
  just untested — added a test for it alongside.
- `packages/ui/src/patterns/` — components composed on top of the
  primitives, one subfolder per pattern, each addressing a specific
  duplication found in the survey:
  - `modal/` — `Modal` (base header/body/footer wrapper), `ConfirmDialog`
    (auto-closes on successful confirm, stays open + logs on rejection),
    `FormModal` (wraps a `<form>`, does **not** auto-close after submit —
    that's the caller's call, unlike `ConfirmDialog`). Replaces the same
    Dialog+Header+Title+Footer shape the contract-management app had reimplemented 11 times.
    `FormModal` gained `className` (v0.2.1, matching `Modal`'s own prop —
    it was missing entirely, found migrating `ComposeMailDialog`, which
    needs a narrower/taller dialog than the default) and `submitDisabled`
    (v0.2.1 — disables Save on top of the automatic pending-state disable,
    for client-side-invalid forms; found migrating `PostponeTaskDialog`,
    which needs the submit button disabled until required fields are
    filled, not just during the async save itself). `FormModal` gained
    `submitTestId`/`cancelTestId` (v0.3.1) — the migrated `PostponeTaskDialog`
    silently dropped its own submit button's test id (the pre-migration
    hand-rolled dialog had one; `FormModal` had no way to forward one),
    breaking a Playwright E2E test that waited on it. Same convention as
    `Combobox`'s own `"data-testid"` prop, split into two named props since
    this component renders two buttons.
    `ResponsivePanel` (v0.9.0, extended in v0.10.0) — same `Modal` shape (title/description/
    footer), but sized wider on desktop (`size` prop: `sm`/`md`/`lg`/`xl`,
    default `lg` i.e. `max-w-2xl` vs. `Modal`'s fixed `max-w-md`) and
    rendered as a bottom-sheet `Sheet` drawer below the `lg` breakpoint
    instead of a centered dialog. Since the drawer is already full-width,
    `size` controls its max height there instead (`50vh`/`70vh`/`90vh`/
    `96vh`) rather than being a no-op; a centered floating box
    with its own scroll region reads as a leftover desktop shape on a
    phone. Ported from an app-local `Modal` component (OneSales) that had
    solved this ad hoc; kept deliberately simpler than that original at
    first (no resizable drag handle or slow-enter animation), since the
    `Sheet` primitive didn't support those either — both were since added
    (see below). Introduces `useMediaQuery`
    (`packages/ui/src/lib/useMediaQuery.ts`, exported from the package
    root), the first `matchMedia`-based hook in this library — needed a
    `window.matchMedia` polyfill added to `tests/setup.ts` since jsdom
    doesn't implement it.
    `resizable`/`closeOnOutsideClick` (v0.10.0) — opt-in, default `false`/
    `true` respectively so existing consumers are unaffected. `resizable`
    adds a drag handle: on desktop, a top-left corner grip on `DialogContent`
    that tracks pointer deltas and switches the dialog from Radix's centered
    transform to explicit `fixed left/top/width/height` (min 320×240, capped
    to the viewport minus a margin) once dragging starts, keeping the
    bottom-right corner anchored; on mobile, ported OneSales's existing
    bottom-sheet drag handle into `SheetContent` (`resizable` prop there
    too, bottom side only) — drags height between 30vh–95vh. `size` becomes
    just the starting size once `resizable` is set. `closeOnOutsideClick`
    passes an `onInteractOutside` that calls `preventDefault()` when `false`,
    onto both `DialogContent` and `SheetContent` — Esc and the header's
    close button still work either way.
    `draggable` + all-four-corner resize (v0.11.0) — `resizable` now renders
    a grip on all four corners (each drags the opposite corner as the
    anchor), not just top-left. New `draggable` prop (default `false`) makes
    the desktop header itself a drag handle to reposition the whole panel,
    reusing the same pointer-tracking hook as resize. Both share one clamp:
    move and resize deltas are always kept within a 16px viewport margin, so
    the panel can never end up (partly) off-screen with no way to drag it
    back. Fixed a real bug here: Tailwind v4 compiles `-translate-x-1/2`/
    `-translate-y-1/2` (Radix's centering classes on `DialogContent`) to the
    standalone CSS `translate` property, not `transform` — so overriding
    `transform: none` inline, as the original resizable/draggable code did,
    left that half-width/half-height shift in effect and rendered the panel
    off-screen after a move-then-resize sequence. Fix is to also set
    `translate: none` inline once dragging starts. jsdom has no `PointerEvent`
    constructor at all, so `tests/setup.ts` now polyfills one (`extends
    MouseEvent`) — without it, `fireEvent.pointerDown/Move` silently drop
    `clientX`/`clientY` and any test asserting drag deltas gets `NaN`.
    Footer button placement convention: `DialogFooter`/`SheetFooter` are
    `flex justify-end gap-2`, right by default for a single action (OK/Done)
    or an adjacent pair (Cancel + Submit). For a split pair like Previous/Next
    — one button pinned left, the other right — wrap both in a single
    `<div className="flex w-full justify-between">` and pass that as
    `footer`; being one full-width flex child, it fills the row and the
    parent's `justify-end` has nothing left to do. No separate `leftActions`/
    `rightActions` prop needed for this.
  - `form-field/` — `FormField`, the "label + input + error/description"
    wrapper. Auto-generates an id via `useId()` unless the child already has
    one or `htmlFor` is passed; wires `aria-invalid`/`aria-describedby` onto
    the single child via `cloneElement`.
  - `error-state/`, `async-boundary/`, `loading-spinner/LoadingState` (ui 0.17.0, #78) — the
    shared loading/error vocabulary for server-fetched data. `ErrorState` (block/compact:
    icon, title, message, collapsible `details`, Retry) and `InlineError` (one line, for
    dropdowns/filters/banners) take `error: ErrorInput` = `string | Error | {title,message,details}`
    (normalize with `toErrorInfo`), so a TanStack Query/SWR error can be passed straight
    through. `LoadingState` is a skeleton (or spinner) that appears only after 150ms;
    `RefreshBar` is the thin bar for a refetch over visible data; `AsyncBoundary` wires
    loading → error → empty → content; pass `hasData={query.data !== undefined}` so a refetch keeps
    the content (bar) and an error over stale data becomes a banner — without it children never render
    during `loading`/`error`. `useDelayedFlag` is the 150ms hook behind `LoadingState`. Convention: first load = skeleton, refetch = keep data +
    bar, error without data = `ErrorState`, error with stale data = data + `InlineError`
    banner. `Combobox`, `TagCombobox`, `SearchBar`, `SearchPanel` and `KpiCard` take
    `error`/`onRetry`; `SearchBar`/`SearchPanel` `isLoading` is now `loading` (old name
    deprecated alias). New server-backed components should follow this, not invent props.
    `retryProps` (v0.24.0) on `ErrorState`, `InlineError` and `AsyncBoundary` puts a `data-testid`
    or a taller `className` (44px tap target on phones) on the Retry button; `onClick`/`type` stay
    with `onRetry`. `DateRangePicker` takes `aria-describedby` (v0.24.0) for an outer hint and joins
    it with its own error message id on both fields.
  - `alert-box/` — `AlertBox`, an error/warning/info/success banner.
    `error` reuses the shared `destructive` theme token; `warning`/`info`/
    `success` use fixed Tailwind palette colors (amber/sky/emerald) because
    the shared theme has no tokens for those yet — see the comment in
    `AlertBox.tsx` before adding a fourth ad hoc palette choice elsewhere.
  - `status-badge/` — `StatusBadge`, status-string -> color badge. Resolves
    a tone via: explicit `tone` prop > caller's `toneMap` > a small built-in
    English status vocabulary (`approved`/`pending`/`rejected`/etc.) >
    `neutral` fallback. Uses the same warning/info/success color choices as
    `AlertBox` for visual consistency between the two.
  - `button-group/` — `ButtonGroup` (v0.5.0), a single-select segmented
    control (e.g. an ignore/create/update per-row choice) — built on
    `Button` rather than a bespoke element so segments get its variant/size/
    disabled/focus-visible styling for free. Selected segment uses
    `variant="default"`, the rest `variant="outline"`; segments are visually
    joined via `rounded-none` (first/last get `rounded-l-md`/`rounded-r-md`)
    and `-ml-px` overlap, with `hover:z-10`/`focus-visible:z-10` on each
    segment so its own border draws over the neighbor's instead of being
    clipped underneath it. Added for OneSales's contact-sync review UI,
    which previously used a plain `<select>` for this same three-way
    choice on desktop and had no mobile treatment at all — that plain
    `<select>` becomes a `ButtonGroup` on both.
  - `loading-spinner/` — `LoadingSpinner` (inline, `size` + optional
    `label`) and `LoadingOverlay` (centers a larger spinner in its
    container). Deliberately did **not** adopt the sales app's existing
    bespoke SVG loader kit (several named animation variants sized by raw
    pixels) — that's specific to that app and not what the
    contract-management app's `Loader2`-based ad hoc spinners (the thing
    actually being consolidated) look like.
  - `search-bar/` — `SearchBar` (v0.6.0), a pill-shaped search input:
    leading icon (swaps to a `LoadingSpinner` while `isLoading`), trailing
    clear button once `value` is non-empty (`onClear`, defaulting to
    `onChange("")`; pass `onClear={false}` to hide it outright). Unlike
    `Combobox`, it renders no dropdown/result list of its own — just the
    input chrome, same shape OneSales's mobile customer list and product
    search pages had each hand-rolled independently. `clearLabel` (default
    `"Clear search"`) follows the same "labels are props with an English
    default" convention as `ConfirmDialog`'s `confirmLabel`/`cancelLabel`,
    for callers that localize. The input strips Chromium/Safari's own
    native `type="search"` clear/decoration controls
    (`[&::-webkit-search-cancel-button]`/`[&::-webkit-search-decoration]`
    `appearance-none`, v0.6.3) — left alone, the browser draws its own ×
    on top of this component's custom one, so a non-empty value showed two
    overlapping clear buttons. Found integrating this into OneSales's
    mobile customer list.
  - `combobox/` — `Combobox`, a searchable single- or multi-select
    ("autocomplete box") discriminated on a `multiple` prop (omitted/`false`
    keeps the original `value: string | null` shape unchanged; `multiple:
    true` switches to `value: string[]`, added in v0.2.0 after the sales
    app's own `ComboBox` turned out to need multi-select): a `Button` trigger
    showing the current selection (or an "N selected" summary once 2+ are
    picked, in multi-select mode) opening a `Popover` with an `Input` search
    filter above a scrollable option list (arrow-key navigation + Enter to
    select, click-to-select — in multi-select mode, selecting toggles the
    option and keeps the popover open rather than closing it). Deliberately
    built on the existing `Popover`/`Input` primitives rather than pulling in
    `cmdk`/a `Command` component — mirrors `@bmsuisse/datagrid`'s `EnumFilter`
    (plain substring filter over a manually rendered list), consistent with
    the earlier decision to drop `cmdk` from `EnumFilter` itself (see that
    file's history) rather than introduce it here for a single component.
    Also takes an optional `"data-testid"` (v0.2.1, forwarded to the trigger
    button) — the component has no other way to expose a stable test hook
    since it renders no DOM elements a consumer controls directly. Every
    option row also carries `data-option-value` (the option's `value`,
    always present) and, when a `"data-testid"` was given, `data-testid`
    suffixed `-option` (v0.3.2) — matching the old per-app `ComboBox`
    convention (`${testId}-option` on each row) so E2E selectors like
    `[data-testid="x-option"][data-option-value="y"]` keep working after a
    migration to this component.
    Options can carry a `group` key (v0.3.0) to render under a bold header,
    with a tri-state "select all" checkbox in multi-select mode (unchecked/
    checked/indeterminate, reflecting how many of the group's members are
    selected — toggling it selects or clears the whole group). Options
    sharing a `group` must be contiguous in `options`; a `groupLabels` prop
    maps a group key to its display label. When the selection resolves to
    one or more fully-selected groups and nothing else, the trigger shows
    those groups' labels (comma-joined) instead of a bare count — driven by
    the sales app's sales-agent filter, which previously faked grouping with
    page-local sentinel option rows (see AGENTS.md's UI-hack rule).
    A group header sticks to the top of the scrolling option list while its
    members scroll past (v0.6.2, mirroring `@bmsuisse/datagrid`'s own
    sticky-group-header fix) — `sticky top-0` with an opaque `bg-muted`
    background so scrolled rows don't show through. Options render grouped
    into per-group chunks (a header plus all of that group's rows sharing one
    wrapper `<div>`, see `buildRenderChunks`) rather than each row getting its
    own top-level sibling div — a sticky element can't stay pinned beyond its
    containing block, so the earlier per-row-div shape unstuck the header
    after just one row instead of the whole group (caught in v0.6.1's review,
    fixed same-day in v0.6.2 before wider adoption). Group spacing lives on
    the chunk wrapper's `pt-1`/`first:pt-0`, not on the header itself, since a
    margin on a sticky element travels with it once stuck and would leave a
    gap at the scrollport's top. The group-chunking machinery (`groupMembers`,
    `groupCheckState`, `buildRenderChunks`, and the `OptionRow`/`GroupChunk`/
    `SingleChunk`/`RenderChunk` shapes) lives in `../../lib/optionGrouping.ts`
    (v0.8.0), generic over any option carrying `{value, group?, disabled?}` —
    factored out once `tag-combobox/` needed the identical logic, so a future
    fix to either lands in one place instead of two.
  - `tag-combobox/` — `TagCombobox` (v0.8.0), a tags-and-search multi-select:
    selected options render as removable chips inline inside one bordered
    field, with the search input immediately after the last chip — typing
    opens a popover listing matches below the field, picking one adds a chip
    right where the caret was and clears the search term so the user can keep
    typing. Complements `Combobox`'s own `multiple` mode (a trigger button + a
    summary count) for the case where every individual selection needs to
    stay visible and removable at a glance — CCMT2's bonus-rule filter
    template supplier picker is the driving use case. Built on the same
    `Popover`/keyboard-nav shape as `Combobox` (same `onSearchChange`
    server-driven-search contract, same shared grouping module above,
    including the same `group`/`groupLabels` support) rather than forking it.
    Backspace on an empty search field removes the most recently added chip,
    matching standard tag-input convention.
    Uses `PopoverAnchor`, not `PopoverTrigger` — `PopoverTrigger`'s own
    composed `onClick` (`onOpenToggle`) raced this component's focus-driven
    open logic on a real click landing directly on the search input (the
    focus event opens it, then the bubbled click's `onOpenToggle` immediately
    closed it again), invisible to jsdom-based unit tests since they only
    ever click the field's outer div, not the input directly — only caught by
    driving it in a real browser. `PopoverAnchor` has no such click side
    effect, but doesn't register Radix's `triggerRef`, so its non-modal
    content's own outside-focus detection didn't recognize `toggleOption`'s
    post-pick `inputRef.focus()` (the input lives outside the popover's
    portaled content, in the anchor) as a legitimate return to the trigger —
    `PopoverContent`'s `onInteractOutside` carries an explicit guard that
    treats a focus/pointer event inside the field's own ref as "not outside"
    instead, replacing the `triggerRef`-based recognition `PopoverTrigger`
    would otherwise have provided.
    A group's checkbox/toggle (`toggleGroup`, and the header's checked/
    indeterminate state) deliberately reads the full `options` list, not the
    search-filtered `visibleOptions` — a group's "select all" must reflect
    and act on every member even when the current search term hides some of
    them, matching `Combobox`'s own identical choice for the same reason.
  - `sidebar/` — `Sidebar`, `SidebarNav`, `NavGroup`, `NavItem` (v0.7.0), the
    app shell's left navigation panel. Extracted from a side-by-side
    comparison of the contract-management app's own `Sidebar.tsx` (plain
    Tailwind + TanStack Router, fixed-width, no rail-collapse) and
    OneSales's hand-rolled equivalent (`Sidebar.tsx`/`NavGroup.tsx`/
    `NavItemLink.tsx`, base-ui + heroicons) — the latter's active-state
    formula (`bg-<accent>/8` tint, `font-semibold`, icon `strokeWidth`
    1.75→2) had already been informally copied into the former by hand, but
    everything else (collapsible `NavGroup` sections, icon-only rail
    collapse with hover tooltips, drag-to-resize, a distinct nav accent
    color, scroll-fade) existed only in OneSales and had never been shared.
    `Sidebar` owns the shell (header/footer slots, resize handle,
    rail-collapse toggle button) and delegates content entirely to children
    — `NavGroup` (independently collapsible sections) and `NavItem`
    (polymorphic via `as`, so it renders whichever router `Link` the app
    uses; no router opinion of its own, so `active` is always a caller-
    computed prop, not auto-derived). `NavItem`/`NavGroup` read rail-collapse
    state from a small internal context (`useSidebarCollapsed`) rather than
    a prop threaded through every call site — defaults to `false` with no
    ancestor `Sidebar`, which is what lets the same `NavGroup`/`NavItem` tree
    be reused verbatim inside a `Sheet` for a mobile drawer (`SidebarNav` is
    exported separately for exactly that: the scroll-fade wrapper without
    the rest of the desktop shell). Introduces two new theme tokens,
    `--nav-primary` and `--sidebar` (see getting-started.md's "Sidebar
    tokens" section) — kept separate from `--primary`/`--background`
    specifically because OneSales is multi-brand (`[data-brand="..."]`
    swaps `--nav-primary` per tenant) and needs to layer that on top of a
    shared component; a single-brand app just points both at the existing
    tokens. A group's header collapses to a thin divider (not gone
    entirely) when the sidebar is rail-collapsed, since its items — icons
    only at that point — stay visible regardless of the group's own
    collapsed state; the two collapse mechanisms (rail vs. per-group) are
    intentionally independent state, matching OneSales's behavior. Scroll-
    fade is a plain scroll-listener + `ResizeObserver` toggling a bottom
    gradient overlay, not the CSS-only `background-attachment: local` trick,
    to avoid fighting Radix `ScrollArea`'s nested viewport — `SidebarNav`
    uses a plain `overflow-y-auto` div instead, matching what both source
    apps already did.
  - `ai/` — `AiButton`, `AiExplainButton`, `VoiceInputButton`,
    `VoiceTranscript` (v0.16.0) and the `useSpeechRecognition` hook behind
    the last two. The "do something with AI" affordances several apps were
    about to hand-roll separately: a sparkle-accented button with a built-in
    in-flight state (`AiButton`, a `forwardRef` wrapper over `Button`'s
    `ai`/`ai-subtle`/`ai-ghost` variants), a lazily
    loading explain-this popover (`AiExplainButton` — `onExplain` fires on
    first open, not mount, and a rejection renders inline with a retry),
    and dictation. Dictation defaults to the browser's own
    `SpeechRecognition` (`window.SpeechRecognition ?? window.webkitSpeechRecognition`),
    not a dependency or a server round-trip — so it's Chromium/Safari-only by
    default, and `VoiceInputButton` deliberately renders *disabled* with a
    crossed-out mic where the API is missing (Firefox, most mobile) rather
    than hiding itself, to keep layouts stable across browsers; `supported`
    is exposed on the hook for callers that want to branch themselves.
    `useSpeechRecognition`'s `engine` option (also on `VoiceInputButton` and
    `VoiceTranscript`, which just forward it down) swaps that default for
    any factory satisfying `SpeechRecognitionEngine` — e.g. one piping audio
    to a server-side transcription API — and passing it makes `supported`
    unconditionally `true`, since browser-API presence is no longer what
    "supported" means. `start()` calls the factory fresh each session rather
    than reusing an instance, matching how `new Ctor()` already worked for
    the browser engine. The Web Speech API isn't in TypeScript's DOM lib, so
    `useSpeechRecognition.ts` declares the minimal shape it touches rather
    than pulling in `@types/dom-speech-recognition` — `SpeechRecognitionEngine`
    is that same shape, exported so a custom engine can implement it.
    `VoiceTranscript` composes mic +
    editable transcript + a caller-supplied `onTransform(text)` model call,
    keeping the pre-transform text for a one-click undo; transform and
    mic errors render as an `AlertBox` (mic codes via `describeSpeechError`,
    which maps `not-allowed` etc. to a sentence and drops `aborted`).
    The violet accent lives in `buttonVariants` itself, not in the pattern,
    and is a fixed Tailwind palette for the same reason `Badge`'s `warning`
    and AlertBox/StatusBadge's warning/info/success tones are: the shared
    theme has no such token, and unlike `swiss-primary` these must work in
    a consuming app with zero setup. `VoiceInputButton`'s listening state
    reuses AlertBox's `destructive` error tint and pulses only the mic
    icon (stock `animate-pulse` + `motion-reduce:animate-none`, no
    `tailwindcss-animate`).
  - `stepper/` — `Stepper` (v0.13.0), a numbered-chip wizard progress
    indicator: a horizontally-scrolling row of step chips (done/active/
    upcoming, connected by a line that fills in as steps complete), plus an
    optional trailing "start over" button (`onNew`/`newLabel`/`newTestId`)
    pinned as a sibling of the scrolling region rather than inside it, so it
    doesn't scroll off-screen at narrower widths. Ported from OneSales's
    OfferParser wizard, which had this hand-rolled locally — its newer
    ProspectWizard/CustomerWizard flow already reuses that same local
    component today, so this replaces one duplication with a second consumer
    already lined up rather than a hypothetical one. `navLabel`/`newLabel`
    are plain string props with English defaults (`"Steps"`/`"New"`) instead
    of the original's `useTranslation()` calls, matching `SearchBar`'s
    `clearLabel` convention, since this package has no i18n dependency of
    its own. Deliberately does **not** port the original's `tinderSubStep`
    prop, which injected a one-off "matcher" chip with a sparkle icon
    between two specific steps for OfferParser's own tinder-swipe matching
    sub-screen — too bespoke to generalize, and both current consumers work
    fine without it. This was a conscious scope decision made when
    extracting the component, not an oversight; don't reintroduce full
    `tinderSubStep` support here by copying it back from the old OneSales
    file.
    v0.19.0: the steps track no longer has a hardcoded `min-w-[700px]` — that
    forced a horizontal scroll (and clipped the last chip) in any container
    narrower than 700px, e.g. OneSales's `max-w-2xl` ProspectWizard column.
    The track is now `min-w-fit` (fills the width, scrolls only once the
    chips themselves don't fit); the new `minWidth` prop (number = px, or any
    CSS length) restores a wider floor when more spacing is wanted. Also
    additive: `className` on the root, and `StepperStep.phase` is optional
    (omit it for no caption).
  - `empty-state/` — `EmptyState` + `FilteredEmptyState` (v0.20.0). Merges
    OneSales's `ui/EmptyState`/`FilteredEmptyState` (43 importers) and
    OneDocs's `ui/EmptyState`: optional icon in a muted round tile, title,
    `description`, `action`, `size` `sm`/`md`, `fill` for flex parents.
    `FilteredEmptyState` is EmptyState + a Reset button (`onReset`) with
    `labels` for translation, same convention as `ErrorState`. Use
    `ErrorState` when loading failed, not this. The icon tile (hairline ring +
    faint foreground tint, since `bg-muted` vanishes on the light surface)
    fades and rises 4px in once on mount via Tailwind's `starting:` variant
    (200ms ease-out, fade only under reduced motion; `animated={false}` = static).
  - `toast/` — `toast()` + `<Toaster>` (v0.20.0), ported from OneDocs's
    zustand toastStore/Toaster but with a dependency-free module store read
    via `useSyncExternalStore`, so `toast(...)` works from anywhere (query
    error handlers, plain functions). `toast.success/.warning/.error/.info`,
    one optional `action` (e.g. Undo), `description`, `id` (v0.23.0: dedupe
    key — a toast with the id of a visible one replaces it in place and
    restarts its countdown; `toast.dismiss` takes it too; added for CCMT2,
    whose retried save fired the same error again and again), `duration`
    (`Infinity` = sticky; errors default to 8s, others 4s), max 3 at once
    (oldest dropped). Pauses on hover/focus. The progress bar's Web
    Animations API animation *is* the timer in browsers (so pausing the bar
    and the countdown can't drift); jsdom has no `element.animate`, so a
    pausable `setTimeout` stands in there — tests exercise that path. Enter/
    exit are plain `transition` toggles, no `tailwindcss-animate`: a toast
    slides 8px in from the toaster's edge at 97% scale (200ms ease-out) and
    fades/shrinks out (150ms ease-in, = `TOAST_EXIT_MS`); each sits in a
    `grid-rows-[0fr→1fr]` row whose padding is the gap, so the stack reflows
    smoothly when one arrives or leaves. Reduced motion keeps only the fade;
    `<Toaster animated={false}>` is instant. Surface is `bg-popover` — the
    theme has no `--card` token, so the earlier `bg-card` rendered the toast
    transparent over the page.
  - `date-input/` — `DateInput` (v0.20.0), ported from OneDocs's
    `DateField` + `lib/dateField`: a text field that shows and parses the
    given `locale` (default `de-CH`, dd.mm.yyyy) while the value stays an
    ISO day (`""` = none). Commits on blur/Enter; non-dates set
    `aria-invalid` and keep the old value. Accepts `3.2.26`, any of `. / -`,
    and ISO. `toLocalIsoDay` is exported because OneSales hit the
    `toISOString().slice(0, 10)` UTC-day bug after 22:00 Swiss time. No
    calendar popover of its own by default, but a calendar button that opens the
    browser's date picker (`showPicker()`), native `<input type="date">` on touch
    devices, `min`/`max`, `isDateDisabled` and arrow-key stepping; `picker="calendar"`
    (v0.22.0) opens our `Calendar` instead, lazily loaded (`React.lazy` + a
    tsup `splitting: true` chunk).
  - Display set (unreleased): `metadata-list/` `MetadataList` (`<dl>` label/
    value pairs, vertical or label-column layout, responsive `columns`,
    optional copy buttons, "—" for empty); `progress/` `ProgressBar` +
    `CircularProgress` (`role=progressbar`, indeterminate via the Web
    Animations API — no keyframes CSS shipped); `timestamp/` `Timestamp`
    (`<time>`, `Intl.RelativeTimeFormat` de-CH "vor 5 Min.", self-scheduling
    refresh, full date in a Tooltip; logic after Astryx's Timestamp);
    `kbd/` `Kbd`/`KeyCombo`/`ShortcutSheet` lifted from OneDocs (each key its
    own cap, `Mod` → ⌘/Ctrl via the new `isMacPlatform`); `avatar/`
    `Avatar`/`AvatarGroup` from OneSales's avatar/UserAvatar/CustomerAvatar
    (initials while loading/on error, name-hashed palette color, status dot,
    "+N" overflow with a tooltip); `collapsible-section/` on the new
    `Collapsible` primitive (`forceMount` + grid-rows transition, `inert`
    set imperatively because React 18/19 type `inert` differently);
    `HoverCard` primitive (OneSales `HoverPopover`, Radix); `status-dot/`
    `StatusDot` reusing StatusBadge's now-exported `resolveStatusTone`.
    Two traps found doing it: in the demo theme `--primary` stays navy in dark
    mode, so the default progress fill is `bg-primary dark:bg-ring`; and
    `--border` is near-invisible on the light surface, so frames/dividers that
    must be seen use `border-foreground/10`.
    Motion (CSS transitions, `starting:` and Radix `data-*` attributes or the Web
    Animations API only — no keyframes CSS shipped, 100–200ms, ease-out in /
    ease-in out, transform/opacity, `motion-reduce:` drops all movement):
    ProgressBar fill animates width/colour (300ms), indeterminate slides via
    WAAPI, CircularProgress animates its stroke offset; `StatusDot` `pulse` is a
    WAAPI ring ripple (scale 1→2.6 while fading, 2s loop with a rest — replaces
    `animate-ping`); `CollapsibleSection` chevron rotates and content fades
    with the grid-rows height (in 200ms ease-out, out 150ms ease-in);
    `HoverCard` fades + scales from 96% and nudges 4px from its side via
    `starting:`, and gets a real 120ms exit — Radix's Presence only waits for
    CSS keyframe animations, so the `HoverCard` root keeps Radix `open` for
    120ms after closing and marks the content `data-exiting` (`animated={false}`
    skips both); `Avatar` cross-fades the photo over its initials (initials stay
    mounted, faded); `AvatarGroup` stacks earlier avatars on top (status dots
    stay visible) and fans out 3px per avatar on hover/focus-within
    (`animated`); `Kbd` caps press down 1px inside an `:active` button/link or
    with the new `pressed` prop (also on `KeyCombo`); `MetadataList`'s copy
    button morphs clipboard → check (stacked icons, scale+fade 150ms);
    `Timestamp` cross-fades its text (WAAPI, 40%→100% opacity) when a live
    relative value ticks (`animated`).
  - Layout set (v0.21.0): `page-header/` — `PageHeader`, OneSales's
    `ui/PageHeader` API (45 importers: `title`/`badge`/`description`/
    `actions`/`onBack`, same `page-header-*` test ids) rendered inline instead
    of via its shell store, plus `backHref`/`breadcrumbs`/`tabs`/`divider`.
    `breadcrumbs/` — `Breadcrumbs`, `nav`>`ol`, middle crumbs fold into a
    DropdownMenu past `maxItems`, `renderLink` for routers. `table-shell/` —
    `TableShell`/`TableToolbar`/`TableResultCount` lifted from OneSales (its
    `ToolbarSearch` is `TableSearch` here, to avoid clashing with `Toolbar`;
    OneSales's `[data-table-shell]` grid restyle lived in its index.css and is
    not shipped — the attribute is kept so the app CSS still applies) and
    `TablePage` = PageHeader + filling TableShell; no datagrid dependency.
    `pagination/` — `Pagination` + `getPageRange` (Astryx's constant-slot
    ellipsis rules), CSS-only collapse to prev / "3 / 13" / next below `sm`.
    `command-palette/` — `CommandPalette` on `Dialog` with its own list (no
    cmdk), input-driven `aria-activedescendant` like `Combobox`;
    `scoreCommand` tiers; `useCommandPaletteHotkey`, `useRecentCommands`
    (localStorage, try/catch), `CommandPaletteTrigger`, and OneDocs's
    registry idea as `CommandRegistryProvider`/`useRegisterCommands`.
    Highlight is `bg-foreground/6` rather than `bg-accent` (accent is a
    saturated blue with white text in the reference theme — too loud for a
    list you arrow through). `split-pane/` — `SplitPane`/`SplitPanePanel`
    from OneDocs's `Splitter`: percentage sizes, px-or-% limits, neighbour-only
    resize, role=separator + aria values, arrows/Home/End/Enter, pointer
    capture with `pointer-events-none` panes while dragging. `toolbar/` —
    `Toolbar`/`ToolbarButton`/`ToolbarSeparator`: roving tabindex managed on
    the DOM after each render (items are `[data-toolbar-item]`), optional
    measured `overflow` into a "…" DropdownMenu (widths cached while all
    items are visible, refit on ResizeObserver). Hover/pressed states use
    `foreground` alpha tints, since `--muted` is almost the page colour in the
    light reference theme. Visual pass (v0.21.x): frames/dividers that must
    show in light mode use `border-foreground/10` (`dark:border-border`);
    `TableShell` insets the first/last cell of a plain `<table>` to the
    toolbar's 12/16px edge; Pagination/Breadcrumbs/PageHeader hover tints are
    `foreground/6`; palette group headings are sentence case like Sidebar's.
    Motion (CSS transitions, Tailwind `starting:` and WAAPI only — no
    keyframes, no tailwindcss-animate; 150ms ease-out, `motion-reduce:` drops
    movement): `CommandPalette` fades/scales in from slightly above (Radix
    unmounts on close, so exit is instant), its selected-row highlight is one
    shared element that glides between rows, and the list eases to its new
    height while filtering (WAAPI); `Pagination`'s current-page marker slides;
    `PageHeader` slides one pill between a `TabsList`'s tabs (it hides the
    active trigger's own surface only while the pill is placed,
    `[data-indicator]`); `SplitPane` panes ease on keyboard steps/reset but
    never while pointer-dragging, and the grip grows on hover/drag; Breadcrumbs'
    "…" and Toolbar's overflow menus fade/scale from their Radix
    transform-origin; `TableToolbar` filter chips fade/scale in; Toolbar
    pressed/hover states transition. `CommandPalette`, `Pagination`,
    `PageHeader` and `SplitPane` take `animated` (default `true`). The
    gliding indicators share `lib/useSlidingIndicator` (internal): measured
    with `offsetLeft/Top` (not client rects, so a dialog scaling in can't skew
    them), first placement and resizes instant, later moves transition. `tests/setup.ts` gained an in-memory `localStorage`:
    Node ≥ 25's own global `localStorage` (undefined without
    `--localstorage-file`) shadows jsdom's.
  - Input set (v0.21.0), behaviour learned from Astryx (MIT) and the apps'
    local versions, styled with theme tokens only (`--primary` stays navy in
    dark mode, so selected fills use `dark:bg-accent`, never `text-primary`):
    - `number-input/` — `NumberInput` + `lib/numberField`
      (`parseLocaleNumber`/`formatLocaleNumber`). de-CH display `1’234.50`
      (Intl's group mark; ICU versions differ between `'` and `’`, both
      parse). Accepts decimal comma, apostrophes/spaces as grouping; a lone
      locale-group char counts as grouping only before exactly three digits.
      Commit on blur/Enter like `DateInput`, clamp to min/max, ArrowUp/Down
      float-safe stepping, optional `stepper` buttons, `role="spinbutton"`.
    - `calendar/` — `Calendar` (`mode` single|range, ISO days in/out) +
      `lib/calendar` (week start via `Intl.Locale#getWeekInfo` with a region
      fallback, six-week grids). Roving tab stop; blocked days are
      `aria-disabled` (not `disabled`) so keyboard focus can pass them.
    - `date-range-picker/` — `DateRangePicker` (two `bare` DateInputs in one
      `InputGroup` + range Calendar popover; native date inputs on touch).
      There is no single-date `DatePicker`: that is `DateInput picker="calendar"`.
    - `input-group/` — `InputGroup`/`InputGroupAddon`/`InputGroupInput`/
      `InputGroupButton`; ring via `focus-within`, invalid via `:has()`.
    - `segmented-control/` — `SegmentedControl`, from OneDocs
      `common/Segmented`; thumb measured from the checked button
      (layout effect + ResizeObserver).
    - `radio-list/` — `RadioList` over the new `RadioGroup`/`RadioGroupItem`
      primitives (`@radix-ui/react-radio-group`).
    - `range-slider/` — `RangeSlider` over the new `Slider` primitive
      (`@radix-ui/react-slider`), the typed-bounds idea from OneSales
      `RangeSliderFilter` (without its histogram/log scale).
    - `file-input/` — `FileInput`, the drop behaviour of OneSales'
      offer-parser `StepUpload` without pragmatic-drag-and-drop: native drag
      events with an enter/leave depth counter, `accept` checked on drop too.
    - Visual/motion pass (v0.21.x): one focus language for small round
      controls (`ring-2 ring-ring ring-offset-1`: radio, slider thumb, calendar
      day); `InputGroupInput`/date fields get `pb-[5px]` because Chrome renders
      input text ~0.75px below flex-centred addon/button text; `DateRangePicker`
      fields use `field-sizing: content` (fixed-width fallback) so the dash sits
      evenly; Calendar range-preview ends no longer lose their fill to `hover:`.
      Micro-animations use only CSS transitions, Tailwind `starting:` and the
      Web Animations API (`lib/motion.ts`, guarded for jsdom) — 120–200 ms,
      ease-out in / ease-in out, nothing moves under `prefers-reduced-motion`.
      Note Tailwind v4's `scale-*`/`translate-*` set the `scale`/`translate`
      properties, so transition lists must name those, not `transform`.
      Behavioural motion is opt-out via `animated` (Calendar, DateInput,
      DateRangePicker, SegmentedControl, Slider, RangeSlider, FileInput).
      Radix unmounts the popover instantly on close (it only waits for CSS
      keyframe animations, which this package doesn't ship), so only the
      enter is animated. FileInput's remove waits for its 140 ms collapse
      before `onFilesChange` (instant without WAAPI / with reduced motion).
  - Search set (v0.25.0), ported from OneSales's product search with the
    backend/domain parts left behind: `score-badge/` `ScoreBadge` (percent from
    `value`/`max`, tone via `thresholds`, reuses `StatusBadge`'s exported
    `STATUS_TONE_CLASSES`, renders a `<span>` so it is valid inside a button) +
    `RankBadge` (1-based); `facet-filter/` `FacetFilter`/`FacetGroup` (facets
    are data `{key,label,options[{value,label,count}]}`, controlled
    `{[key]: string[]}`, show-more keeps selected options visible, `type:
    "boolean"` = one switch, `"single"` = radios, `"range"` = histogram + `RangeSlider`
    with typed bounds (`range: {min,max,unit,histogram}`), `"dateRange"` =
    `DateRangePicker`; `display: "dropdown"` renders a list/single facet as a `Combobox` (pass `popoverContainer` inside a `FilterSheet`); `hasMore`/`loadingMore`/`onLoadMore` add a "Load more" button once the local "Show more" has revealed everything, and `onSearchChange` switches the facet's search to server-driven (options shown as given); a range is ONE `"low..high"` entry (`parseFacetRange`/
    `formatFacetRange`, empty end = open) so it counts once and is one chip in
    `ActiveFacets`. The datagrid's `NumberHistogramFilter` is the same idea
    but `ui` can't import `datagrid` (no dependency between them), so the
    histogram here is a small separate implementation; no backend key lists or
    locale baked in);
    `filter-sheet/` `FilterSheet` + `FilterSheetTrigger` over `ResponsivePanel`
    (chrome only: no draft state, Apply exists only with `onApply`, footer is
    omitted when there are no handlers); `result-card/` `ResultList` +
    `ResultCard` (one native button, or link with `href`; disabled or
    handler-less cards are plain elements; `aria-current`, not `aria-pressed`)
    + `Thumbnail` (falls back to an icon on error, no stale failure on `src`
    change); `SearchBar` `actions` slot (border and focus ring live on a
    wrapper, so `TableSearch` sizes the wrapper, not the input).
- Liquid glass theme (unreleased): `packages/ui/themes/liquid-glass.css`,
  shipped as plain CSS (`files` += `themes`, `exports["./liquid-glass.css"]`,
  `sideEffects: ["**/*.css"]`); no React export, so `api-report.md` is untouched.
  Activation is the `liquid-glass` class on `<html>` — portaled surfaces
  (dialog, menus, select, tooltip, toast) live under `<body>`, so a wrapper
  class can't reach them; per-element escape hatches are `data-glass="off"`
  and `data-glass="clear"`. **Rules are unlayered and prefixed with
  `:where(.liquid-glass)`**: Tailwind v4 emits component utilities
  (`bg-background`, `border`, `shadow-*`) in `@layer utilities`, and unlayered
  CSS beats any layer regardless of specificity, so a Tailwind utility on a
  glass surface **loses** to the theme. Only an unlayered rule placed after
  the theme, a Tailwind `!` utility, or `data-glass="off"` overrides it (the
  `:where()` prefix just keeps the theme at (0,1,0) so an unlayered consumer
  rule of equal weight wins on source order). Invalid controls
  (`aria-invalid="true"`, and an `InputGroup` containing one) are excluded
  from the border-colour rule on purpose, so `border-destructive` still
  shows. Dark mode is a second token block on
  `:where(.liquid-glass:is(.dark, .dark *), .liquid-glass .dark)` (the
  `<html class="liquid-glass dark">` case and a nested `.dark` wrapper). The
  theme defines only its own `--glass-*` tokens (alpha/thick/clear/control/
  button, blur, saturate, border, rim, shadow, sheen/sheen-thick, scrim) and
  derives fills with
  `color-mix` from `--background`/`--popover`/`--sidebar`; it deliberately
  does **not** redefine those shadcn tokens as translucent, because alpha
  would stack on every nested `bg-background`. **The `data-slot` attributes
  are the contract**: each primitive sets one before `{...props}` (so a
  caller's own `data-slot` wins), `Button` also sets
  `data-variant={variant ?? "default"}`; below the 1024px desktop breakpoint
  `DialogContent` renders as a bottom `Sheet`, so it carries `sheet-content`/
  `sheet-overlay` there and `dialog-content`/`dialog-overlay` only when centred; `tests/primitives/data-slots.test.tsx`
  and `tests/themes/liquid-glass.test.ts` pin them against the CSS — add the
  attribute here and the selector there together. `InputGroup` sets
  `data-slot="input-group"` on its wrapper (the glass box: control tint, rim,
  border) and `InputGroupInput` (and the bare `DateInput`s inside
  `DateRangePicker`) set `data-slot="input-group-control"`, **not** `input`,
  so the borderless inner field is not boxed a second time. Only container
  surfaces
  (card, dialog/sheet content, popover, menus incl. context menu, select content, tooltip,
  hover-card, toast, sidebar, and the pattern boxes `approval-card`,
  `tool-call-card`, `prompt-input`, `install-prompt`, `bottom-navigation`) get
  `backdrop-filter`; `prompt-input` and `install-prompt` use the thick tier (a
  placeholder sits on them), the rest of the pattern boxes the regular one,
  `PromptInput`'s own field is `data-slot="prompt-input-field"` so it is not boxed
  twice, and a failed `tool-call-card` keeps its red border via `revert-layer`.
  Patterns whose fill/border *is* state (`GuidedChoice` checked, `KpiCard`
  variants, `MailMessage`, `SearchPanel`'s attached list) and dense rows
  (`ResultCard`, `StatStrip`) stay opaque; controls (Input,
  Textarea, Select trigger, InputGroup, `outline`/`secondary`/`swiss-secondary`
  buttons) get a tint + rim and no blur. Fields use `--glass-alpha-control`
  (75% both modes: typed text `--foreground` holds 4.5:1 over any backdrop;
  the placeholder `--muted-foreground` would need ~86% light / ~92% dark
  straight over a hostile backdrop, so it is only guaranteed inside a thick
  surface, which tests pin); the three glass buttons use `--glass-alpha-button`
  (80% both modes, hover +15%), and `secondary` moves its label to
  `--foreground`, and the `:hover` rule pins every glass button label to
  `--foreground` (outline's layered `hover:text-accent-foreground` would
  otherwise be white on the near-opaque hover fill), so the label holds 4.5:1
  over any backdrop. Buttons with `aria-pressed="true"` are excluded from the
  glass fill, border and hover rules so a toggle styled by its own state
  classes (`VoiceInputButton` while listening) keeps them; consumer
  outline/secondary buttons with their own state `bg-*`/`border-*` classes
  should use `aria-pressed` or `data-glass="off"`. `SearchBar`, `TagCombobox`,
  `SearchPanel` and the `CommandPalette` input use a raw `<input>` or their own
  surface (no `data-slot="input"`), so the theme does not touch them. The `box-shadow`
  on every surface must be composed as `var(--glass-rim),
  var(--tw-inset-shadow, 0 0 #0000), var(--tw-inset-ring-shadow, 0 0 #0000),
  var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000),
  var(--glass-shadow)`: Tailwind v4 focus rings are box-shadows, and a plain
  `box-shadow:` override would delete them on Input/Button/SelectTrigger. The
  composition deliberately drops Tailwind's `--tw-shadow`, so a `shadow-*`
  utility is replaced by `--glass-shadow`: the drag-lift `shadow-2xl` on a
  resizing Sheet/ResponsivePanel does not show on glass (use
  `data-glass="off"` to keep it). No `transition` is set on surfaces (Sheet's
  `transition-shadow` must survive), and unlayered glass
  buttons replace `hover:bg-accent`, so the theme ships its own `:hover`
  (no `:disabled` rule: the primitive's `disabled:opacity-50` already dims
  them). `Table`, `TableShell`, `@bmsuisse/datagrid`, `Tabs`,
  `SegmentedControl`, menu items and Combobox's sticky group header stay
  opaque on purpose (dense/scrolling data). Fallbacks: `@supports not
  (backdrop-filter …)` makes alphas 96%; `prefers-reduced-transparency` and
  `prefers-contrast: more` make them 100% with no blur (stronger border
  under `more`); their token declarations are `!important`, so a consumer's
  `html { --glass-alpha-thick: 80% }` (an override on `<html>` / the
  `.liquid-glass` element) cannot defeat them — a token re-declared on a
  descendant still wins on that subtree; `forced-colors:
  active` reverts background/box-shadow/backdrop (including the button
  `:hover` tint). The thick alphas (86% light, 94% dark) are chosen so
  `--muted-foreground` keeps 4.5:1 even over pure black/white, with the sheen
  composited in: that is why the dark thick tier has `--glass-sheen-thick:
  none` (an 8% white highlight dropped it to ~3.6:1). The regular tier (70%
  light, 72% dark) only guarantees `--foreground`, buttons guarantee their
  `--foreground` label, the `clear` tier guarantees nothing.
  v1 has **no refraction (SVG displacement) filter**; the seam for one is
  that every surface uses `backdrop-filter: var(--glass-backdrop)` (+
  `-webkit-`), so a later version only has to redefine that one token.
  `backdrop-filter` makes Card/Sidebar a containing block for `position:
  fixed` children and creates a stacking context, and a popover portaled
  into a dialog blurs only the dialog's content. **Vite alias gotcha**: this
  repo's Storybook/demo alias `@bmsuisse/ui` to `src/index.ts`, and Vite
  aliases are prefix matches, so `@bmsuisse/ui/liquid-glass.css` resolves to
  `src/index.ts/liquid-glass.css` — `.storybook/storybook.css` imports
  `../themes/liquid-glass.css` by relative path. Storybook has a `glass`
  toolbar global (toggles `.liquid-glass` on `<html>`, wrapper goes
  transparent) and `stories/LiquidGlass.stories.tsx` (`Themes/Liquid Glass`:
  Surfaces, DialogOpen, Menus, SheetOpen); `liquid-glass-*` screenshots come
  from `scripts/storybook-screenshots.ts` (`glass: true` adds `;glass:on` to
  the globals query). Docs: `docs-site/docs/ui/getting-started.md`.
- **Motion guidelines (`packages/ui/src/lib/motion.ts`)**: shared
  micro-animations follow Apple HIG, IBM Carbon Productive Motion, and
  Emil Kowalski's *animations.dev* rules — zero dependencies, no shipped
  `@keyframes` CSS, pure CSS transitions + Tailwind v4 `starting:` + `data-*`
  attributes + jsdom-safe WAAPI. Keep durations **100–200 ms** (`duration-100`
  tactile press/tooltips, `duration-150` popups/dialogs/chips/switches/tabs,
  `duration-200` drawers/disclosures), animate compositor properties only
  (`opacity`, `scale`, `translate`, `rotate`, colors — naming `scale`/`translate`
  explicitly in Tailwind v4 `transition-[...]` lists), scale popups from
  95–97% out of their trigger's transform-origin (`popupEnterMotion`), and
  always remove spatial movement under `prefers-reduced-motion` (`motion-reduce:`).
  Reuse `MOTION_OVERLAY_ENTER`, `MOTION_DIALOG_ENTER`, `popupEnterMotion`,
  `MOTION_CHIP_ENTER`, `MOTION_REVEAL_ENTER`, `MOTION_CHECK_ENTER`,
  `MOTION_PRESS`, and `useSlidingIndicator` instead of hand-rolling new curves.
- `packages/ui/.storybook` + `packages/ui/stories/` — Storybook 10
  (`react-vite`, a11y + docs addons, light/dark toolbar toggle that sets `.dark`
  on `<html>`). `bun run storybook` / `bun run build-storybook` in
  `packages/ui`; `pages.yml` publishes it to `/bmsui/storybook/`. Stories import
  `@bmsuisse/ui` (aliased to `src` in Vite and via `paths` in tsconfig); add a
  story when you add an export. `bun run scripts/storybook-screenshots.ts`
  regenerates `packages/ui/stories/screenshots` after a build. Keep `vite` at
  `^5` here: vitest's own Vite is 5 and a second major breaks the typecheck.
- `packages/ui/demo/` — same pattern as `packages/datagrid/demo`: a Vite
  app aliasing `@bmsuisse/ui` straight to `src/index.ts`, using the same
  reference-app-derived Tailwind v4 tokens, for visual QA.
- `animated-brand/` exports `AnimatedBrand`: generic One* product suffix, full /
  mark / One modes, seven finite native Web Animations, and reduced-motion
  fallback. Custom suffixes preserve grapheme clusters (whole-suffix fallback
  without `Intl.Segmenter`); bounce coordinates normalize ancestor CSS scale.
  See `docs-site/docs/ui/animated-brand.md` for the props and
  `packages/ui/demo/` at `/brand-motion` for the interactive comparison.
- Same conventions as `@bmsuisse/datagrid`: `packages/ui/src/index.ts` is the
  entire public surface, `tsup` build, `vitest` + Testing Library tests
  under `packages/ui/tests/` mirroring `src/`.

Before opening or publishing a PR, run an automated code review on your diff and fix what it finds.

## ui-native sync (`packages/ui-native` mirrors `packages/ui`)

Duplicated on purpose; no shared package.
- **Verbatim copies** (`tests/sync.test.ts` fails on drift): `src/lib/{dateField,errorState,intlCache,numberField,swissPhone,timeField}.ts`, `src/patterns/timestamp/formatRelativeTime.ts`, `src/i18n/*`. Edit the web file, then `cp` it over.
- **Hand ports**: components, hooks, `patterns/toast/toastStore.ts` (logic equal to web; fix a bug in both) and theme tokens (`src/theme/theme.ts`, hex of the CSS tokens in `packages/ui`). Same name and props as web minus `className`/DOM props.
- Change a web component, hook, token or text? Apply it to its native twin in the same PR, or say in the PR why not (web-only feature).
- New web message key: it lands in the copied JSON via the copy; a native component may use it only through `t(key)`. Never add keys to the native copy alone.
- Native tests and the 100% coverage gate come with the port (`jest.config.cjs` lists the three copied libs whose unreachable default branches stay below 100%). `bun run perf` budgets only change with a reason in the PR.
- jest needs real Node 22+ locally (it fails under bun's runtime).
