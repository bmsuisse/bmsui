# AGENTS.md

Guidance for coding agents (Claude Code and others) working in this repo.
Written for this repo itself, and for agents in consuming apps that adopt
`@bmsuisse/datagrid` / `bmsdna-datagrid` instead of their own duplicated
TanStack-Table/filter-to-SQL code.

This file describes what's actually built and tested as of this writing —
if you extend these packages, keep it in sync rather than letting it drift
into aspiration.

## What lives where

```
packages/datagrid/     @bmsuisse/datagrid   — React datagrid (TanStack Table v9)
packages/ui/           @bmsuisse/ui         — shared shadcn/ui-based primitives + composed patterns
php/bmsui-blade/       bmsuisse/bmsui-blade — the BMS design as Blade components for PHP/Laravel (OneDesk)
plugins/bmsui/         Claude Code plugin   — skill telling agents in consuming apps to use the catalog
python/datagrid/       bmsdna-datagrid   — filter contract -> SQL / Meilisearch
e2e/server/            FastAPI harness backing packages/datagrid/e2e's Playwright specs
```

## `@bmsuisse/ui` — shared primitives and composed patterns

**Start at `packages/ui/CATALOG.md`** — one line per export saying when to
use it, shipped in the npm package so agents in consuming apps can read it
from `node_modules/@bmsuisse/ui/CATALOG.md`. `tests/catalog.test.ts` fails
when an export is missing from it, so add a line whenever you export
something new. `plugins/bmsui/` is a Claude Code plugin whose skill points
agents in consuming apps at that catalog (idea taken from Astryx's
`plugins/astryx`).

Grew out of a survey of several internal apps' React code looking for
UI patterns duplicated across those codebases (beyond the datagrid/filter
logic above, which already had its own extraction). Structure:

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
- **One dialog surface (v0.35.0):** `DialogContent` (and so `Modal`, `FormModal`, `ConfirmDialog`) is a
  bottom `SheetContent` below `lg` and a centred dialog from `lg` up; `alwaysCentered` opts out. Consumers must not
  keep their own modal/sheet/tabs copies. Sheet motion is the Web Animations API (`lib/sheetMotion.ts`), never
  CSS keyframes (none are shipped) and never an inline transform that waits for `requestAnimationFrame`: the
  resting state must always be "visible", and the exit has a watchdog, because a sheet stuck off-screen or an
  invisible overlay that never unmounts is what "stuck on iPhone" looks like. Prove changes here with
  `bun run test:e2e` in `packages/ui` (the `/modal-lab` demo page on desktop Chromium, Pixel Chromium and iPhone
  WebKit); a rootless WebKit setup for sandboxes without `sudo` is described in the PR that introduced it.
- v0.25.2 visual-QA conventions: overlay primitives (`PopoverContent`,
  `HoverCardContent`, `DropdownMenuContent`, both packages) default
  `collisionPadding={8}` (overridable), and popover/hover-card content has
  `max-w-[calc(100vw-1rem)]`, so nothing touches or overflows a phone's edge.
  `DialogContent` is `w-[calc(100%-2rem)]` (16px phone gutter; `max-w-md` still
  caps it). Dark `--accent-foreground` must be a dark colour whenever dark
  `--accent` is a light/mid blue (reference theme: `oklch(0.165 0.022 265)`, 5.79:1
  on `#6b90b8`; white was 3.33:1) — consuming apps must mirror it, since
  Calendar's selected day, SearchBar's clear hover and other `bg-accent` fills
  use `text-accent-foreground`/`dark:text-accent-foreground`.
- `TabsContent` has `mt-2` (ui 0.25.3); override via `className`.
- `TreeSelect` is a searchable single-select hierarchy with expandable branches, keyboard navigation, and `valueLabel` for saved values excluded from the available choices.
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
    `searchable={false}` (ui 0.26.0, default `true`) drops the search input
    for a short list: the options then render as given, `searchPlaceholder`
    and `onSearchChange` are ignored, and — with no input to hold a keyboard
    cursor — arrow-key navigation is gone (rows highlight on hover/focus,
    Tab still reaches each one).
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
- Visual QA round 6 (ui 0.25.5, datagrid 0.43.5): `DialogFooter`/`SheetFooter` are
  `flex-wrap`, so many buttons wrap instead of overflowing on phones. `InlineError`
  has an additive `wrap` prop (default `false`; datagrid's internal
  `GridInlineError` too), used by `AsyncBoundary`'s and both grids' stale-data
  banners so long messages wrap; the per-node tree error stays one line. Group
  header buttons in both grids are `sticky left-2 w-[calc(var(--dg-viewport-w,100%_+_1rem)_-_1rem)]` (`--dg-viewport-w` is set on the scroll container by `useViewportWidthVar`, only while the table overflows; fallback 100%) so the label stays in
  view under horizontal scroll. `ResultCard` titles clamp to 2 lines and the card wraps (`flex-wrap`, title `min-w-[min(10rem,100%)]`, trailing `ml-auto`) so on narrow cards or large text the trailing price/score moves to its own line instead of squeezing the title (ui 0.26.4), `FileInput`
  `size="sm"` wraps (`min-h-9`), `Calendar` cells cap at `(100vw-3.5rem)/7`,
  `MetadataList`'s label column is capped at 40%, `Toolbar`'s overflow-button
  width follows the root font size. Story wrappers with a fixed width (`w-72`
  etc.) need `max-w-full` so they don't overflow phone viewports.
- Contrast/layout pass (ui 0.26.2 / datagrid 0.45.2): built-in editors carry `[[data-fixed-layout]_&]:min-w-0`
  (the grids set `data-fixed-layout` on `<table>` only with `enableColumnResizing`), so their `min-w-*` floor
  no longer overrides a dragged column width. Contrast: Calendar outside days are full `text-muted-foreground`
  (in-range days stay `text-foreground`), `NavItem` inactive text `text-foreground/65`, StatusBadge/AlertBox
  success/info light text is `-800` (dark unchanged), a checked `Switch` is `dark:bg-accent`.
- Focus-ring pass (ui 0.25.6 / datagrid 0.43.6): the `default` `Button` gets a
  `ring-offset-2` gap (light `--ring` equals `--primary`, so the ring was invisible on a
  primary fill); Checkbox/Switch use one language, `ring-2 ring-ring ring-offset-1`;
  `NumberHistogramFilter`'s drawn thumbs show the ring via `peer-focus-visible/min|max`
  off the invisible range inputs; datagrid inputs/textarea/select style `aria-invalid`;
  the grid's select-all checkbox is `indeterminate` when only some page rows are selected;
  with `cellEditing`, Tab/Shift+Tab at the first/last column are no longer
  `preventDefault`ed, so focus leaves the grid (WCAG 2.1.2). Small text buttons (retry,
  clear, chip remove, sort, tree chevron) use the themed ring, not the browser outline.
- `packages/ui/.storybook` + `packages/ui/stories/` — Storybook 10
  (`react-vite`, a11y + docs addons, light/dark toolbar toggle that sets `.dark`
  on `<html>`), published at <https://bmsuisse.github.io/bmsui/storybook/> by
  `pages.yml`. **Every exported component and hook of `@bmsuisse/ui` and
  `@bmsuisse/datagrid` has a story**; both libraries are browsable there. The
  data grid's stories live in `packages/ui/stories/datagrid/` (titles
  `DataGrid/<Topic>`) and import `@bmsuisse/datagrid`, which `.storybook/main.ts`
  aliases to `packages/datagrid/src` (Tailwind scans it via `@source` in
  `.storybook/storybook.css`; sample data in `stories/datagrid/sampleData.ts`). `bun run storybook` / `bun run build-storybook`
  in `packages/ui`. Stories import `@bmsuisse/ui` (aliased to `src` in Vite and
  via `paths` in tsconfig). Keep `vite` at `^5` here: vitest's own Vite is 5 and
  a second major breaks the typecheck. (Storybook's Vitest addon, the sidebar
  play button, needs vitest 4, and bun links two vitest copies in this
  workspace, so it is not set up; the Playwright check below covers every story.)

  **Keeping it up to date — when you add or change an export, in the same PR:**
  1. Add or extend `stories/<Name>.stories.tsx`. Title `Primitives/<Name>`,
     `Patterns/<Name>` or `Hooks/<name>`; a default story plus the variants and
     states a consumer would look for (disabled, invalid, loading, empty,
     `labels` override, with icon). Controlled components get a `render` with
     `useState`; overlays get a trigger button; use fixed sample data (no
     `Date.now`/`Math.random`) so screenshots are stable. If TypeScript raises
     TS2742 on the inferred meta type, write `const meta: Meta<typeof X> = ...`
     instead of `satisfies`.
  2. `tests/stories.test.ts` fails when an exported component/hook (of either
     package; datagrid's are read from `packages/datagrid/src/index.ts`) is not
     named in any story. A compound sub-part may be shown inside its parent's story;
     something with no UI of its own goes in that test's `NOT_STORIED` /
     `NOT_STORIED_DATAGRID` with a reason (the test also fails when an entry there gains a story).
  3. A changed prop or state needs its story changed too: stories are the
     visual contract. Renamed export: rename it in the stories.
  4. `bun run build-storybook && bun run test:visual` (CI runs the same, job
     "Storybook"): opens every story in light and dark and fails on a page or
     console error, then compares a screenshot with `visual/baselines`. A story
     tagged `tags: ["no-visual"]` is still render-checked but not compared (live
     clocks, random data). Local macOS runs can't match the Linux baselines, so
     locally use `SMOKE_ONLY=1 bun run test:visual`.
  5. Baselines are rendered on Linux by the **Update visual baselines** workflow
     (run it on your branch; it commits missing PNGs to it). To accept an
     intentional visual change, delete the old PNG in
     `packages/ui/visual/baselines` on the branch, then run the workflow. Until
     `visual/baselines` exists CI only does the render check.
  6. `bun run scripts/storybook-screenshots.ts` regenerates the PR screenshots
     in `packages/ui/stories/screenshots` (optional, for review).

  Also still per export: a `CATALOG.md` line (tested), `bun run build && bun run
  api-report` (CI-checked), and a version bump in `packages/ui/package.json`.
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

- `packages/datagrid/src/index.ts` is the package's entire public surface —
  if you add something new and need it usable from outside the package,
  export it there. Internal shadcn/ui primitives in
  `packages/datagrid/src/components/ui/` are deliberately **not** exported
  (implementation detail).
- `python/datagrid/bmsdna/datagrid/` is a PEP 420 implicit namespace package
  (no `bmsdna/__init__.py` at the root) — mirrors `bmsdna-devtools` in the
  `devtools` repo. Built with hatchling; see `python/datagrid/pyproject.toml`.

**Dark-mode foreground trap:** `text-primary`/thin `bg-primary` as a foreground needs `dark:text-ring`/`dark:bg-ring` (the dark `--primary` stays navy, ~2:1 on dark surfaces; `--ring` measures 5.6:1).

### `@bmsuisse/ui` hooks (`packages/ui/src/hooks/`)

Behaviour-only hooks, no styling, React 19, SSR-safe, no extra
dependencies. Docs: `docs-site/docs/ui/hooks.md`; tests:
`packages/ui/tests/hooks/`. Behaviour learned from Astryx's `core/src/hooks`
(MIT) and OneDocs's `GlobalShortcuts`/`ChordShortcuts`/`LiveAnnouncer`.

- `useHotkeys([{ keys, handler, enabled?, allowInInputs?, preventDefault? }], options?)`
  — window `keydown`; `mod` = ⌘ on Apple, Ctrl elsewhere; chords `"g i"`
  (`chordTimeoutMs`, default 1000); skips inputs/textarea/select/
  contenteditable and IME composition; first match wins; handlers read from a
  ref (no re-subscribe). `formatHotkey("mod+k")` → `⌘K` / `Ctrl+K` (pass
  `"mac"`/`"other"` to force). Use the same string for both so shown and
  handled shortcuts agree.
- `useClipboard({ timeout })` → `{ copy, copied, error, reset }`;
  `execCommand` fallback without `navigator.clipboard`.
- `announce(msg, { politeness })` / `useAnnounce()` — lazily created shared
  live regions on `body`; `<Announcer />` mounted inside a modal takes over
  while mounted (Radix hides everything outside an open modal).
- `useMergedRefs(...refs)`, `useFocusTrap({ enabled, restoreFocus, initialFocus })`
  (returns a callback ref), `useLongPress(cb, { threshold, moveTolerance })`
  (pointer events, swallows the following click),
  `useScrollOverflow()` → `{ ref, top, bottom, left, right }`,
  `useLocalStorageState(key, default)` → `[value, set, remove]`
  (`useSyncExternalStore`: hydration-safe, same-key hooks and other tabs stay
  in sync, never throws).

### Built-in translations — `BmsLocaleProvider` (ui 0.30.0, #103)

Every English default text of `@bmsuisse/ui` now has a built-in **de, fr, it,
en, nl, es** translation (`src/i18n/locales/<lang>.json`, flat keys such as
`pagination.next`, plural messages as `{ "one": "…", "other": "…" }`).
`en.json` is the source of truth: its keys are the typed `MessageKey`, and
`tests/i18n/catalog.test.ts` fails when a language lacks a key, uses a
placeholder `en.json` doesn't have, drops `{count}`, or spells out a plural
category the language doesn't have. The catalogs are imported statically.
`@bmsuisse/datagrid` has its own copy of the small helper (`messages.ts`,
`locale.tsx`) on purpose: the packages stay independent, a little duplicated
code is accepted. The two contexts are separate: an app using both wraps in
both `BmsLocaleProvider`s (or gives each grid a `locale`).

- `<BmsLocaleProvider locale="de-CH">` once at the app root. No provider =
  English texts, exactly as before. Only the *language* of the tag picks the
  texts. `useIntegratedI18n()` gives `{ locale, language, t }`.
- Every `default<Name>Labels` is now `<name>LabelsFor(i18n)` (internal) +
  `default<Name>Labels = <name>LabelsFor(en)` (exported, unchanged strings);
  components call `useLabels(<name>LabelsFor, labels)`: locale text, then the
  caller's `labels` on top (keys passed as `undefined` never blank a text).
  Text props that used to default to English (`confirmLabel`, `placeholder`,
  `emptyMessage`, `clearLabel`, …) default to the locale's text now and still
  win when given.
- **No new required key on a `*Labels` interface.** Apps build complete
  objects of these types from their own i18n (`ErrorStateLabels`,
  `DateInputLabels`, `DateRangePickerLabels`, …); a new required key breaks
  their typecheck. Texts that aren't in a label object come from `t()`
  directly, and new label keys must be optional (`removeItem?`, `removeFile?`,
  `downloadFile?`, `ratingValue?`). The derived texts (`removeItem`, `removeFile`, `downloadFile`) are *not*
  part of the built-in label objects: a caller who spreads `defaultChipLabels`
  and rewords only `remove` keeps "<remove> <text>", everyone else gets the
  locale's full sentence.
- **Number/date formatting locale.** Components with a `locale` prop used to
  default to `"de-CH"`. They now resolve `locale` prop > provider's locale >
  `"de-CH"` (`useFormatLocale`), so `<BmsLocaleProvider locale="fr-CH">` also
  switches number and date formats; without a provider nothing changes.
- Hooks must run before a component's early `return` (`ErrorState`,
  `InlineError` had `if (!info) return null` before `useLabels`); a hook inside
  JSX (`label ?? useLabels(...).x`) is a conditional hook, hoist it.
- Plain functions that return texts (`toErrorInfo`, `describeSpeechError`)
  take the translated fallback / a `t` as an optional parameter.
- Not translated yet: key caps (`Esc`, `Ctrl`), the `dd.mm.yyyy` date
  placeholder letters, AM/PM, `PageHeader` badge words (`alpha`, `beta`),
  `AnimatedBrand` demo labels, and `formatToolDuration`/`formatBytes` units.
- To add a text: key in `en.json`, then in the other five files (the test says
  what is missing), then `t("ns.key", params)` via the component's factory.

### Visual QA round 5 notes (ui 0.25.4 / datagrid 0.43.4)

- Active row tint is `bg-primary/20 dark:bg-ring/25` (dark `--primary` is navy).
- `NumberHistogramFilter`: bins with zero count render nothing (height 0); non-zero bins are at least 3px.
- `PageHeader` tabs divider lives on an outer wrapper, not on the `-mx-1` bleeding scroller, so it no longer overhangs.
- DataGrid's native selection checkbox/radio inputs are `h-4 w-4 accent-primary dark:accent-ring`.
- `Checkbox` primitive uses `rounded-[3px]` (`rounded-sm` is 6px in this theme).

### Review fixes (ui 0.27.3 / datagrid 0.45.4)

`Checkbox` (both packages) renders both the check and the minus icon and lets the Indicator's own
`data-state` pick one (`group-data-[state=indeterminate]:hidden|block`), so an uncontrolled
`defaultChecked="indeterminate"` shows the dash too, not just a controlled `checked`. The compact
`FileInput` hint is `min-w-0 max-w-full` (not `shrink-0`), so a long hint wraps inside the zone.
Storybook has a Brand toolbar control (`.storybook/brands.css`: OneSales' bms/proone/procasa tokens, plus
`bme` from bme-group.com and `bmn` from BMN's palette, neither of which is in OneSales).

### Round 10 (ui 0.27.4 / datagrid 0.45.5)

`TreeSelect` error text is `text-red-700 dark:text-red-300` and it gained `loadingMessage` (default
"Loading…", like `Combobox`) for the list and trigger, plus `aria-busy` on the trigger. The `danger`
`DropdownMenuItem` (both packages) uses red-700/red-300 text. `KpiCard` hero text is solid white, its
positive badge `bg-black/10 ring-white/40`, mini `subTone="danger"` red-700/red-300. Multi-brand token
rules and recommended OneSales values: `docs-site/docs/ui/getting-started.md`; Storybook brands carry
comment-only notes in `packages/ui/.storybook/brands.css`.

### Corner radius (ui 0.27.5 / datagrid 0.45.6)

Corners follow `--radius` (scale as multiples: sm 0.6, md 0.8, lg 1, xl 1.4, 2xl 1.6, identical to the old
`radius ± Npx` values at 0.625rem) and pill-shaped controls (Badge, SearchBar, chips, progress/slider
tracks, Switch, ScrollArea thumb) use `rounded-[var(--radius-pill,9999px)]`; the fallback keeps them fully
round for apps that do not define it. Bare `rounded` (4px) and `rounded-[3px]` became
`rounded-[min(4px|3px,var(--radius,0.625rem))]`. True circles (Avatar, Radio, status dots, skeleton
avatars) keep `rounded-full`. New pill-shaped control: use the pill token; new circle: `rounded-full`;
anything else: `rounded-sm|md|lg|xl|2xl`, never a fixed `rounded` / `rounded-[Npx]`. Storybook's Corners
toolbar (`data-corners="square"`, `.storybook/storybook.css`) zeroes `--radius` and `--radius-pill`.

### Contrast round 9 (ui 0.26.3 / datagrid 0.45.3)

Dark checked/indeterminate Checkbox fills use `bg-accent`/`text-accent-foreground` (both packages);
Stepper's active chip is `dark:bg-accent`; NavItem's active tint is `dark:bg-nav-primary/20`, and a
consuming app's dark `--nav-primary` must be a light accent (e.g. `var(--ring)`), not navy
`--primary`. Slider track has an inset `muted-foreground/70` ring; FileInput dashed border, SplitPane
grip and Breadcrumbs separators use `muted-foreground/70`; Combobox chevron `opacity-70`;
FacetFilter checkbox uses the primitive's default border.

### Suggested components (ui 0.28.0)

Added after comparing against MUI/Untitled UI/HeroUI/Ant (no charts), porting from OneDocs/OneSales/OneHub
where an implementation existed. Each has a story, tests and a `CATALOG.md` line.

- General: `Chip`, `Banner`, `useOnlineStatus`, `ConfirmPopover`, `CopyButton`, `LiveIndicator`, `StatStrip`,
  `SkipLinks`, `Timeline`, `Accordion`, `ContextMenu`, `TimeInput`/`DateTimeInput`, `PhoneInput` (Swiss),
  `Rating`, `Link`, `TreeView`, `BottomNavigation`; `Textarea` gained additive `autoResize`/`maxRows`.
- AI/chat: `ChatMessage`, `ChatConversation`, `PromptInput`, `PromptSuggestions`, `ApprovalCard`,
  `ToolCallCard`/`ToolCallGroup`, `Reasoning`, `Citation`/`SourceList`, `CodeBlock`, `JsonView`, `TypingIndicator`.
- Conventions learned in review: the user bubble, `PromptInput` send button and `BottomNavigation` FAB use
  plain `bg-primary` (the `dark:bg-accent` override failed contrast there); `lib/FoldPanel` inner div needs
  `min-w-0` or wide `<pre>`/JSON is clipped; scrollable code/JSON/reasoning regions are focusable and use
  `lib/scrollFade.ts` (edge-fade mask); text that can be long wraps (`line-clamp`/`[overflow-wrap:anywhere]`)
  instead of `truncate`; fixed-height bars use `min-h-*` so large root font sizes grow them.
- Known follow-ups: `ChatConversation` scroll anchoring on iOS Safari is untested; `text-[11px]/[13px]` do not
  scale with root font size.

### OneSales mock-up components and BME theme (ui 0.36.0)

From the BME group's OneSales mock-ups: `TrendDelta` ("▲ 4% vs PY", sign/colour from the value at 1 decimal,
better/worse for screen readers), `BarList` (rows are CSS subgrids so tracks align; NaN-safe via
`clampPercent`), `DayStrip` (scrolls only its own `scrollLeft` to the selection, never `scrollIntoView`, which
moves the page), `Fab` (plain `bg-primary` like `BottomNavigationAction`). Each has a story with an `EdgeCases`
variant, tests and a `CATALOG.md` line. Storybook brand `bme`: dark `--primary` must stay >= 3:1 against the
dark surface as a fill (Fab, buttons), not only 4.5:1 under white text.

### BMN theme, TopNav, columnDividers and grid tokens (ui 0.39.0, datagrid 0.49.0)

Storybook brand `bmn` (orange on warm grey, Public Sans, small corners). The brand orange `#ff5800` is only
3.16:1 on white, so `--primary` / `--nav-primary` are the deeper `#cc4600` (4.73:1 under white) and `#ff5800`
stays on non-text uses (`--ring`, charts). In dark mode `--background` is the lighter card surface and `--muted`
the darker canvas (the reverse of BME's), so cards still read as raised. "Themes / BMN" stories show a whole
page (top bar, filter tiles, flat grid), the primitives together, and are a cross-brand check. Public Sans comes
from `@fontsource-variable/public-sans` (a `packages/ui` devDependency, imported by `.storybook/storybook.css`).
What the theme exposed as missing: `TopNav`/`TopNavItem` (horizontal shell navigation; polymorphic `as` like
`NavItem`, `start`/`end` outside the landmark, scrolls instead of wrapping) and `DataGrid`/`TreeDataGrid`
`columnDividers` (default `true`; `false` drops every `divide-x`, the row class strings are built once per render
so the plain-string fast path stays) and the `--grid-*` tokens (`lib/gridTheme.ts`: header bg / foreground / weight /
size / border and the body row border, each a `[...var(--grid-x, <old default>)]` class so apps that set none see no
change; the Tailwind classes are literal strings there, keep them that way). BMN sets them for a quiet white header.
`--grid-column-border` themes the vertical lines (BMN: `transparent`). `cn` in datagrid is `extendTailwindMerge`d so `font-[weight:..]` merges as a weight.
Brand toolbar stays switchable on every story: do not put `globals: { brand }` on a story, it greys the control out. Not added: uppercase page titles and flat count tiles; `KpiCard` `mini` with
`onClick`/`selected` covers the tile role and the title casing is left to the app.

### Base UI under a Radix-compatible API (ui 0.31.0, datagrid 0.47.0)

Every primitive runs on Base UI (`@base-ui/react`, pinned to an exact version);
no `@radix-ui/*` package is left. The PUBLIC API stayed Radix's, so apps did
not change: `asChild`, `onSelect` (+ `preventDefault()` keeps a menu open),
`onOpenAutoFocus`/`onCloseAutoFocus`/`onEscapeKeyDown`/`onInteractOutside` on
content parts, `PopoverAnchor virtualRef`, `checked="indeterminate"`, the
`data-state` attributes (open|closed, Tooltip trigger delayed-open|closed, checked|unchecked|indeterminate,
active|inactive) and the `--radix-*` CSS variables. `src/lib/radixCompat.tsx`
(+ `menuCompat.tsx`, `checkedRender.tsx`) maps them; read it before touching a
primitive, and keep any new primitive on the same pattern (root owns state via
`useControllable`, parts read it from context for `data-state`, `z-50` on the
Positioner). Notes elsewhere in this file that name Radix describe how the
component behaved before the move. Known differences: a sheet stays mounted
~300 ms while it slides out; a mouse-opened menu appears one frame later (jsdom
tests use `findBy`); select lists scroll instead of showing scroll buttons; a
disabled tab is `aria-disabled`, not `disabled`; an `asChild` trigger that
is not a `<button>` (a `<span>` anchor of a menu opened at the pointer) gets
`role="button"` + `tabindex="0"`, so give a hidden anchor `tabIndex={-1}` or axe
reports `aria-hidden-focus`; Base UI renders a hidden
`<input>` next to checkboxes, switches, radios and selects; some rarely used
Radix props are gone or ignored (`asChild` on Checkbox/Switch/RadioGroup/Slider/
Separator/ScrollArea and on content parts, RadioGroup `loop`/`dir`, Slider
`inverted`/`dir`, ScrollArea `type`/`scrollHideDelay`, ContextMenu `modal`).
Tabs behave like Radix again (0.31.1): Base UI would keep the old panel shown
until its animations end (at least a frame, both panels visible) and would put
`hidden` + `inert` on an inactive force-mounted panel; now an inactive
`TabsContent` renders nothing and a force-mounted one stays visible and usable
(hide it with `data-state` CSS), so tab panels have no exit transition.
Escape is heard like Radix heard it in the capture phase (0.31.2): only the
content's own `onEscapeKeyDown` `preventDefault` keeps a layer open, not a
focused input that already handled the key on its way up.
`GuidedChoice` is the first component written for Base UI directly.

### One build entry per module (ui 0.35.3)

`tsup.config.ts` builds every source file as an entry (tests and stories
excluded), not only `src/index.ts`: `dist/index.js` only re-exports, each
component is a small file, shared code sits in `chunk-*.js`. A bundler can then
put each component into the chunk of the app page that uses it; with a single
`index.js` (one module, which no bundler splits) the first page of an app
loaded every component the app used anywhere (OneDocs: 55 KB gzip off the start
page). Types stay one `dist/index.d.ts` (`dts.entry`), the public API is only
`"."`. Keep new modules side-effect free (`sideEffects: false`).

## `php/bmsui-blade` — Blade components for PHP/Laravel (OneDesk)

Composer package `bmsuisse/bmsui-blade`: `<x-bmsui::chip|banner|stat-strip|stat|timeline|timeline-item|copy-button|confirm|ai-button|brand>`
as anonymous Blade components, one CSS file (`resources/css/bmsui.css`, classes prefixed `bmsui-`, colours as
`--bmsui-*` variables, night mode = `.dm` on `<body>` like FreeScout's BMS Design) and one delegated vanilla JS file
(`resources/js/bmsui.js`). No build, no Tailwind, no jQuery; coexists with Bootstrap 3. It mirrors a *subset* of
`@bmsuisse/ui` (the pieces that make sense in a help desk), so when one of those components changes its look in
`packages/ui`, change the matching class here too. OneDesk/FreeScout hosts register `BMSUi::cssPath()`/`jsPath()`
through Eventy `stylesheets`/`javascripts` (see the package README). Tests: `cd php/bmsui-blade && composer install &&
vendor/bin/phpunit` (Orchestra Testbench; CI job "PHP"). Screenshots in `docs/` are rendered from
`view('bmsui::preview')`. Docs page: `docs-site/docs/ui/blade.md` (keep in sync with the package README).

OneDesk additions (on top of #113): extension points on `conversation-row`/`conversation-list`/`mail-message`
(attribute passthrough, hook slots, `as="table"`, star toggle) and the components from OneDesk's proposal (button,
form fields, combobox, dialog, dropdown menu, tabs, tooltip/popover, badges, empty state, table shell, page header,
sidebar with cookie state, pagination, toast, command palette, …); the README table lists each one. Conventions and traps:
- Extend existing components only with optional props/slots; their current output must stay the same.
- JS: one IIFE; each feature is delegated listeners. Setup that must run per inserted node goes in a function pushed to
  `inits` (run on load, by a `MutationObserver` and by `BMSUi.init(container)`); new code goes above the "Boot" block.
- Every default text goes through `__()`; the parity test only sees `__()`, so plurals are `trans_choice(__('…'), $n)`.
  Avoid keys that equal a Laravel lang group (`__('Pagination')` returns `lang/en/pagination.php` as an array).
- Blade compiles directives and component tags inside PHP comments in `@props` (`@aware`, `<x-…>`): don't write them there.
- A named slot that comes first must be followed by a line break before other content, or the output buffer stays open.
- `null` passed to a prop falls back to its default (use `false` to switch something off); spreading `{{ $attributes }}`
  into another component does not map kebab-case attributes to its camelCase props, so wrappers pass props explicitly.
- Tests live in one file per group (`tests/*ComponentsTest.php`, base class `BladeTestCase`).

## Public API reports — `packages/*/api-report.md`

`bun run api-report` (`scripts/api-report.ts`) reads the **built**
`packages/{ui,datagrid}/dist/index.d.ts` with the TypeScript compiler API
and writes one sorted, deterministic Markdown file per package: every export
with its kind (component / hook / function / constant / interface / type /
re-export) and signature, interfaces and object types expanded one member
per line (members inherited from non-exported base interfaces are listed with
`(from Base)`). Idea from Astryx's `scripts/api-report`.

**When you change a public API, regenerate the report and commit it:**
`bun run build && bun run api-report`. Reviewers read its diff instead of
reverse-engineering `index.ts` changes — a removed or renamed prop is a
one-line `-`. CI (`ts-check` job) rebuilds, regenerates and fails when
`git diff --exit-code packages/*/api-report.md` is dirty.
`bun run api-report --check` does the same check locally without writing.

## The shared filter/sort contract — hand-mirrored, not codegen'd

`FilterDescriptor` / `CompositeFilterDescriptor` / `SortDescriptor` /
`GridState` exist twice, by hand, kept in sync manually:

- TypeScript: `packages/datagrid/src/filter/types.ts`
- Python: `python/datagrid/bmsdna/datagrid/filters.py` (pydantic, with
  camelCase aliases — `ignoreCase`/`pageSize` — via `populate_by_name` +
  `serialize_by_alias`, so JSON round-trips in either direction without a
  caller having to remember `by_alias=True`)

**There is no schema generator tying these together.** If you add an
operator to one side's `FilterOperator` literal, you must add it to the
other's, and to every place that dispatches on it: `evaluate.ts`'s switch,
`sql.py`'s `_build_leaf`, `meili.py`'s `_render_leaf`. Both `test_sql.py`
and `test_meili.py` contain a completeness test
(`test_every_operator_case_covers_the_full_filteroperator_contract` /
`test_every_filteroperator_is_handled`) that diffs its own test-case
operator set against `typing.get_args(FilterOperator)` — it will fail loudly
if you add an operator without adding a branch (and a test case) for it in
that file, but it does **not** protect the other two dispatch sites
(`evaluate.ts`, and whichever of `sql.py`/`meili.py` you didn't touch). Grep
for the operator name across all three files when adding one.

## Column type system — `ColumnDef<TRow>`

`packages/datagrid/src/column/types.ts` defines `ColumnDef<TRow>` as a
discriminated union on `type`:

```ts
type ColumnDef<TRow> =
  | (BaseColumn<TRow> & { type: "string" })
  | (BaseColumn<TRow> & { type: "number" | "currency"; currency?: string })
  | (BaseColumn<TRow> & { type: "date" | "datetime" })
  | (BaseColumn<TRow> & { type: "boolean" })
  | (BaseColumn<TRow> & { type: "enum"; options: { value: string; label: string }[] })
```

Every column gets a working default filter widget purely from `type` — you
never have to build one. The mapping lives in
`packages/datagrid/src/filter/registry.tsx`'s `renderDefaultFilterWidget`:

| `type` | default widget | default operator |
|---|---|---|
| `string` | `StringFilter` — text input + operator dropdown (contains/eq/startsWith/endsWith) | `contains` |
| `enum` | `EnumFilter` — Excel-style checkbox list in a popover, with a search box and a tri-state "Select all" | `in` |
| `boolean` | `BooleanFilter` — 3-way All/Yes/No select | `eq` |
| `number` / `currency` | `NumberRangeFilter` — min/max inputs | `between` (or `gte`/`lte` if only one bound is set) |
| `date` / `datetime` | `DateRangeFilter` — Today/Last 7 days/This month presets + Calendar | `between` |

**Before adding a new filter widget for a column, check this table first** —
if your column's `type` already has a widget, `<DataGrid>` wires it up for
free the moment you add the column; you only need a custom `cell` (value
renderer) or `renderFilter` (below) for something the `type` system doesn't
already cover.

### `renderFilter` + `filterDisplay` — a custom filter widget for one column

`BaseColumn.renderFilter?: (value, onChange, filter) => ReactNode` overrides
the type-based default above for a single column. It gets the same
`(value, onChange)` pair the default widget would, plus the grid's full
current `GridState.filter` (every column's combined filter) as a third
argument — needed by widgets like `NumberHistogramFilter` (below) whose data
requirements go beyond what the type-based dispatch can supply.

`BaseColumn.filterDisplay?: "popover" | "row"` controls where that widget (or
the default one) renders. `"popover"` (the default) is the header-icon +
popover every column gets automatically — fine for compact controls, too
narrow for a slider or histogram to be usable. `"row"` instead renders the
widget's content inline, in an additional filter row under the header. That
row is **entirely opt-in**: it only appears at all once at least one visible,
filterable column sets `filterDisplay: "row"`; columns that don't just get an
empty cell in it, and every other page's `<DataGrid>` keeps rendering with no
filter row whatsoever.

Header labels (sort button / plain label, both grids) carry `-ml-1` on top of `px-1`, so header text lines up with body cell text (th+8 like td) (0.43.3).

### `renderHeader` — a rich header for a single column

`BaseColumn.header` is a plain `string` — used for the filter icon's
`aria-label` and the `<ColumnSelector>` list, neither of which can work off a
`ReactNode`. `BaseColumn.renderHeader?: (column) => ReactNode` overrides just
the *rendering* of the header cell's content — what wraps it depends on
`sortable`:

- **`sortable: true`** — the sort caret renders alongside whatever this
  returns, and both end up nested inside a real `<button>` (the sort toggle).
  Avoid nesting another `<button>`/link/other focusable element in here: a
  button inside a button is invalid HTML, and a click on the inner element
  also bubbles up and fires the outer sort toggle — usually not what you want.
  Use a non-focusable wrapper (a `<span>`, not a `<TooltipTrigger>`'s default
  `<button>`) for tooltips/info icons:

  ```tsx
  {
    ...marginColumn,
    sortable: true,
    renderHeader: (column) => (
      <Tooltip>
        <TooltipTrigger render={<span />}>{column.header}</TooltipTrigger>
        <TooltipContent>...</TooltipContent>
      </Tooltip>
    ),
  }
  ```

- **`sortable` unset/`false`** (the default) — this renders directly in a
  plain, non-interactive `<div>`, no wrapping button at all, so nested
  interactive content (a bare filter input, an "approve/reject all" button)
  works normally. Before 0.24.1 this was *also* wrapped in a `<button
  disabled>` for consistency with the sortable case — a disabled button
  suppresses pointer events for its entire subtree in real browsers, so any
  interactive element a non-sortable column's `renderHeader` returned was
  silently unclickable (nothing looked wrong visually, and jsdom-based tests
  don't reproduce the browser's disabled-subtree pointer-event suppression,
  so this shipped unnoticed for a while). Prefer a column embedding its own
  interactive header widgets to stay `sortable: false`/unset now that this
  works — don't set `sortable: true` just to route around the old bug.

If what `renderHeader` returns has no visible text (an icon-only header), add
your own `aria-label` on it — `<DataGrid>` has no way to detect that its own
accessible name would otherwise be empty.

### `NumberHistogramFilter` + `facetedNumberValues` — richer numeric filtering

`NumberRangeFilter` (the `number`/`currency` default above) is plain min/max
inputs. `packages/datagrid/src/filter/NumberHistogramFilter.tsx` is a richer
alternative — a log-scale histogram behind a dual-thumb slider, plus min/max
text inputs — for when a column's numeric spread is worth showing visually
(e.g. price, revenue). It is **not** wired up as any column type's automatic
default (it needs data the type-based dispatch can't supply), so use it via
`renderFilter`:

```tsx
{
  ...priceColumn, filterable: true,
  renderFilter: (value, onChange, filter) => (
    <NumberHistogramFilter
      bare
      column={priceColumn}
      value={value}
      onChange={onChange}
      allValues={facetedNumberValues(allRows, priceColumn, filter)}
    />
  ),
}
```

Pass **`bare`** under the default `filterDisplay: "popover"` — `<DataGrid>`
already renders the header filter icon and popover around whatever
`renderFilter` returns, so without `bare` this component's own
Label+Popover+trigger-Button would nest a second popover inside the first,
costing an extra click (open the header's popover, *then* click this
component's own trigger) to reach the histogram at all. Omit `bare` (or set
it `false`) only under `filterDisplay: "row"`, which renders the widget
inline with no wrapping popover of its own — there, this component's
self-contained trigger+popover is what makes it clickable in the first
place.

`NumberHistogramFilter` takes its domain values one of two ways:

- **`allValues`** — a plain array, for `<DataGrid>` in `"client"` mode, where
  the full facet-safe row set is already in memory. Compute it via the
  paired helper `facetedNumberValues(data, column, filter)` from
  `packages/datagrid/src/filter/facetedValues.ts`.
- **`loadValues: () => Promise<(number | null | undefined)[]>`** — for
  `"server"` mode, where the rows the grid actually holds are just the
  current page, already narrowed by every active filter (including this
  column's own) — never safe to pass as `allValues` directly. `loadValues`
  is called fresh every time the popover opens (not cached across opens,
  since every *other* active filter it should itself respect may have
  changed since it was last open) and typically closes over your own "fetch
  facet values for this column, given every other active filter" endpoint.

**Why a column's own histogram can't just read values off the currently
displayed rows**: that's the exact bug `facetedNumberValues`/`loadValues`
exist to prevent (first hit on a consuming app's customer list numeric filters). If
a filter widget's own histogram/slider domain is computed from data already
narrowed *by that same filter*, the domain shrinks every time the user
adjusts the range — they can never widen it back out — and if one "all
values" computation is naively reused across multiple numeric columns,
filtering column A also warps column B's histogram. `facetedNumberValues`
does the standard "faceted search" fix instead: it takes the grid's full
`GridState.filter`, excludes just the leaf filter(s) on `column.id`, and
evaluates every *other* active filter — so a column's own histogram always
reflects "what could I select if I changed just this filter," and stays
affected by every other filter as expected. See
`packages/datagrid/demo/src/App.tsx`'s `FacetedNumberFilterDemo` for a full
working `<DataGrid>` example with two interacting numeric columns.

### `facetedSetOptions` + `EnumFilter` extensions + `<ActiveFilterBar>` + URL codec (0.42.0)

Ported from MDMApp's Taxonomy Manager (`tableView.ts`, `FilterWidgets.tsx`,
`ActiveFilterBar.tsx`):

- **`facetedSetOptions(data, column, filter)`** (`filter/facetedValues.ts`)
  — distinct values + counts (`FacetOption[]`), narrowed by every *other*
  filter via the same `withoutColumn` exclusion `facetedNumberValues` uses.
  Values selected in the column's own `in`/`notIn` stay listed with count 0.
  Values are stringified (what `EnumFilter` emits); enum columns keep
  `options` order/groups, others sort by label.
- **`EnumFilter`** now takes `column: ColumnDef` (any type; `EnumColumn`
  callers unchanged) plus optional `options` (overrides `column.options`),
  shows `count`, `allowExclude` (`in`/`notIn` toggle, mode remembered while
  nothing is selected) and renders at most 300 rows with a `moreOptions` hint.
- **Scope cut: no "(Blank)" option.** The app turned null into `""` so a
  blank could be picked and survive `notIn`; that doesn't match
  `evaluate.ts`/`sql.py`/`meili.py`, where `in`/`notIn` never match null.
  `facetedSetOptions` skips nulls instead. Use `isNull`/`isNotNull` if a
  blank filter is needed.
- **`<ActiveFilterBar filter columns onFilterChange maxChips>`**
  (`filter/ActiveFilterBar.tsx`) — chips via `describeFilter` (values through
  `defaultFormat`, booleans through `booleanYes/No`), operator words from the
  new `filterLabels.operatorLabel`. Fixed `h-10` strip so the table never
  moves. Works with `<DataGrid gridState onGridStateChange>`.
- **URL codec** (`filter/urlState.ts`): `encodeGridStateSearch`,
  `decodeGridStateSearch`, `validateGridStateSearch`. Tuples are `[field, op,
  value?, 1?]` (trailing `1` = `ignoreCase`), validated against the new
  runtime `FILTER_OPERATORS` (a `Record<FilterOperator, true>` under the
  hood, so a new operator that isn't listed is a compile error) and
  `UNARY_OPERATORS`. Multi-sort survives (the app kept one). No router
  dependency.
- `leafFilters` moved into `filter/types.ts` and is exported.

See `FilterBarDemo` in `packages/datagrid/demo/src/App.tsx`.

### Built-in translations — `locale` / `<BmsLocaleProvider>` (#103)

`@bmsuisse/datagrid` ships its texts in **de, fr, it, en, nl, es**
(`src/i18n/locales/<lang>.json`, flat keys like `filter.selectAll`, plural
messages as `{ "one": "…", "other": "…" }`). `en.json` is the source of truth:
its keys are the typed `MessageKey`, and `tests/i18n/catalog.test.ts` fails when
a language lacks a key, has different `{placeholders}`, or uses a plural
category its language doesn't have. All six catalogs are imported statically
(no flash of English).

- `<DataGrid locale="de-CH">` / `<TreeDataGrid locale>` / `<ColumnSelector locale>`
  / `useTreeState({ locale })`, or `<BmsLocaleProvider locale>` around anything.
  Prop beats provider beats English. Only the language of the tag picks the
  texts; the region (`CH`) selects date-fns' Swiss calendar locale
  (`fr-CH`, `it-CH`) where it exists. No locale = English, exactly as before.
- Templates: `{name}` placeholders, `{name:lower}` (whole value lower-cased, for English
  "Search status..."), `{name:inline}` (first letter only, acronym-aware: "Filtrer par statut", "EK Preis" stays), plural by `Intl.PluralRules` on `count` (fr: 0 and 1
  singular). No ICU library.
- Precedence per text: per-widget `labels` prop > `filterLabels` /
  `FilterLabelsProvider` > `statusLabels` / `cellEditing.labels` /
  `EditingOptions.saveLabel` > built-in text of the locale > English. The
  existing `FilterLabels` / `GridStatusLabels` / `CellEditingLabels` shapes are
  unchanged (function-valued labels still work); `filterLabelsFor(i18n)`,
  `statusLabelsFor`, `cellEditingLabelsFor` build the built-in sets, and
  `defaultFilterLabels` & co. are the English ones.
- `GridStatusLabels`, `FilterLabels` and `CellEditingLabels` gained no keys: apps build complete objects of these types from their own i18n, so a new required key would break their typecheck. Texts that are not in them (`status.unknownError`, `status.refreshing`, aria-labels, pagination, editing bar) come from the locale only.
- de/fr/it wording follows the already-reviewed sets of consuming apps; the de/fr/it search placeholders are header-less on purpose (long headers get truncated in the popover), which is why a catalog may drop `{header}`.
- Not translated yet: cell values (`defaultFormat`'s Yes/No, number/date
  formatting still use the runtime locale). `@bmsuisse/ui` keeps its own
  copy of this mechanism (a follow-up PR) rather than depending on the
  datagrid or vice versa — a little duplicated code (`interpolate`/plural
  helper, provider) on purpose so each package stays standalone.
- To add a text: add the key to `en.json`, then to all five other files (the
  test tells you what is missing), then read it via `useIntegratedI18n().t(key, params)`.

### `filterLabels` — translating the filter UI (#72)

Every user-facing string of the column-filter UI (header funnel
`aria-label`, EnumFilter "Select all"/search placeholder, StringFilter and
NumberComparisonFilter operator labels, BooleanFilter All/Yes/No, Min/Max/
Value placeholders, DateRangeFilter presets, …) is a key of the exported
`FilterLabels` interface; templated ones are functions (`searchPlaceholder:
(header) => string`). `defaultFilterLabels` holds today's exact English
strings (now generated from `en.json`), so nothing changes unless you set a
`locale` or override. Overrides are plain already-translated strings, same
convention as `EditingOptions.saveLabel`, and win over the built-in texts.

- `<DataGrid filterLabels={{ selectAll: t("…"), … }}>` — a `Partial`,
  merged over the defaults.
- Delivered via React context (`FilterLabelsProvider` / `useFilterLabels`),
  so a column's own `renderFilter` widget picks them up too. Wrap
  standalone widgets in `<FilterLabelsProvider labels={…}>`, or pass a
  single widget's `labels` prop (on `FilterWidgetProps`); innermost wins,
  `undefined` values never blank a default.
- `dateLocale` (a date-fns `Locale`, e.g. `de` from `date-fns/locale`) is
  the one non-string key: it localizes DateRangeFilter's calendar and
  trigger summary.
- `<TreeDataGrid filterLabels>` (0.42.0) does the same for its opt-in sort/filter header controls.

The demo's language toggle (en/de/fr/it/nl/es, `locale` in
`packages/datagrid/demo/src/App.tsx`) switches the built-in translations.

### `sortable` / `filterable` default to **false** — opt-in, not opt-out

```ts
{ id: "status", type: "enum", header: "Status", accessorKey: "status", options: [...] }
```

This column renders with **no** sort toggle and **no** filter icon in its
header, even though `EnumFilter` exists and would work fine — you must set
both explicitly:

```ts
{
  id: "status", type: "enum", header: "Status", accessorKey: "status",
  sortable: true, filterable: true,
  options: [{ value: "pending", label: "Pending" }, /* ... */],
}
```

This is the opposite of what you'd guess from "every type has a working
default widget" — that only means a widget *exists*; whether it *renders* is
gated by these two flags, and the gate defaults shut. Forgetting them is the
most likely mistake an agent adding a column will make. See
`packages/datagrid/demo/src/App.tsx` for a real example with several columns
all setting both explicitly.

### `sortDescFirst` — for a column whose "interesting" direction is descending

A sortable column's first click sorts ascending by default (`sortable`'s own
opt-in above doesn't change this) — fine for a name or category column, but
wrong for revenue, a risk score, or a backlog amount, where a user clicking
the header wants the highest/most-urgent values first, not the lowest ones
buried at the top. Set `sortDescFirst: true` on that column and the cycle
becomes desc → asc → none instead of asc → desc → none:

```ts
{ id: "revenue", type: "currency", header: "Revenue", accessorKey: "revenue", sortable: true, sortDescFirst: true }
```

### `group` — for `<ColumnSelector>`, not for `<DataGrid>` itself

`BaseColumn.group?: string` only matters to `<ColumnSelector>` (below); it
has no effect on `<DataGrid>`'s own rendering. Columns sharing the same
`group` string are shown together under that label in the selector;
omitting `group` puts the column in an unlabeled section listed first.

Avoid picking a `group` name that's identical to one of its own columns'
`header` — the selector renders the group label immediately above that
group's column rows, so a group named e.g. `"Order"` containing a column
whose `header` is also `"Order"` renders as two adjacent "Order" lines that
read as a duplicate. Caught twice in `packages/datagrid/demo/src/App.tsx`
during visual QA/test-writing — the `id` column's header is `"Order"`, so
its group is named `"Details"` instead, and the `customer_name` column's
header is `"Customer"`, so *its* (single-column) group is named `"Account"`
instead.

### `headerGroup` — spanning header cells over contiguous columns

`BaseColumn.headerGroup?: string` is a *different* field from `group` above,
and does change `<DataGrid>`'s own rendering: contiguous **visible** columns
sharing the same `headerGroup` string are merged under one `colSpan`'d label
cell in an extra row above the normal per-column header row (e.g. several
per-campaign sub-columns under one "Summer Sale" header). A column with no
`headerGroup` still needs to render *something* in that row — rather than a
blank cell, it spans both header rows itself via `rowSpan`, so an ungrouped
column still reads as one column, not a column with an empty strip above it.

Grouping is purely positional: two columns sharing the same `headerGroup`
label that AREN'T adjacent in the visible column order (some other column,
grouped or not, sits between them) produce two separate spanning cells with
the same label, not one merged cell — matches how the columns actually read
left-to-right, and avoids `<DataGrid>` silently reordering anything to make
non-adjacent same-label columns contiguous. Sort/filter/resize/pin all keep
working exactly as they do on any other column — `headerGroup` only changes
which row a column's header cell renders in, never which column it is.
`<DataGrid>` itself has no grouped/nested `ColumnDef` (unlike TanStack
Table's own `columns: [...]` nesting) — this is the one way to get a
spanning header, and it's rendering-only, not a real column hierarchy.

### `pinned` — sticky left/right columns

`BaseColumn.pinned?: "left" | "right"` sticks a column to the left or right
edge of `<DataGrid>`'s own scroll container (the table is wrapped in an
`overflow-x-auto` div specifically so this has somewhere to stick within,
instead of the whole page scrolling). Offsets stack: the Nth `pinned: "left"`
column (in column order) sits at the sum of every earlier left-pinned
column's `width`; `pinned: "right"` stacks the same way from the right, in
reverse column order. **Give a pinned column an explicit `width`** — without
one, offset math falls back to a fixed 150px per column, which usually
doesn't match its actual rendered width and throws off stacking for anything
pinned after it. The built-in expand/selection/row-actions columns always
render pinned to their edge regardless of any `pinned` you set on a data
column — a pinned data column's own offset math already reserves space for
whichever of those render before it (`leadingOffset`/`trailingOffset` in
`DataGrid.tsx`'s `pinnedOffsets`), so it lines up flush against them rather
than sticking at the very edge and scrolling over them. You still can't pin
a structural column itself to the opposite edge or interleave a pinned data
column between them — they're fixed to the outer edges. See
`packages/datagrid/demo/src/App.tsx`'s `PinnedColumnsDemo` for a working
example with one column pinned each side. Combines with `enableColumnResizing`
below — a pinned column's offset always tracks its *live* width (resized or
not), not just its declared `width`.

### `enableColumnResizing` — manual column resize

`DataGridProps.enableColumnResizing?: boolean` (default `false`) adds a drag
handle to every column's trailing header edge, backed by TanStack Table's own
`columnSizingFeature`/`columnResizingFeature` (both registered unconditionally
at module scope — harmless when unused, since `enableColumnResizing` is what
actually gates the handle and the resize interaction, not feature
registration). `columnResizeMode` (default `"onChange"`) controls whether a
column's width commits live while dragging or only once on release
(`"onEnd"`).

**Turning this on changes every column's sizing, not just resizable ones**:
once `enableColumnResizing` is true, every column gets a concrete pixel width
via `column.width` (or TanStack's own 150px default for a column that
doesn't set one) — trading "natural, content-driven column widths" for
"every column resizable." Leave it off (the default) for a grid that doesn't
need it.

Uncontrolled by default (`<DataGrid>` manages resize state internally); pass
`columnSizing`/`onColumnSizingChange` together (same convention as
`columnVisibility`) to persist/restore widths yourself, e.g. to `localStorage`
the same way `<ColumnSelector persistKey>` does for visibility.

**Table width under resizing (0.42.0).** Once every visible column has a
width (`column.width` or a `columnSizing` entry) and there's no row-actions
column, the `<table>` gets an explicit width (sum of columns + detail/
selection columns) instead of `w-full` — same rule as `<TreeDataGrid>`'s
`fixedTableWidth`. Before, `w-full table-fixed` spread spare container width
over every column, so a dragged edge didn't follow the pointer. Body cells
get `overflow-hidden text-ellipsis` while resizing is on.

**`usePersistedColumnSizing(persistKey, columns)`** (0.42.0,
`hooks/usePersistedColumnSizing.ts`) returns `{ columnSizing,
onColumnSizingChange, reset, isCustomized }` for either grid's controlled
props. It stores *overrides only* (`mergeSizing` drops a column dragged back
to its explicit `width` and keeps hidden columns' overrides; a column with no
`width` keeps its override at any size, else it would turn flexible mid-drag
and un-fix the table width), so a column the user
never touched keeps following its default in code. Storage lives under its
own namespace, `bmsui-datagrid:column-sizing:<key>` (`sizingStorageKeyFor`,
same reasoning as `orderStorageKeyFor`), and every read/write is in
try/catch. Ported from MDMApp's Taxonomy Manager (`columnWidths.ts`). Its
`resolveWidths`/`totalWidth` were not ported: the grid sizes its own table
now.

## `<ColumnSelector>` — column visibility, grouping, persistence

`packages/datagrid/src/column-selector/ColumnSelector.tsx` is a **controlled**
component (same pattern as the filter widgets: `visibility`/
`onVisibilityChange`, not internal state) rendered as a shadcn `Dialog`. It
is **not** rendered inside `<DataGrid>` automatically — wire it up yourself,
driven by the same state you pass to `<DataGrid>`:

```tsx
const [visibility, setVisibility] = useState<ColumnVisibility>({});

<ColumnSelector
  columns={columns}
  visibility={visibility}
  onVisibilityChange={setVisibility}
  persistKey="orders"   // optional — omit for no localStorage interaction at all
/>
<DataGrid
  columns={columns}
  columnVisibility={visibility}
  onColumnVisibilityChange={setVisibility}
  /* ...dataSource, getRowId, etc. */
/>
```

Notes for extending it:
- `ColumnVisibility` is `Record<string, boolean>` with a **missing key
  meaning visible** (matches TanStack's own `VisibilityState` convention,
  intentionally, so it can be handed straight to a raw TanStack table if a
  caller ever needs to).
- Groups lay out **left-to-right as side-by-side columns** inside the
  dialog (the ungrouped section, unlabeled, is always first), wrapping onto
  a new row rather than growing the dialog past `sm:max-w-2xl` — it stays a
  simple modal, not a sprawling panel, even with several groups.
- A named group's header is a **plain muted label** — no checkbox, no
  "All"/"None" links, no bulk-select affordance of any kind. Two earlier
  versions tried a tri-state checkbox directly in the header, then an
  "All"/"None" text-link pair next to the label; both were dropped at the
  user's request after seeing a screenshot ("pretty ugly," then "remove the
  links entirely, group headers should be plain labels only"). Toggling a
  whole group at once is no longer possible from the selector — only
  per-column checkboxes remain.
- It will not let the user hide the *last* visible column (see
  `canHideColumn` in `column-selector/visibility.ts`) — the per-column
  `Checkbox` disables itself rather than firing a change that would leave
  zero columns visible. `canHideGroup` (same file) still exists and is
  still exported/tested, but nothing in `ColumnSelector.tsx` itself calls it
  anymore now that there's no group-level action to guard.
- **Reset** (0.42.0): `defaultVisibility` makes a "Reset columns" button
  (`resetLabel`) appear; it restores the defaults, clears the persisted
  visibility entry and calls `onReset` (wire to
  `usePersistedColumnSizing().reset`). Disabled while `sameVisibility(columns,
  visibility, defaultVisibility)` and `isCustomized` is false.
- `persistKey`, if set, reads `localStorage["bmsui-datagrid:columns:" +
  persistKey]` once on mount (calling `onVisibilityChange` once, merged over
  whatever `visibility` was passed in) and writes on every subsequent
  user-driven change. Malformed/stale stored JSON is caught and ignored
  (falls back to the current `visibility` prop), never thrown.
- `<DataGrid>` only **reads** `columnVisibility` (filters which columns
  render); it never writes it. `onColumnVisibilityChange` exists on
  `DataGridProps` for API symmetry with `<ColumnSelector>`'s props, but
  `<DataGrid>` itself never calls it — the selector is what drives changes.
- `<ColumnSelector>` itself is grid-agnostic — it only ever operates on
  `ColumnDef<TRow>[]` + `ColumnVisibility`, the same types `<TreeDataGrid>`
  uses for its own `columns`/`columnVisibility` props, so one `<ColumnSelector>`
  instance works unmodified against either grid. `<TreeDataGrid>` reads
  `columnVisibility` the same read-only way `<DataGrid>` does — see that
  component's own section below. Note that hiding the column matching
  `treeColumnId` (or `columns[0]` when that's omitted) hides the indentation/
  expand-collapse chevron along with it, since those only ever attach to that
  one column's cell.
- **Drag-to-reorder** (v0.35.0, `columnOrder`/`onColumnOrderChange`, both
  optional and opt-in) — a consuming app (OneSales' Customers table) had its
  own bespoke drag-and-drop reorder UI bolted onto a hand-rolled column
  picker; migrating that app onto `<ColumnSelector>` needed the same
  capability here rather than dropping it. Give both props and every row
  grows a grip handle; give neither (the default) and rows render exactly as
  before, no drag affordance at all. A row's `group` is fixed `ColumnDef`
  metadata, not something a drag can reassign, so `handleDrop` rejects a drop
  onto a column in a different group outright (a no-op — `onColumnOrderChange`
  never fires) rather than merely trying to keep it visually contained: a
  cross-group move that touched the flat order would also change which
  column is first-seen within each group, which is what `groupColumns`
  itself uses to decide each *group section's* own display position — so an
  unguarded cross-group drop reshuffled entire group sections in the dialog,
  not just the one row (v0.35.1 fix; caught by code review, not shipped
  correctly in the original v0.35.0). Within-group sorting is achieved by
  sorting `columns` via `columnOrder` (see `ordering.ts`'s
  `applyColumnOrder`) *before* handing them to the existing `groupColumns`,
  rather than teaching `groupColumns` itself anything about order.
  `onColumnOrderChange` fires exactly once per (accepted) drop, with the
  complete new order already computed (`ordering.ts`'s `moveColumnBefore`,
  also exported) — a caller persists it however it likes, the same
  "controlled, we just emit the event" contract `onVisibilityChange` already
  has. `persistKey`, when set, additionally restores/writes column order to
  localStorage the same way it already does for visibility, but under a
  **separate top-level namespace** (`orderStorageKeyFor`,
  `bmsui-datagrid:column-order:<persistKey>` vs. visibility's
  `bmsui-datagrid:columns:<persistKey>`) — not just a `:order` suffix on the
  same namespace, which would let `persistKey="foo:order"` (visibility) and
  `persistKey="foo"` (order) collide on the identical key (v0.35.1 fix, also
  code review). Built on plain native HTML5 drag events
  (`draggable`/`onDragStart`/`onDragOver`/`onDrop`), not a new dependency —
  this is a small, mouse-only reorder list inside a dialog, not a use case
  that justifies pulling in a DnD library; no touch fallback yet (a real gap
  for tablet/phone use, follow up if it's ever asked for).
- **Column filters open as a modal on mobile** (0.45.0): below 768px
  (`(max-width: 767px)`, the datagrid's own `hooks/useMediaQuery.ts` — this
  package does not depend on `@bmsuisse/ui`) `HeaderCellContent` renders the
  funnel's widget in a `Dialog` instead of a `Popover` — a header-anchored
  popover is cramped and jumps around with the on-screen keyboard on a phone.
  Same trigger button (`data-state` highlight, `filter-trigger-<id>` testid),
  same first-text-input autofocus; the dialog is titled with
  `filterLabels.filterAriaLabel(header)` and ends in a "Done" close button
  (`filterLabels.filterDone`, testid `filter-done-<id>`). `filterDisplay: "row"`
  widgets bring their own popover and are unchanged.
- **Order drives the grids** (0.43.0, [#88](https://github.com/bmsuisse/bmsui/issues/88)):
  `<DataGrid>` and `<TreeDataGrid>` take `columnOrder?: string[]` and apply it
  in `useVisibleColumns` (`applyColumnOrder`, then the visibility filter), so
  the order a `<ColumnSelector>` emits can be fed straight back in — before,
  callers had to pre-sort `columns` themselves, and then Reset had no declared
  order to return to. Pass `columns` in their *declared* order. "Reset columns"
  now also calls `onColumnOrderChange` with that declared order and clears the
  persisted order key, and stays enabled while the order differs from it.
  `<TreeDataGrid>` keeps picking its tree column from `treeColumnId`, else
  `columns[0]` (declared, not displayed, order).
  A drop is a plain splice in the displayed order, unless that would shift a
  non-contiguous group's section position in the dialog — then only the dragged
  column's own group *slots* are permuted (`moveColumnWithinGroup`; found by
  code review).

## `<DataGrid>` — one component, two `DataSource` modes

`<DataGrid>` is TanStack Table v9 under the hood (migrated natively, not via
the deprecated `useLegacyTable` shim), but only uses its automatic core row
model — `DataGrid.tsx` registers an empty `tableFeatures({})` and builds
`getRowId`/header groups/cells from that alone, because `useGridState`
(below) and `processClientData.ts` already own all sorting/filtering/
pagination in both client and server modes; TanStack's sorted/filtered/
paginated row models are never registered. This is invisible to callers with
one exception: `DataGrid<TRow>`'s generic now requires `TRow extends
Record<string, any> | Array<any>` (TanStack v9's tightened `RowData`
constraint), needed to pass `TRow` through to TanStack's own generics
inside the component. In practice this never bites — any plain row object
type used with a grid already satisfies it — but it is a (harmless) change
to the public type signature versus v8's fully-unconstrained `TRow`.

```ts
type DataSource<TRow> =
  | { mode: "client"; data: TRow[] }
  | { mode: "server"; data: TRow[]; rowCount: number; loading?: boolean; onStateChange: (state: GridState) => void }
```

- **`"client"`**: hand it the full array. `<DataGrid>` filters (via
  `evaluateFilter`), multi-column sorts, and paginates in-memory itself —
  see `packages/datagrid/src/grid/processClientData.ts`. You do nothing
  else.
- **`"server"`**: `data` must already be exactly the current page,
  pre-filtered and pre-sorted by you. `<DataGrid>` calls `onStateChange`
  whenever sort/filter/page changes — **debounced ~300ms for filter
  changes** (typing), **immediately** for sort/page changes — and then just
  renders whatever `data`/`rowCount` you hand back on the next render. It
  **never** re-filters or re-sorts server-mode data itself; if your
  `onStateChange` handler doesn't actually apply the new `GridState` and
  refetch, nothing will change on screen. `e2e/server/main.py` +
  `packages/datagrid/demo/src/App.tsx` is a complete worked example of the
  server-mode contract end to end (fetch on every `GridState` change, feed
  `rows`/`rowCount`/`loading` back in).

By default `<DataGrid>` fully owns its `GridState` after mount — `initialState`
only seeds it once. To push a *new* state in from outside afterward
(restoring a saved filter, a "clear all filters" button, syncing from a URL
that changed) without remounting `<DataGrid>` (e.g. via a changing `key`),
pass `gridState`: whenever it changes identity, internal state is overwritten
to match. In server mode this is naturally symmetric with `onStateChange` —
mirror every `onStateChange` call into your own state, and pass that same
state back in as `gridState`, giving you a fully two-way-controlled grid.
Pushing a new `gridState` also cancels any pending ~300ms-debounced filter
notify, so a filter edit made just before the push can't have its own stale
notify fire afterward and resurrect what the push just overwrote (the same
protection sort/page changes already had against each other — this closes
the gap for `gridState` too).

Two footguns: pass the *same* state value you're tracking, not a fresh
object literal recreated every render (that re-triggers the resync every
render); and — like a controlled `<input>` — decide once whether a given
`<DataGrid>` is `gridState`-controlled or not and stay there for its whole
lifetime. Toggling `gridState` to `undefined` later doesn't hand control
back, it just stops resyncing.

`evaluateFilter` (client mode's engine) is meant to have **identical**
operator semantics to `sql.py`/`meili.py` (server mode's usual engines) —
same inclusive-`between`, same case-sensitivity default, same null handling
— so that switching a grid from `"client"` to `"server"` (or vice versa)
never changes which rows a given `GridState` matches. `evaluate.ts`'s own
module docstring spells out the exact semantics; `sql.py`/`meili.py`'s test
files were written to mirror the same case list. If you change one, check
the others.

### `error` / `onRetry` / `statusLabels` — loading and error states (#78)

`<DataGrid>` and `<TreeDataGrid>` take `error` (`string | Error | {title,message,details}`),
`onRetry` and `statusLabels` (`loading`, `noResults`, `errorTitle`, `retry`, `showDetails`,
`nodeLoadFailed`). First load with no rows = skeleton rows (not "No results."); refetch
with rows = thin `datagrid-loading-overlay` bar, rows dimmed and still interactive;
`error` with no rows = block error state with Retry (never "No results."); `error` with
stale rows = rows stay under a slim banner. `NumberHistogramFilter`'s `loadValues`
rejection shows `filterLabels.loadFailed` + `retry` instead of an empty histogram. The
datagrid package does not depend on `@bmsuisse/ui`, so these are small local copies
(`src/components/status.tsx`) with the same `ErrorInput` shape — keep the two in sync when
changing either. Error text uses `text-red-700 dark:text-red-300` (like `AlertBox`), not `text-destructive`,
which fails WCAG AA as small text. The loading/error/empty block sits in a `sticky left-4 w-[calc(var(--dg-viewport-w,100%_+_2rem)_-_2rem)]` wrapper inside the colSpan cell (`--dg-viewport-w` comes from `useViewportWidthVar`, set only while the table overflows its scroll container, fallback 100%; `container-type: inline-size` was dropped because it collapsed the grid in inline-block / w-fit / unsized flex parents), so it stays within the visible width on a grid wider than its container (0.43.1).

### `renderDetail` — expand a row to show more, without `<TreeDataGrid>`

`DataGridProps.renderDetail?: (row: TRow) => ReactNode` adds an expand/
collapse chevron in a dedicated leftmost column; expanding a row renders
`renderDetail(row)`'s result directly below it, in its own full-width `<tr>`.
Omitting the prop disables the feature entirely — no chevron column renders
at all, matching `rowActions`/`headerActions`'s own all-or-nothing opt-in
style. Multiple rows can be expanded at once; there's no single-row
constraint.

This is for a flat row's own extra detail (a KPI panel, line items, an
inline mini-form) — not for hierarchical parent/child data, which is what
`<TreeDataGrid>` (below) is for instead. Ported from (a much simplified
version of) a hand-rolled pattern already used for a consuming app's customer list page:
that version re-measures row heights and auto-scrolls on every expand/
collapse (needed because it's virtualized — see `virtualize` next — and only
allows one row expanded at a time. `<DataGrid>`'s own version needs none of
that bookkeeping outside a virtualized grid; combined with `virtualize`, only
the row's own height is dynamically re-measured, not the expanded detail
panel's (see `virtualize`'s own doc for the exact tradeoff).

```tsx
<DataGrid
  columns={columns}
  dataSource={dataSource}
  getRowId={(row) => row.id}
  renderDetail={(row) => <OrderLineItems orderId={row.id} />}
/>
```

### `getRowProps` — a whole-row click target, or a caller's own `data-*`

`DataGridProps.getRowProps?: (row: TRow) => Record<string, unknown>` spreads
whatever it returns onto that row's own `<tr>` — `onClick` (making the whole
row a click target, e.g. row-click-to-navigate; `rowActions` is a kebab
menu, not this), `className`, or a caller-specific `data-testid`/`data-*` an
existing test suite already depends on. Applied *after* `<DataGrid>`'s own
`data-testid`/`data-index`/`ref`, so those always survive even if this
returns colliding keys.

```tsx
<DataGrid
  columns={columns}
  dataSource={dataSource}
  getRowId={(row) => row.id}
  getRowProps={(row) => ({
    onClick: () => navigate(`/orders/${row.id}`),
    className: "cursor-pointer",
    "data-order-status": row.status,
  })}
/>
```

Since 0.42.0 the caller's `className` comes *after* the zebra stripe in the
row's `cn()`, so a caller's `bg-*` wins on odd rows too (before, twMerge
dropped it there — MDMApp's "selection only showed on every other row").
Same in `<TreeDataGrid>`. A pinned or structural cell (selection, expand,
row actions) still paints its own opaque background over the row's.

### `activeRowId` / `onActiveRowChange` — the highlighted row (0.42.0)

Both grids. Independent of checkbox selection: one "active" row, e.g. the
one a side panel shows. `lib/activeRow.ts`'s `activeRowProps` adds
`aria-selected`, `data-active` and the `ACTIVE_ROW_CLASS` wash (after the
zebra and the caller's class). With `onActiveRowChange` the row also gets
`tabIndex=0`; a click toggles it unless it landed inside an inner control
(`closest("button, a, input, …, [tabindex]")` that isn't the row itself — so
inline-editing cells and the selection checkbox keep their own clicks), and
Enter/Space only count when `event.target === event.currentTarget` (ported
from MDMApp's `selectedRow.ts`). A caller's `getRowProps` `onClick`/
`onKeyDown` still run first; `preventDefault()` there skips the toggle.

### `cellClassName` / `headerClassName` — per-column classes (0.42.0)

`BaseColumn.cellClassName` goes on every body cell of the column and on its
group-summary and totals cells; `headerClassName` on its header cell. Both
are merged *last* via `cn()`, so a `bg-*` tint wins over zebra/pinned
backgrounds. Replaces MDMApp's `:nth-child` column-tint CSS. Both grids.

### `selectedIds` — controlled row selection

By default `<DataGrid>` owns selection internally, exposed only via
`headerActions`' `ctx.selectedRows` closure — fine for a "Bulk actions" menu
rendered inside the grid itself, useless for a caller that wants to build
its *own* toolbar elsewhere on the page (a bulk-export button, a "N
selected" count next to a search box). Pass `selectedIds`/
`onSelectedIdsChange` together to take over: `<DataGrid>` reads selection
from the prop instead of its own state, and calls `onSelectedIdsChange`
instead of updating internally.

```tsx
const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

<span>{selectedIds.size} selected</span>
<button onClick={() => exportRows([...selectedIds])}>Export</button>
<DataGrid
  columns={columns}
  dataSource={dataSource}
  getRowId={(row) => row.id}
  selectedIds={selectedIds}
  onSelectedIdsChange={setSelectedIds}
/>
```

The checkbox column itself renders whenever `selectedIds` is controlled —
unlike the default (internal-state) case, it does **not** need
`headerActions` too. `headerActions`' own "{N} selected" + bulk-actions bar
stays gated on `headerActions` specifically, so a controlled-selection
caller building its own toolbar (like the example above) doesn't get a
second, redundant one from `<DataGrid>` itself.

### `selectionMode="single"` — radio selection

`selectionMode` defaults to `"multiple"` (checkbox per row + select-all). `"single"`
swaps in a radio per row, leaves the header cell empty, and shows the selection
column even with no `selectedIds`/`headerActions`. Selection still flows through
`selectedIds`/`onSelectedIdsChange`, holding at most one id; choosing another row
replaces it, and clicking the selected radio again keeps it (a radio can't clear).
`<TreeDataGrid>` doesn't have this prop.

### `maxHeight` — a scrolling grid without `virtualize`

`maxHeight` (px number or any CSS length, e.g. `"65vh"`) caps the grid's scroll
container so a long table scrolls inside it with the header still sticky, without
opting into virtualization. When `virtualize` is active it is ignored in favour of
`virtualize.maxBodyHeight`. Omit it and the grid grows with its rows.

### `virtualize` — row virtualization + infinite scroll

`DataGridProps.virtualize?: DataGridVirtualizeOptions` turns on
`@tanstack/react-virtual` windowing once the row count crosses `threshold`
(default 100) — the same padding-row technique `<TreeDataGrid>` already uses
(a scroll container with `overflow-y-auto`/`maxHeight`, spacer `<tr>`s before
and after the rendered window). Omit it entirely for a plain, fully-rendered
`<table>` — most grids never need this.

```tsx
<DataGrid
  columns={columns}
  dataSource={{ mode: "server", data: items, rowCount, onStateChange }}
  getRowId={(row) => row.id}
  virtualize={{
    maxBodyHeight: 480,
    onEndReached: () => fetchNextPage(),
    hasMore: hasNextPage,
  }}
/>
```

- **`onEndReached`** is the infinite-scroll hook: it fires once when scrolling
  reaches the last currently-loaded row (not repeatedly, and not again for
  the same `data` length — only once `data` actually grows does another
  scroll-to-end re-fire it). `<DataGrid>` doesn't own pagination state in
  this mode — fetch more and grow `dataSource.data` yourself, exactly the
  pattern (`fetchNextPage`/`hasNextPage` from an infinite/paged query) in
  consuming apps this was built to replace. Works with both
  `"client"` and `"server"` `DataSource`, since it's purely about
  *rendering*, not fetching — though **prefer `"server"` mode for an
  infinite-scroll grid**: `"client"` mode still paginates via
  `GridState.pageSize`, capping what actually renders to one page regardless
  of how many rows `data` holds.
- **The Previous/Next pagination footer still renders** even with
  `virtualize` on — infinite-scroll and page-based navigation are competing
  UX patterns, and `<DataGrid>` doesn't hide one for the other. For a purely
  infinite-scroll grid, expect it to sit there decoratively (or simply never
  call `setPage`/pass a paging UI of your own), or set `showPagination: false`
  to drop the built-in footer entirely and render your own pagination UI
  instead (e.g. one with specific `data-testid`s an existing test suite
  already depends on).
- **Combined with `renderDetail`**: each row (and its detail panel, when
  expanded) gets its own `<tbody>` — a `<table>` can hold more than one, and
  a `<tbody>`'s own bounding rect already reflects the combined height of
  every `<tr>` inside it. `virtualizer.measureElement` is attached to that
  `<tbody>`, not the row's own `<tr>`, so expanding/collapsing a row is
  measured correctly (unlike `<TreeDataGrid>`, which has no detail panels
  and still measures its own `<tr>` directly).
- The demo (`packages/datagrid/demo/src/App.tsx`'s `VirtualizedScrollDemo`)
  only exercises plain virtualization now — a fixed 5,000-row "server"-mode
  dataset, no `onEndReached` — after a screenshot review found the earlier
  incremental-load demo confusing (its Previous/Next footer looked
  interactive but its `onStateChange` was a no-op). For a worked
  `onEndReached` example, see `DataGrid.test.tsx`'s "calls onEndReached once
  scrolling reaches the last currently-loaded row" test instead.

### `groupBy` — single-level row grouping

`DataGridProps.groupBy?: (row: TRow) => string` buckets the grid's
already-filtered/sorted/paginated `rows` into groups, rendering one
full-width, `colSpan`'d, collapsible group-header row before each bucket's
own rows — in first-seen bucket order, never re-sorted (the caller's own
sort already determines which key appears first). Single level only: no
nested grouping, no built-in aggregate/summary calculation — a caller
wanting a subtotal computes it themselves in `renderGroupHeader` off that
bucket's own row array.

```tsx
<DataGrid
  columns={columns}
  dataSource={{ mode: "client", data: approvals }}
  getRowId={(row) => row.id}
  groupBy={(row) => row.customerName}
  renderGroupHeader={(key, rows) => `${key} (${rows.length} pending)`}
/>
```

`renderGroupHeader` defaults to `` `${key} (${rows.length})` `` when
omitted. `defaultGroupsExpanded` (default `true`) sets a newly-seen group's
initial state; pass `expandedGroups`/`onExpandedGroupsChange` together
(same controlled/uncontrolled convention as `columnSizing`) to persist or
drive collapse state yourself.

Operates on whatever `rows` already resolved to — i.e. the current page, if
paginated — with no special-casing to keep one group's full membership
together across pages; pair with a large `pageSize`/`showPagination: false`
if that matters for a given grid.

**Composes with `virtualize`.** `<DataGrid>` flattens group-header rows and
(only while a bucket is expanded) its member rows into one virtualizable
list — `flatItems` in `DataGrid.tsx` — the same technique `<TreeDataGrid>`
uses for its own flattened tree, so a large grouped dataset windows the same
way an ungrouped one does; a collapsed bucket contributes only its own
header entry, nothing for its hidden members. `renderRow`/the new
`renderGroupHeaderTbody` both take an explicit `dataIndex` (this item's
position within `flatItems`, NOT a table row's own `row.index`) for
`@tanstack/react-virtual`'s `measureElement` to key off via `data-index` —
get this wrong and the virtualizer silently stops recording real measured
heights for every row past the first mismatch (see `<TreeDataGrid>`'s own
`data-index` doc for the exact failure mode).

Two things stay keyed off `tableRows.length` (the real, ungrouped row count)
rather than `flatItems.length` (which also counts synthetic header entries,
and shifts on a pure expand/collapse with no data change), specifically so
`groupBy` doesn't change either one's contract: `shouldVirtualize`'s own
`virtualize.threshold` check — a grouped grid's headers never push it over a
threshold its actual row count didn't cross — and `virtualize.onEndReached`'s
dedup guard, which would otherwise re-fire from a bare collapse click while
already scrolled to the bottom, with no new data having loaded at all.
`flatItems` itself is also only actually built while `shouldVirtualize` is
true — neither the plain ungrouped path nor `renderGroupedBucket`'s own
non-virtualized grouped path ever reads it, so there's nothing to gain by
flattening (and re-deriving every bucket's row array, work
`renderGroupedBucket` already does on its own) on every render of a grid
that isn't windowing at all.

See "Known limitations" below for the two gaps this doesn't close: `zebra`
striping grouped rows unevenly (pre-existing, not introduced by composing
with `virtualize`), and a sticky header pinned deep inside a very large
single bucket.

### `ColumnDef.summary` / `showTotals` — per-column, per-group + grand-total aggregation

`ColumnDef.summary?: (rows: TRow[]) => ReactNode` is the one extension point
for "the caller wants an aggregate value under a specific column" — a sum, a
count, an average, a literal label, whatever `rows.reduce`/`.length`/a plain
string computes. The same function feeds two independent, opt-in rows:

- **A per-group summary row**, computed off just that bucket's own rows, once
  at least one visible column sets `summary` AND `groupBy` is also set. It
  renders directly under a group's label row — non-sticky (it scrolls away
  with that group's own members, unlike the label row above it) and shown
  regardless of whether the group is expanded or collapsed, since a
  collapsed group's subtotal is often the entire reason to collapse it.
- **A grand-total `<tfoot>`** (`DataGridProps.showTotals?: boolean` /
  `TreeDataGridProps.showTotals?: boolean`), computed off every
  currently-rendered row, once `showTotals` is true AND at least one visible
  column sets `summary`. Sticky to the BOTTOM of the scroll container
  (`bottom-0`), mirroring the header's own `top-0` stickiness, so it stays
  visible while scrolling a tall grid instead of requiring a scroll all the
  way down.

Neither feature does any calculation itself, by design (same "no built-in
aggregate calculation" stance `groupBy` alone always had) — a column with no
`summary` renders a blank cell in both rows, and a grid with `showTotals`
true but no column opting in renders no `<tfoot>` at all. `showTotals`'s row
calls `summary` with EVERY currently-rendered row, which can be empty (e.g. a
filter narrows the page to zero rows) — seed a `.reduce()` (`, 0`) rather than
assuming at least one row; a per-group summary row never has this problem
(a bucket only exists because a row produced its key).

```tsx
<DataGrid
  columns={[
    { id: "customer", type: "string", header: "Customer", accessorKey: "customer" },
    {
      id: "amount",
      type: "currency",
      header: "Amount",
      accessorKey: "amount",
      summary: (rows) => rows.reduce((sum, row) => sum + row.amount, 0),
    },
  ]}
  dataSource={{ mode: "client", data: orders }}
  getRowId={(row) => row.id}
  groupBy={(row) => row.customer}
  showTotals
/>
```

`<TreeDataGrid>`'s own version of both rows summarizes `data` (the root-level
rows) — for the per-group row, a bucket's own root rows (`bucket.roots`), NOT
the flattened tree — since a parent's own value usually already reflects its
children's (summing every flattened row would typically double-count). Same
`summary` function, same "single level, roots only" scope `groupBy` itself
already has for `<TreeDataGrid>`.

Both rows reuse each grid's existing per-column cell machinery
(`bodyCellPropsByColumn` in `DataGrid.tsx` for pinning/resizing;
`bodyTdClassByColumn` in `TreeDataGrid.tsx`) rather than recomputing column
styling — the leading detail/selection and trailing row-actions columns get
one blank filler cell each instead, since there's no per-row
checkbox/expand affordance to show in a summary row (see "Known limitations"
below for the one gap this leaves: those fillers aren't independently
sticky-left/right pinned themselves).

### `editable` / `editing` — inline cell editing, accumulate-then-save

`BaseColumn.editable?: boolean | ((row: TRow) => boolean)` turns a column's
cells into interactive editors instead of static `cell`/`defaultFormat`
output; `DataGridProps.editing?: EditingOptions<TRow>` turns on the workflow
that goes with it. The two are independent switches — a column with
`editable` set but no `editing` prop on `<DataGrid>` just renders as static
text, same as if `editable` were never set (mirrors `sortable`/`filterable`'s
own opt-in-per-column, gate-defaults-shut convention).

Everything in this section applies equally to `<TreeDataGrid>`'s own
`editing` prop (same `EditingOptions<TRow>` type, same per-cell contract) —
see that component's own section below for the handful of things that
differ (testid prefix, no `ctxRef` indirection needed). The whole state
machine — pending edits, validation errors, which row is active, autofocus
targeting, the Save/Discard commit logic — lives in ONE place,
`packages/datagrid/src/edit/editingState.ts`'s `useEditingState` hook, used
by both grids; the per-cell render decision (editor vs. static, click-to-
activate, Escape-to-revert) lives in `edit/renderEditableCell.tsx`, and the
Save/Discard bar UI in `edit/EditingBar.tsx`. Extracted this way specifically
so `<TreeDataGrid>` could reuse the same, already-bug-fixed logic rather than
risking a second, subtly-different copy — see "Implementation footgun" below
for why that would have been easy to get wrong twice.

```tsx
<DataGrid
  columns={columns}
  dataSource={{ mode: "client", data: tasks }}
  getRowId={(row) => row.id}
  editing={{
    onSave: async (edits) => {
      await api.updateTasks(edits);
      setTasks((prev) => prev.map((t) => {
        const edit = edits.find((e) => e.rowId === t.id);
        return edit ? { ...t, ...edit.values } : t;
      }));
    },
  }}
/>
```

Edits **accumulate locally** — never written back onto the caller's `data`,
never sent anywhere — until the user clicks Save in a bar `<DataGrid>`
renders above the grid once at least one pending edit exists. This is
accumulate-then-save, not per-cell autosave: there's no partial commit, no
undo history, only Save (all pending edits) or Discard (all of them).

**Click-to-activate a whole row, not always-on inputs — at most ONE row
active at a time.** An editable column's cell stays static text (wrapped in
a clickable/keyboard-focusable `<span data-testid="cell-${rowId}-${column.
id}">`) until activated — clicking it, or pressing Enter/Space on it, turns
EVERY editable column in that same row into its editor at once, with focus
landing on the specific cell that triggered activation (see `autoFocus`
below). Activating a row deactivates whatever row was active before it —
edits happen row by row, not several rows' worth of open editors at once
(a deliberate change from an earlier multi-row-active version of this
feature). `EditingCellContext.activeRowId` (`string | null`,
`<DataGrid>`'s own internal state) is deliberately separate from
`pendingEdits`: a row can be active (clicked into) with zero actual changes
yet, and Save only clears `activeRowId` if the active row was actually part
of what got saved — a row a caller clicked into but never edited stays
active, since there's nothing wrong with it.

**Switching rows does NOT discard the row you switch away from — it stays
pending, just no longer shown as an editor.** `pendingEdits` still spans
every row the user has touched this session, exactly as before; only the
*display* of which row currently shows editors is now single-valued. This
means a deactivated row's own cells must still show whatever's actually
pending on them, not the row's stale original data —
`renderEditableCell` resolves `pendingRow?.values.get(column.id) ??
rawValue` ONCE per editable cell and reuses that resolved value for both
the active editor AND the static (deactivated) rendering path; using the
raw value directly in the static branch (an earlier bug, fixed together
with the single-row change) would have made a just-edited-then-switched-
away-from row look reverted even though its edit was still fully pending
and would still be included in Save.

**Default editors, by `column.type`** — same "every type gets a working
default for free" pattern the filter widgets use, in
`packages/datagrid/src/edit/registry.tsx`'s `renderDefaultEditWidget`:

| `type` | default editor | emits |
|---|---|---|
| `string` | text input | `string` |
| `number` / `currency` | number input | `number`, or `null` when emptied |
| `boolean` | checkbox | `boolean` |
| `enum` | single-value select over `column.options` | the selected option's `value` |
| `date` / `datetime` | native `<input type="date">`/`"datetime-local"` | a `Date` (via `parseISO`, not the bare `new Date(...)` constructor — same UTC-midnight fix `format.ts`'s `toDate`/`DateRangeFilter`'s `parseBound` already apply), or `null` when emptied |

`column.renderEditCell?: (value, row, onChange, error, autoFocus) =>
ReactNode` overrides the default for one column, the same pattern
`renderFilter` overrides a filter widget — `autoFocus` is `true` for exactly
the one cell whose click activated the row; every built-in editor forwards
it straight to its control's native `autoFocus` prop. `column.validateEdit?:
(value, row) => string | undefined` returns a message that blocks Save
(shown under the cell, the whole Save button disabled) until fixed or
reverted — runs on every change, not just on Save.

**`EditedRow<TRow>`** (`packages/datagrid/src/edit/types.ts`) is what
`editing.onSave` receives: `{ rowId, row, values }`, where `values` is
`Record<string, unknown>` keyed by column id — changed columns only, **not**
a patched `TRow`. Keyed by column id rather than patching `TRow` directly
because an `accessorFn` column has no single field of `TRow` an edit could
write back onto; an `accessorKey` column's obvious field works the same way
either way. `row` is the row as it looked when its *first* still-pending
edit on it was made this session — not necessarily its current on-screen
data if a background refetch changed it since (documented limitation, not
handled).

**Reject to keep edits, resolve to clear them** — `<DataGrid>` keeps its
pending-edit state exactly as it was until `onSave` settles: throwing/
rejecting leaves every pending edit in place (the caller's own save request
failed; show your own error UI, `<DataGrid>` surfaces nothing of its own for
that case) rather than losing the user's in-progress work. Resolving (or
just returning) clears every pending edit that was included in that call.

`saveLabel`/`discardLabel` are a plain string (rendered as-is, no `{count}`
placeholder substitution) or a `(changedRowCount) => ReactNode` function for a
count-aware label. They default to the built-in "Save N change(s)" / "Discard"
of the grid's `locale`, and win over it.

**Implementation footgun worth knowing before touching `<DataGrid>`'s
editing wiring**: `toTanstackColumns`'s `cell` closures (in `grid/
DataGrid.tsx`) must NOT close over `pendingEdits`/`editErrors` directly.
`flexRender` renders `columnDef.cell` as a component (its effective "type"
for React's reconciliation, not just a value) — a `cell` function recreated
on every `pendingEdits` change (i.e. on every keystroke in any editor, if it
were a `tanstackColumns` dependency) gets a new identity each time, so React
sees a changed component type at the same tree position and remounts the
ENTIRE table body under it, silently dropping focus out from under the very
input the user is typing into. Fixed via `useEditingState`'s `ctxRef` (a
`useRef`, reassigned every render as a plain statement, not in an effect):
`tanstackColumns`'s memo depends only on `visibleColumns`, exactly as it did
before editing existed, while each column's stable `cell` closure (which
just calls `renderEditableCell(column, row, value, ctxRef.current)`) reads
`ctxRef.current` fresh at actual render time. `<TreeDataGrid>` has no such
memoized column-def layer — it maps rows to `<tr>`s directly on every
render, not through TanStack Table — so it reads `useEditingState`'s plain
`ctx` value instead; this footgun is specific to `<DataGrid>`'s own
TanStack integration, not to `renderEditableCell` itself. Caught by
`tests/grid/DataGridEditing.test.tsx`, which does real multi-character
`userEvent.type()` typing (not single atomic `fireEvent.change` calls)
specifically because that's what surfaces this class of remount bug — a
test using only single-shot value-replacement wouldn't have caught it.

**Per-cell `data-testid`s are `edit-${rowId}-${column.id}`, not
`edit-${column.id}`** — unlike a filter widget (one instance per column,
ever, in the header), an edit widget renders once per (row, column) pair;
a column-id-only testid collides the moment a grid has more than one row.
`EditWidgetProps.rowId` exists purely to build this. A not-yet-activated
cell's own static wrapper gets `cell-${rowId}-${column.id}` (a different
prefix, same reasoning) — that's the one to click in a test to activate a
row before the `edit-*` testids exist at all.

**Escape reverts one cell, not the row** — a plain `onKeyDown` on a `<div>`
wrapping whatever the editor rendered (`edit/renderEditableCell.tsx`, right
after the `renderEditCell`/`renderDefaultEditWidget` call), calling
`ctx.onEdit` with `getColumnValue(column, row)` (the true original, not
"whatever it was before this keystroke session" — no per-focus
snapshotting, a deliberate scope cut). Relies on the key event bubbling up
from whatever native control the editor renders, so it works for every
built-in editor and any custom `renderEditCell` without each one needing
its own handler. The row stays active; sibling cells' own pending edits are
untouched. See "Escape must check real DOM containment" below for a real
bug in this exact handler an agent review caught.

**`autoFocusTarget` is a one-shot flag, consumed and cleared in a
`useEffect`** (`edit/editingState.ts`, right after `activateRow`'s
definition) — NOT redundant with native `autoFocus` only firing on a DOM
node's *initial* mount. Under `virtualize`, a row's DOM can unmount
(scrolled out of the windowed range) and later remount (scrolled back in);
without clearing `autoFocusTarget` after its first use, that later remount
is ALSO an "initial mount" as far as the DOM is concerned, silently
stealing focus back to a cell the user scrolled away from. Found by an
agent review comparing this implementation against AG Grid/MUI/Handsontable
conventions — flagged as a real, unverified-by-test risk (jsdom can't
easily simulate a real virtualizer scroll/remount cycle; the fix is
verified by reasoning about React's `autoFocus` semantics, not by a
regression test) rather than something caught by the existing test suite.

**Every built-in editor wires `aria-describedby` to its own error text's
`id`** (`edit/widget-types.ts`'s exported `editErrorId(rowId, columnId)`
helper), not just `aria-invalid` — a screen reader announcing "invalid" with
no indication of *why* is not enough on its own. The Save/Discard bar's
message span is `aria-live="polite"`, since nothing in it is ever focused
when it appears/changes, and the blocked-Save message names the affected row
ids (bounded to 3, then "and N more") via `describeErrorRows` rather than a
bare "fix the errors." The error `<span>` itself is one shared
`EditFieldError` component (`edit/EditFieldError.tsx`), not five copies of
the same markup — found duplicated near-verbatim across all 5 editors by a
review agent; `BooleanEditor`'s wrapping `<div>` dropped its own `gap-0.5`
when it switched to the shared component, since `EditFieldError`'s `mt-0.5`
already provides the same 2px spacing (both would have doubled it).

**`handleSaveEdits` clears only what it actually saved, not the whole
`pendingEdits`/`editErrors` maps** — a real bug an agent review caught:
nothing disables a row's inputs while `editing.onSave` is in flight
(`editing.saving` only disables the Save/Discard *buttons*, and only if the
caller sets it), so a user can keep typing into the active row, or activate
and edit a different one, during the `await`. The original code did
`setPendingEdits(new Map())` unconditionally once `onSave` resolved,
silently discarding any edit made in that window even though it was never
part of what got sent. The fix snapshots `pendingEdits` before the `await`,
then after it resolves removes only the exact `(rowId, columnId)` entries
that are STILL EQUAL to that snapshot (via `editValuesEqual`) — an entry
changed again during the await survives, and `activeRowId` only clears if
the active row has nothing left pending on it afterward. Covered by
`DataGridEditing.test.tsx`'s "keeps an edit made while Save is still in
flight" test, using a manually-resolved `Promise` to control the race
deterministically rather than relying on real timing.

**Escape must check real DOM containment, not just `stopPropagation`** —
another bug the same review caught: the default `EnumEditor`'s Radix
`<Select>` (or any custom `renderEditCell` popover/dropdown) is a REACT
descendant of the wrapping `<div>` that owns the Escape handler, so its
synthetic events still bubble up to it, even though the dropdown's actual
DOM node lives in a portal outside that `<div>`. Radix's own
dismiss-on-Escape handling (`@radix-ui/react-dismissable-layer`) calls
`preventDefault()` but never `stopPropagation()`, so pressing Escape just to
close an open dropdown would otherwise ALSO revert the cell. Fixed with
`event.currentTarget.contains(event.target as Node)` — true DOM containment,
which stays false for a portaled descendant regardless of React-tree
bubbling. Covered by `DataGridEditing.test.tsx`'s "Escape closes an open
enum dropdown without reverting" test.

**`DateEditor` formats `"datetime"` values with seconds
(`yyyy-MM-dd'T'HH:mm:ss`) and sets the input's `step={1}`** — a third bug
from the same review: the original `yyyy-MM-dd'T'HH:mm` format (no seconds)
meant editing a datetime cell AT ALL — even just its date portion — silently
truncated any non-zero seconds the underlying value had, since the native
input's own value string (built without seconds) is what `onChange`
reconstructs the edited `Date` from. Milliseconds are still dropped — a
documented scope cut, not fixed. Covered by `DataGridEditing.test.tsx`'s
"preserves seconds when editing a datetime column" test.

**`NumberEditor` keeps local `text` state instead of deriving its input's
`value` straight from the (parsed) `value` prop** — a later review flagged
this as the exact same class of footgun `NumberComparisonFilter` already
guards against (see that component's own doc): a native `type="number"`
input's `.value` getter can read back without a just-typed trailing decimal
point or leading minus sign mid-keystroke, even though the field still
visually shows it — empirically confirmed via a real-Chromium Playwright
check (`.value` after typing "12." read back as "12", after a lone "-" as
""), though in that same check both the old and new code still ended up at
the correct final value once typing finished, so this wasn't reproduced as
an actual user-visible loss in this Chromium build specifically. Fixed
anyway, matching `NumberComparisonFilter`'s established `lastEmittedRef` +
resync-on-external-change pattern, since it's strictly more robust and
removes the theoretical risk rather than relying on this build's behavior
holding. Covered by `DataGridEditing.test.tsx`'s "keeps a decimal point
visible while typing it" test (which does NOT reproduce the failure in
jsdom either — included as a logic/regression check for the fix itself,
not as proof the original bug was real).

**Shared with `<TreeDataGrid>`** — see that component's own `editing`
paragraph below for the small handful of things that differ (testid
prefix, no `ctxRef` indirection needed there).

## `<TreeDataGrid>` — lazy-loading tree grid

Generalizes a consuming app's contract tree list component (1343 lines,
entirely bespoke, no shared abstraction) into a reusable component in
`packages/datagrid/src/tree/`, reusing the same `ColumnDef<TRow>` system
`<DataGrid>` uses rather than a
second column-definition system. Without `gridState` it has no sorting or
filtering, matching `ContractTreelist` (hierarchy order from the backend).

- **Matrix layout (0.48.0), all opt-in props, nothing changes without them.**
  `ColumnDef.headerGroup` now renders in `<TreeDataGrid>` too (shared
  `grid/headerRuns.ts`, same positional runs as `<DataGrid>`): a
  `data-testid="header-group-row"` above the leaf row, ungrouped columns
  (and the selection / row-actions cells) `rowSpan={2}`, both rows sticky; the
  second row's `top` is the measured first row (`hooks/useBottomOffset.ts`, fractional
  on purpose). `totals` (a pre-computed row, rendered with every column's own
  `cell`) + `totalsPosition` (`"bottom"` default, a `<tfoot>` pinned like
  `showTotals`, which it replaces; `"top"` a last `<thead>` row pinned under the
  header, so it needs no scroll padding) + `totalsRowProps` (spread on the
  `<tr>`; default `data-testid="totals-row"`). `getRowProps` gets a 4th argument
  `{ expanded, hasChildren }`; `tableProps` is spread on the `<table>`;
  `apiRef` (`TreeDataGridApi.scrollToIndex`) scrolls an undrawn virtualized row
  into view; `cellPadding="compact"` (`px-2 py-0.5`); `filterTriggerTestId`
  renames the funnel's test id. A pinned cell draws its separator as an inset
  `box-shadow`, not a `border`: with `border-collapse` the cell background stops short
  of its border and scrolling rows show through it. Demo: `demo/?matrix`.
- **Sort + filter (0.42.0), opt-in and fully controlled.** Pass
  `gridState` (`Pick<GridState, "filter" | "sort">`) **and**
  `onGridStateChange`; then `sortable`/`filterable` columns render the same
  header controls as `<DataGrid>` — both grids share
  `grid/HeaderCellContent.tsx` (sort button / plain label + funnel popover, a modal below 768px;
  the `<th>` stays per grid) and the pure `withColumnFilter`/
  `withToggledSort` helpers from `useGridState.ts`. The grid runs
  `tree/filterSortTree.ts` (ported from MDMApp's `treeView.ts`): a node
  stays when it matches every filter or has a kept descendant (a node that
  matches itself but has no matching children keeps *all* its children,
  closed, so its chevron never expands to nothing); nodes kept
  for a descendant come back in `expandedIds` and are merged open over
  `expanded`; siblings are sorted at every level. Values go through
  `getColumnValue` into a projected record, so `accessorFn` columns work and
  operators match client mode exactly (`evaluateFilter`/`processClientData`).
  A forced-open node the user collapses is tracked in local state keyed by
  the filter's JSON, so it stays collapsed until the filter changes (without
  this, `toggleExpand` would flip `expanded` underneath a forced `true` and
  nothing would visibly happen). **Only loaded nodes** are searched — a lazy
  node never expanded can't reveal a match. `filterDisplay: "row"` isn't
  supported in the tree; such columns use the header popover. Shift-click
  only adds a sort level with `enableMultiSort` (same as `<DataGrid>`). The
  accessors (`getRowId`/`getChildren`/`columns`) are read through a ref, so
  inline lambdas don't re-run the whole-tree filter every render. Also gained a
  `filterLabels` prop (same as `<DataGrid>`'s). `OrgTreeDemo` in the demo
  uses it.

- **Accessor-based node shape**, not a required field shape on `TRow`
  (matches `<DataGrid>`'s `getRowId` convention): `getRowId`, `getChildren`
  (already-loaded children, if any), and an optional `hasChildren` — kept
  independent of `getChildren` on purpose, mirroring `ContractTreeModel`'s
  `has_children: boolean` being distinct from its optional `children` array.
  A node can know it has children the backend hasn't sent yet. Omit
  `hasChildren` only for a fully eager tree (it then defaults to
  `getChildren(row)?.length > 0`); a lazy tree **must** supply it explicitly,
  since a not-yet-fetched node has no `children` to measure.
- **`onLoadChildren`** is the only thing that makes a node lazy. Omit it
  entirely for a fully eager tree. Results are cached per node id for the
  component's lifetime in `useTreeState` — collapsing and re-expanding never
  refetches. Unlike `ContractTreelist`'s `toggleExpand` (no `.catch` around
  its `fetchChildrenFor` call — a failure there is an unhandled rejection
  with zero visible error), a failed `onLoadChildren` call here surfaces via
  `errorIds` and renders inline on the parent row itself: "Failed to load. Retry"
  — no synthetic extra row, so the flattened row count (and the virtualizer's
  count) never has to account for error state.
- **No implicit reset on `data` changes.** `useTreeState` does not clear
  `expanded`/the children cache when `data`'s identity changes — unlike
  `ContractTreelist`, which resets both on every filter change because
  filtering there reshapes the whole tree server-side. A caller that wants a
  full reset (switching to a genuinely different root entity) should remount
  `<TreeDataGrid>` via a `key` prop.
- **The tree column** (indentation + expand/collapse chevron) is whichever
  column's `id` matches `treeColumnId` (defaults to `columns[0]`) — every
  other column renders exactly like it would in `<DataGrid>`, via the same
  `column.cell` / `defaultFormat` dispatch.
- **`columnVisibility`** — same read-only convention as `<DataGrid>`'s own
  prop of the same name: `<TreeDataGrid>` filters `columns` down to whatever
  is visible and never writes the value back itself. Pair it with a single
  `<ColumnSelector>` instance shared (or duplicated) with a nearby `<DataGrid>`
  — `<ColumnSelector>` is grid-agnostic (see its own section above). The
  filtering itself is `useVisibleColumns` (`src/hooks/useVisibleColumns.ts`),
  shared with `<DataGrid>` rather than two copies of the same one-line filter.
- **`groupBy`** — same single-level bucketing convention as `<DataGrid>`'s own
  `groupBy` (`renderGroupHeader`/`defaultGroupsExpanded`/`expandedGroups`/
  `onExpandedGroupsChange` all mirror it exactly, and the controlled/
  uncontrolled expand-state logic itself — `useGroupExpansion` — and the
  sticky-header-height measurement — `useStickyGroupHeaderTop`, both in
  `src/hooks/` — are the literal same code both grids call, not two copies),
  except `<TreeDataGrid>`'s own `groupBy` only ever buckets *root*-level rows
  in `data` — a node's children are never split across groups from their own
  parent, since grouping an already-hierarchical tree by anything other than
  "which root it belongs to" has no sensible rendering. Each bucket's roots
  are flattened depth-first with the same `flattenTree` ungrouped rendering
  uses, so expand/collapse and lazy loading behave identically either way.
  **A collapsed group's rows count as not-currently-visible**, same as a
  collapsed *tree node*'s descendants already do outside of grouping: they're
  excluded from "select all visible rows", and every row still rendered gets
  a single running index across all expanded groups (not reset to 0 per
  bucket) — both `getRowProps`'s own `index` param and the built-in zebra
  striping read this same value. Not supported together with virtualization
  yet, for the same "needs a flattened index space" reason `<DataGrid>`'s own
  `groupBy`+`virtualize` did before it gained that support; see "Known
  limitations" below.
- **`ColumnDef.summary` / `showTotals`** — same convention and same shared
  `summary` function as `<DataGrid>`'s own (see that section above), except
  both rows here always summarize root-level rows (`data`, or a bucket's own
  `roots`), never the flattened tree — see that section for why.
- **Virtualization** via `@tanstack/react-virtual`, using the classic
  "padding-row" technique (two spacer `<tr>`s sized from
  `virtualItem.start`/`getTotalSize()`, real rows in between) since you can't
  `position: absolute` a `<tr>` — this is the same technique
  `ContractTreelist` itself uses. Only engages once the *flattened* (visible)
  row count exceeds `virtualizeThreshold` (default 100); smaller trees render
  every row directly with no virtualizer overhead. `estimatedRowHeight`
  (default 40) is only the virtualizer's *initial* guess before layout —
  `virtualizer.measureElement` is attached directly to each row's own `<tr>`
  (there's no detail panel to also measure, unlike `<DataGrid>`'s own
  `<tbody>`-level attachment above), so actual per-row DOM height — e.g. a
  multi-line label — is measured and corrected for after the fact, not just
  estimated. `maxBodyHeight` (default 480, becomes the scrollable
  container's `max-height`) tunes the viewport. Since 0.42.0 it also takes a
  CSS length (`"65vh"`, `"100%"`), like `<DataGrid maxHeight>`; the root and
  scroll div carry `h-full min-h-0`/`min-h-0` so `"100%"` fills a bounded
  parent. The virtualizer measures the scroll element, so it isn't tied to a
  pixel number.
- **`rowActions`** reuses the exact `MenuItem<TRow>`/`ActionsMenu` contract
  `<DataGrid>`'s `rowActions` prop uses — a deliberate improvement over
  `ContractTreelist`'s always-visible bespoke icon buttons, for consistency
  between the two grids' per-row action UIs.
- **`editing`** — same built-in inline-editing workflow `<DataGrid>` has
  (click-to-activate a whole row, one row active at a time, accumulate-then-
  Save via `EditingOptions`), added after this component's initial port —
  the original `ContractTreelist`'s own bespoke version
  (`edited_rebate`'s `RebateInputGraduate` + debounced autosave) was
  business-logic-specific to that one screen and NOT what got generalized
  here; this is a fresh implementation sharing the same
  `useEditingState`/`renderEditableCell`/`EditingBar` machinery
  `<DataGrid>` uses (see that section's own doc), not a port of
  `RebateInputGraduate`. `<TreeDataGrid>` has no `flexRender`-as-component
  layer standing between it and every render (it maps rows to `<tr>`s
  directly, not through TanStack Table), so it reads `useEditingState`'s
  plain `ctx` value each render instead of needing `<DataGrid>`'s `ctxRef`
  indirection — the remount footgun that indirection exists for is specific
  to TanStack's own cell-rendering contract, not a concern here. Save/
  Discard testids are prefixed `tree-datagrid-` (`tree-datagrid-edit-bar`/
  `-save-edits`/`-discard-edits`) instead of `datagrid-`, via
  `EditingBar`'s `testIdPrefix` prop — everything else (per-cell
  `cell-${rowId}-${column.id}`/`edit-${rowId}-${column.id}` testids,
  `validateEdit`, `renderEditCell`, Escape-to-revert, the async-save race
  fix) is identical to `<DataGrid>`'s own contract, documented in full
  under `editable`/`editing` above. Row selection now has a minimal,
  generic primitive (below) — but any *cascade* semantics (selecting a
  parent selects/deselects its descendants, "whole group vs. split into
  individual children once loaded") stays entirely the caller's job, the
  same way it would for `<DataGrid>`.
- See `packages/datagrid/demo/src/App.tsx`'s `<OrgTreeDemo>` for a complete
  worked example: a 3-level lazy org chart with a `setTimeout`-simulated API
  and one node whose first load intentionally fails, to exercise the
  error+retry UX.

### `enableColumnResizing` — drag/keyboard column widths

Opt-in, same props as `<DataGrid>`: `enableColumnResizing`, `columnSizing`
(`Record<columnId, px>`) and `onColumnSizingChange`; omit the last two to let the
grid own the state. Every header gets a trailing-edge handle (`resize-handle-<columnId>`)
that resizes by pointer drag or ArrowLeft/ArrowRight (10px steps, 40px floor); the
starting width is read from the rendered `<th>`, so a column with no `width` yet
resizes from what it currently renders at.

Resizing switches the table to `table-fixed` and clips cell overflow, so a dragged
width is the rendered width. A column without a `width` (or a row-actions column)
stays flexible and absorbs leftover space; once every column is sized and there is
no row-actions column, the table is exactly as wide as its columns instead of
stretching to the container. Unlike `<DataGrid>`, this is not built on TanStack
Table's sizing feature (`<TreeDataGrid>` doesn't use TanStack Table).

### `selectedIds` — controlled row selection (tri-state)

Same controlled-only convention as `<DataGrid>`'s own `selectedIds`/
`onSelectedIdsChange`, except there's no internal/uncontrolled fallback —
`<TreeDataGrid>` has no `headerActions` bulk-toolbar concept that would need
selection state even without external control, so both props must be
supplied together for the checkbox column to render at all.

```tsx
<TreeDataGrid
  columns={columns}
  data={data}
  getRowId={(row) => row.id}
  getChildren={(row) => row.children}
  selectedIds={selectedIds}
  onSelectedIdsChange={setSelectedIds}
/>
```

Clicking a row's checkbox always toggles exactly that row's own id in
`selectedIds` — never its children or parent; any cascade is the caller's
job, recomputing the desired final set inside `onSelectedIdsChange` before
committing it. A "select all visible rows" checkbox renders in the header,
scoped to the currently flattened/visible rows (mirroring `<DataGrid>`'s own
"select all on this page").

**`checked` is always exactly `selectedIds.has(getRowId(row))`** — nothing
in the component can make a row render checked without its id literally
being a member of `selectedIds`. **`indeterminate` is auto-derived** as a
convenience: true when a row itself isn't checked but at least one
*currently loaded* descendant (via the same `getChildren`/`onLoadChildren`
cache the tree already maintains) is checked or itself indeterminate — a
pure display fact, computed once per render over the whole loaded tree
(`packages/datagrid/src/tree/selectionState.ts`'s `computeSelectionStates`),
not per visible row. A selected descendant hidden behind a node that's
never been expanded (so its children were never fetched) can't be
inspected — that ancestor reads unchecked, not indeterminate, until the
fetch happens.

`getRowSelectionState?: (row) => {checked, indeterminate?} | undefined` is
a full override escape hatch for selection semantics this component won't
build in — e.g. `PrintDiscountGroupSelectionTab`'s "select whole group vs.
split into individual children once loaded" cascade, where a parent should
read as checked even though not every descendant id is literally in
`selectedIds`. Return `undefined` for a given row to fall back to the
default derivation just for that row. `isRowSelectionDisabled?: (row) =>
boolean` disables just one row's checkbox.

## `sql.py` vs `meili.py` — one engine per query, never mixed

Both live in `python/datagrid/bmsdna/datagrid/`, both take the same
`FilterDescriptor`/`CompositeFilterDescriptor`/`SortDescriptor` input, and a
single query goes through **exactly one** of them — there's no code path
that combines a SQL query with a Meilisearch filter or vice versa.

- `sql.py`: `build_select`/`build_count`, built on `sqlglot` (dialect-aware:
  `"postgres"`/`"sqlite"`). Values are always bound via `sqlglot.exp.Placeholder`
  + a returned `params` dict — never string-interpolated.
- `meili.py`: `build_filter_expr`/`build_sort`/`build_search_params`, hand-
  rendering Meilisearch's filter-string DSL (no AST library backs it the way
  sqlglot backs `sql.py`).

**`meili.py` deliberately raises `UnsupportedOperatorError` for
`contains`/`doesNotContain`/`startsWith`/`endsWith`, and for `ignoreCase`
combined with `eq`/`neq`/`in`/`notIn`** — Meilisearch's filter DSL has no
substring/prefix/suffix operator and no case-insensitive comparison
operator. **If you hit this error, that is the correct behavior, not a bug
to patch around.** Route substring/prefix/suffix matching through
Meilisearch's own full-text search (the `q` argument to `index.search`)
instead of trying to approximate it as a filter. A sibling repo once mapped
`endsWith` onto Meilisearch's `CONTAINS` operator — a different, incorrect
match — specifically to avoid repeating that, `meili.py` raises instead of
guessing. `e2e/server/main.py`'s `/api/meili/{entity}/query` route catches
`UnsupportedOperatorError` and returns a 422 with the real reason, rather
than a bare 500 — copy that pattern in any other backend that calls
`meili.py`.

## Running the e2e harness locally

```bash
# 1. One-time (or whenever you want a fresh binary): idempotent, safe to rerun.
./e2e/server/scripts/setup-meilisearch.sh

# 2. Start Meilisearch (dev-only fixed key, matches load_fixtures_meili.py's default
#    and playwright.config.ts's webServer entry):
./e2e/server/bin/meilisearch --db-path "$(mktemp -d)" --http-addr 127.0.0.1:7700 \
  --master-key bmsui-datagrid-dev-master-key --no-analytics

# 3. Start the FastAPI app (loads SQLite fixtures + connects to Meilisearch with retry):
cd e2e/server && uv run uvicorn main:app --port 8000

# 4. Start the demo (proxies /api to :8000):
cd packages/datagrid/demo && bun run dev

# 5. Run the Playwright suite (drives its own webServers per the above — you
#    don't need steps 1-4 running separately unless you want to poke at them
#    directly, e.g. via curl):
cd packages/datagrid && bun run e2e
```

`POST /api/sql/{entity}/query` and `POST /api/meili/{entity}/query` (entity
is `orders` or `customers`) both take the same body — a `GridState` as JSON
— and return `{"rows": [...], "rowCount": N}`. `GET /health` reports
`{"status": "ok", "meilisearch": true|false}` — `meilisearch: false` means
the retry-connect loop in `main.py`'s lifespan never found it reachable, and
`/api/meili/*` will 501.

## Known limitations (accurate as of this writing)

- **No built-in widget produces a `field: string[]` (pre-qualified join
  path) filter.** The contract supports it end to end (`sql.py`/`meili.py`
  render `["c", "customer_name"]` as `c.customer_name` correctly, and
  `evaluateFilter` resolves it as nested property access), but every
  built-in filter widget always emits `field: column.id` — a plain string.
  If you need a filter against a pre-qualified/joined column, you'll build
  that FilterDescriptor by hand (e.g. in a server-mode `onStateChange`
  handler) rather than getting it from a column's default widget.
- **`GridState.filter` only ever gets built as a flat `{logic: "and"}` of
  per-column leaves by the built-in filter widgets.** The type supports
  arbitrary AND/OR nesting (for custom filter UIs, or server-side
  consumers), but if you pass `initialState.filter` with `logic: "or"` (or
  any deeper nesting) into `<DataGrid>`, the very next edit through a
  built-in filter widget flattens it back to `{logic: "and", filters:
  [...]}`, silently discarding that structure. Supporting arbitrary boolean
  composition in the built-in widgets would need a fundamentally different
  UI (a query builder) — out of scope here. See `useGridState.ts`'s comment
  on `setColumnFilter` for the full reasoning.
- **`BooleanFilter` only round-trips `eq`/`neq` FilterDescriptors into its
  3-way All/Yes/No display.** A restored/foreign filter using
  `isNull`/`isNotNull`/`in`/`notIn` on a boolean column displays as "All"
  (no visible filter) even if one is technically active — those operators
  don't map onto a 3-state UI unambiguously. This widget only ever emits
  `eq` itself, so this only matters for state that arrived from elsewhere
  (a URL, a saved view, a hand-built request).
- **`useGridState` enforces no `sortable`/`filterable` policy itself** —
  only `<DataGrid>`'s rendered header does (gating the sort button and
  whether a filter icon renders at all). A caller that imports
  `useGridState` directly, bypassing `<DataGrid>`'s markup entirely, is
  responsible for applying that same policy itself before calling
  `toggleSort`/`setColumnFilter`.
- **Meilisearch's `ignoreCase` and SQLite's `LIKE` case-sensitivity are
  connection/engine quirks, not fully solved by this package alone.**
  `sql.py` documents (and `e2e/server/main.py` demonstrates) that SQLite's
  `LIKE` is case-insensitive for ASCII by default regardless of what SQL
  gets generated — a caller targeting SQLite needs `PRAGMA
  case_sensitive_like = ON` on their own connection. Meilisearch has no
  case-insensitive filter operator at all, so `ignoreCase` + `eq`/`neq`/
  `in`/`notIn` against that engine raises `UnsupportedOperatorError` rather
  than silently mismatching client-mode behavior.
- **The demo app (`packages/datagrid/demo`) is intentionally minimal** — no
  routing library, no polish, just enough UI to drive the Playwright suite
  and let a human look at it. Don't take its patterns (inline `fetch` in a
  `useEffect`, no TanStack Query) as the recommended way to wire
  `"server"` mode in a real app; see the `tanstack-best-practices` skill
  for that.
- **`DataGridProps.groupBy` combines with `virtualize`, but a sticky group
  header can scroll away inside a very large single bucket.** Group headers
  and (expanded) member rows flatten into one virtualizable list (`flatItems`
  in `DataGrid.tsx`), so windowing works correctly. The header's `position:
  sticky` pinning, though, only holds while that header's own `<tbody>` is
  actually mounted in the virtualized window — scroll far enough into one
  bucket that its header falls outside `virtualize.overscan` and it unmounts
  like any other off-screen row, so it stops staying pinned below the
  `<thead>` and simply scrolls off. A floating, always-mounted header
  (derived from the topmost visible bucket, independent of any one row being
  mounted — the standard fix other virtualized grouped-list implementations
  use) would close this, but is out of scope for this pass; harmless in
  practice for buckets no bigger than a couple dozen rows, which covers every
  known consumer so far.
- **`groupBy` + `zebra` stripe grouped rows unevenly — pre-existing, not
  specific to `virtualize`.** `zebra`'s odd/even shading (`renderRow`'s
  `isOddRow`) keys off a row's index within the flat, ungrouped `tableRows`
  model, not its rendered position within its own bucket. `groupRows`
  buckets rows while preserving their original relative order but never
  renumbers them, so two rows rendered back-to-back in the same bucket can
  keep non-consecutive original indices (e.g. 3 and 7) and both land on the
  same side of `% 2`, breaking the alternating pattern within that bucket.
  Predates `virtualize` support (the original non-virtualized
  `renderGroupedBucket` path had the identical defect) — composing with
  `virtualize` just made the grouped path more heavily exercised, not
  responsible for the striping itself. Fixing it needs a per-bucket-relative
  index threaded through `renderRow` instead of `row.index`; out of scope
  for this pass.
- **`TreeDataGridProps.groupBy` doesn't combine with its own virtualization
  either, for the same reason.** Setting both silently forces virtualization
  off (each group's tree still flattens and renders correctly, just without
  windowing) rather than interleaving synthetic group-header rows into the
  virtualizer's flattened index space, which is out of scope for now.
- **A `summary` row's leading (detail/selection) and trailing (row-actions)
  filler cells aren't independently sticky-left/right pinned.** A real body
  row's own structural cells pin to the edge via `pinnedCellProps`/
  `structuralCellProps` so they stay put during horizontal scroll; the
  per-group summary row and `showTotals`'s `<tfoot>` instead give those
  columns one plain, unpinned filler `<td>` each (there's no per-row
  checkbox/expand affordance to show in a summary row anyway). Harmless while
  blank — nothing to visually misalign — but a grid combining
  `enableColumnResizing`-style side pinning, a `summary` column, AND
  horizontal scroll could see a filler cell scroll out ahead of a still-
  pinned data column. Each `summary` *data* column itself IS still correctly
  pinned/sticky in both rows (reuses the same `bodyCellPropsByColumn` map
  real body cells use); only the structural fillers have this gap.
