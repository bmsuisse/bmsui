---
title: Getting started
---

# @bmsuisse/ui

Shared shadcn/ui-based React primitives and composed UI patterns.

```bash
npm install @bmsuisse/ui
```

Peer dependencies: `react` and `react-dom` `^19` (React 18 is no longer supported since 0.31.0).

## Usage

```tsx
import { Button, FormField, AlertBox } from "@bmsuisse/ui";

function Example() {
  return (
    <FormField label="Name">
      <input />
    </FormField>
  );
}
```

Every component `@bmsuisse/ui` exports is styled with Tailwind utility
classes against the standard shadcn/ui semantic tokens (`bg-primary`,
`text-muted-foreground`, `border-input`, `--radius`, …). Your app's own
Tailwind config needs to already define those tokens — this package doesn't
bundle a stylesheet or a Tailwind preset, the same way a hand-written
shadcn/ui component wouldn't. If you're not already using shadcn/ui, see
[its theming docs](https://ui.shadcn.com/docs/theming) for the token set to
add.

### Sidebar tokens

`Sidebar`/`NavItem` use two extra tokens beyond the base shadcn/ui set,
`--nav-primary` (active-row accent) and `--sidebar` (panel background) —
kept separate from `--primary`/`--background` so a multi-brand app can theme
just its sidebar per brand. Register them the same way as the base tokens,
in your `@theme` block and `:root`:

```css
@theme inline {
  /* ...your existing tokens... */
  --color-nav-primary: var(--nav-primary);
  --color-sidebar: var(--sidebar);
}

:root {
  /* Single-brand apps can just reuse the existing tokens: */
  --nav-primary: var(--primary);
  --sidebar: var(--background);
}

/* A multi-brand app overrides just these two, per brand: */
[data-brand="acme"] {
  --nav-primary: oklch(0.55 0.2 25);
}
```

In dark mode point `--nav-primary` at a light accent such as `--ring`
(`html.dark { --nav-primary: var(--ring); }`), because `--primary` stays navy
(~2:1 on dark surfaces) and the active-row tint and label would vanish.

### Theme tokens per brand or per instance

Everything below is plain config: set the tokens in a brand block (`html[data-brand="acme"] { ... }`) to theme
every grid, nav and card at once, or on any ancestor of one component to change just that one:

```tsx
<div style={{ "--grid-header-bg": "var(--background)", "--grid-column-border": "transparent" } as CSSProperties}>
  <DataGrid ... />
</div>
```

Where a behavior is not a style, it is a prop instead: `columnDividers` and `zebra` on the grids, `layout="inline"`
on `KpiCard` mini, `active` on `TopNavItem`.

### Typography tokens

Optional tokens for the places where a brand's type differs from the default. None needs registering; leave them
out to keep the default. A brand block can also set Tailwind's own theme variables (`--text-sm`,
`--text-sm--line-height`, `--font-weight-medium`, ...) when they are emitted as CSS variables, i.e. not inlined by
`@theme inline`.

| Token | Default | Affects |
| --- | --- | --- |
| `--page-title-size` / `-weight` / `-tracking` / `-transform` | `1.25rem` / `600` / `-0.025em` / `none` | `PageHeader` title |
| `--nav-item-font-size` / `-font-weight` / `-active-font-weight` | `0.875rem` / `500` / `600` | `TopNavItem` |
| `--kpi-label-weight` / `-tracking` / `-transform` | `700` / `0.12em` / `uppercase` | `KpiCard` labels (not the hero variant) |
| `--kpi-value-weight` / `-size` | `900` / `16px` (from `md`) | `KpiCard` mini values; the other variants take only the weight |

### Data grid tokens

`DataGrid` and `TreeDataGrid` read a few optional tokens for the header, totals row and row lines. None needs
registering in `@theme`; set them on `:root` (or per brand) and leave them out to keep the default look:

| Token | Default | Affects |
| --- | --- | --- |
| `--grid-font-size` | `0.875rem` | text size of the whole table (header size is set separately) |
| `--grid-pager-font-size` | `0.875rem` | the paging / status line under the table |
| `--grid-header-bg` | `var(--muted)` | header cells and totals row |
| `--grid-header-foreground` | inherited text color | header text |
| `--grid-header-font-weight` | `500` | header text and totals row |
| `--grid-header-font-size` | inherited size | header text |
| `--grid-header-border` | `var(--border)` | line under the header, above the totals row |
| `--grid-border` | `var(--border)` | lines between body rows |
| `--grid-column-border` | `var(--border)` | vertical lines between columns (`transparent` hides them) |

```css
[data-brand="acme"] {
  --grid-header-bg: var(--background);
  --grid-header-foreground: var(--muted-foreground);
  --grid-header-font-weight: 600;
  --grid-header-font-size: 0.75rem;
  --grid-header-border: #c7c7c7; /* redefine in `.dark` too */
  --grid-column-border: transparent; /* no vertical lines */
}
```

A column's own `headerClassName` still wins over these. `columnDividers={false}` removes the vertical lines on one grid;
`--grid-column-border: transparent` hides them for every grid under a theme, and `--grid-border: transparent` the row lines.

### Using @bmsuisse/ui with multiple brands (OneSales example)

OneSales is multi-brand: a `data-brand` attribute on `<html>` (`bms`, `bme`,
`proone`, `procasa`) swaps a handful of tokens per tenant on top of one shared component
set, layered with the usual `.dark` class. Storybook reproduces this with the
"Brand" toolbar control (`packages/ui/.storybook/brands.css`), which makes it
easy to check a brand's tokens against the components in light and dark.
`bme` is the BME group's theme: red `#98221F` as `--primary`, red-dark `#871C19` as `--accent`, and the secondary
palette from bme-group.com, surfaces from their OneSales mock-ups (`#f4f5f7`
canvas); it meets every rule below in both modes, and its dark `--primary` is also
kept at 3:1 against the dark surface so filled buttons and the `Fab` stay visible.
Storybook also ships `bmn`, a theme that is not a OneSales tenant: orange on warm grey. The brand orange `#ff5800` is only 3.16:1 on white, so it is
kept for non-text accents (`--ring`, the charts, the dark accent) and the deeper `#cc4600` (4.73:1 under
white) is `--primary` and `--nav-primary`. The page canvas `#f7f6f5` is `--muted`, cards and inputs stay
white on `--background` (in dark mode `--background` is the lighter card surface and `--muted` the darker
canvas), corners are small (`--radius: 0.375rem`, `--radius-pill: 0.25rem`) and the font is Public Sans.
It meets every rule below in both modes. It pairs with `TopNav` for the top-bar shell and a `DataGrid`
with `columnDividers={false}` and `zebra={false}`, and sets the data grid tokens above for a quiet white header; see
Storybook, "Themes / BMN" (pick Brand -> BMN).

Rules a brand's tokens must follow:

1. White on `--primary` must reach 4.5:1 in both modes (KpiCard hero, the
   default Button).
2. Dark `--ring` is also used as a foreground (`dark:text-ring`, `dark:bg-ring`,
   `dark:stroke-ring`), so it must reach 4.5:1 on `--background`, `--popover`
   and `--muted`. Don't set it equal to a dark `--primary`.
3. Dark `--accent-foreground` must be a dark colour whenever dark `--accent` is
   light or mid.
4. Redefine `--nav-primary` inside each brand's `.dark` block:
   `html[data-brand=x]` has the same specificity as `html.dark` and comes
   later, so the light value otherwise wins in dark mode.
5. `--muted-foreground` must reach 4.5:1 on `--muted` and on `foreground/10`
   tints.
6. `--destructive` is a fill token; the library uses `red-700` / `red-300` for
   error text.

Recommended values for the OneSales brands (contrast, now → after):

| Token | Now | Recommended | Contrast |
|---|---|---|---|
| bms dark `--ring` | `oklch(0.58 0.2 27)` | `oklch(0.68 0.21 27)` | 4.06 → 6.05 |
| bms dark `--nav-primary` | `#dc001a` | `oklch(0.68 0.21 27)` | 3.73 → 6.05 |
| bms dark `--accent-foreground` | light ink | `oklch(0.165 0.022 265)` | 2.74 → 6.05 |
| proone dark `--primary` | `oklch(0.6 0.15 252)` | `oklch(0.53 0.15 252)` | 3.86 → 5.15 |
| proone dark `--ring` | `oklch(0.6 0.15 252)` (= primary) | `oklch(0.72 0.12 252)` | 4.85/4.51/4.10 → 7.83/7.28/6.61 |
| proone dark `--accent-foreground` | light ink | `oklch(0.165 0.022 265)` | 2.86 → 6.55 |
| proone dark `--nav-primary` | `oklch(0.3 0.11 252)` | `oklch(0.72 0.12 252)` | 1.43 → 7.55 |
| procasa dark `--primary` | `oklch(0.63 0.07 47)` | `oklch(0.54 0.07 47)` | 3.48 → 5.02 |
| procasa dark `--ring` | `oklch(0.63 0.07 47)` (= primary) | `oklch(0.75 0.07 47)` | → 8.79/8.29/7.61 |
| procasa dark `--accent-foreground` | light ink | `oklch(0.14 0.008 60)` | 3.44 → 5.62 |
| procasa dark `--nav-primary` | `oklch(0.47 0.07 47)` | `oklch(0.75 0.07 47)` | 2.68 → 8.29 |
| procasa light `--muted-foreground` | `oklch(0.55 0.015 70)` | `oklch(0.46 0.015 70)` | 4.57/4.10/3.70 → 6.66/5.98/5.40 |

### Corner radius (rounded vs square)

Corners come from one token, `--radius`. Register the scale as **multiples** of it (OneSales' scale) so
every step reaches 0, and add `--radius-pill` for pill-shaped controls:

```css
@theme inline {
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.6);
}
:root {
  --radius: 0.625rem;      /* rounded */
  --radius-pill: 9999px;   /* Badge, SearchBar, chips, tracks, Switch, Slider */
}
/* A square theme (or one brand): zero both tokens. */
html[data-corners="square"] { --radius: 0px; --radius-pill: 0px; }
```

At `0.625rem` the multiples are 6 / 8 / 10 / 14 / 16px, the same values as the older `radius ± Npx`
formulas, so switching changes nothing visually. `--radius-pill` is optional: components fall back to
fully round when it is undefined. True circles (`Avatar`, `RadioGroup`, status dots) stay round in a
square theme on purpose. Small fixed corners (`Kbd` keycaps, text link buttons, `Checkbox`) use
`min(4px | 3px, var(--radius))`, so they square off too but never exceed their fixed size. Storybook has
a **Corners** toolbar control (Rounded / Square) that sets `data-corners` on `<html>`.

### Chart tokens

`KpiCard`'s `donut` variant (and any future multi-series chart in the
package) cycles through six tokens, `--chart-1` through `--chart-6`, so a
proportion breakdown always uses one consistent, brand-tunable palette
instead of picking its own arbitrary colors. Register them the same way:

```css
@theme inline {
  /* ...your existing tokens... */
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-chart-6: var(--chart-6);
}

:root {
  --chart-1: oklch(0.62 0.19 260);
  --chart-2: oklch(0.72 0.19 145);
  --chart-3: oklch(0.75 0.16 70);
  --chart-4: oklch(0.62 0.22 305);
  --chart-5: oklch(0.63 0.24 25);
  --chart-6: oklch(0.7 0.13 200);
}
```

Segments without an explicit `color` fall back to a fixed hex palette if
these tokens aren't registered, so `donut` still renders sensibly either way.

## Liquid glass theme

An optional, CSS-first theme that turns the container surfaces (`Card`,
`Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Select`, `Tooltip`, `HoverCard`,
context menus, toasts, `Sidebar`, and the pattern boxes `ApprovalCard`,
`ToolCallCard`, `PromptInput`, `InstallPrompt` and `BottomNavigation`) into
luminous, bevel-lit glass with a directional specular rim, skins `Input`,
`Textarea`, the `Select` trigger, `InputGroup`, `Badge`, and `Button` (both
translucent `outline`/`secondary`/`swiss-secondary` and specular tinted
`default`/`destructive`/`swiss-primary`), and upgrades `Switch`, `Slider`,
`SegmentedControl` and `Tabs` (`variant="pill"`) into liquid-glass lens
controls.

It works with zero JS — just import the stylesheet once:

```ts
// once, after your Tailwind stylesheet
import "@bmsuisse/ui/liquid-glass.css";
```

Optionally mount `<LiquidGlassOptics />` once near the root of your app (like
`<Toaster />`) to add a cursor-tracking specular spotlight and (in Chromium)
live SVG `<feDisplacementMap>` edge refraction along glass bezels:

```tsx
import { LiquidGlassOptics } from "@bmsuisse/ui";

<LiquidGlassOptics />
```

Activate it by adding the class to `<html>`:

```html
<html class="liquid-glass">
```

It has to be on `<html>` (or `<body>`), not on a wrapper, because dialogs,
menus, selects and tooltips are portaled to `<body>` and would otherwise sit
outside the theme. A wrapper element still works for non-portaled content.
Toggle the class at runtime to switch the theme on and off.

Glass only reads as glass over something to blur, so give the page a
background with colour or imagery (a gradient, a photo). Over a flat white or
black page the surfaces just look slightly grey.

**Dark mode.** Nothing extra: `.dark` (the same class your tokens already use)
selects a second set of glass tokens. Both can sit on `<html>`.

**Tokens.** The theme defines only its own `--glass-*` custom properties
(`--glass-alpha`, `--glass-alpha-thick`, `--glass-alpha-control`,
`--glass-alpha-button`, `--glass-blur`, `--glass-saturate`, `--glass-border`,
`--glass-rim`, `--glass-shadow`, `--glass-scrim`, …) and derives fills from
your existing `--background`/`--popover`/`--sidebar` with `color-mix`. It does
not touch those tokens, so nothing changes for components outside the
theme's scope. Override a `--glass-*` token on `<html>` to tune it; the theme
declares its tokens at zero specificity, so a plain `html { … }` rule of yours
wins in either colour scheme. `--glass-blur` and `--glass-saturate` only feed
`--glass-backdrop` on the element that declares them (the `.liquid-glass`
element itself, normally `<html>`): to change the blur on one element or
subtree, set `--glass-backdrop` there directly, e.g.
`--glass-backdrop: blur(8px)`.

The theme's rules are unlayered, so Tailwind utilities on a glass surface
(`bg-*`, `border-*`, `shadow-*`) lose to them; to override one, write an
unlayered rule after the theme, use Tailwind's `!` modifier, or set
`data-glass="off"`. Also note the glass `box-shadow` replaces Tailwind's
`shadow-*` (it keeps focus and invalid rings), so the drag-lift shadow on a
resizing `Sheet`/`ResponsivePanel` shows `--glass-shadow` instead. Invalid
controls (`aria-invalid="true"`) keep their `border-destructive` border.

**Escape hatches & variants.** Put `data-glass="off"` on any element to render
it and everything inside as normal opaque components, `data-glass="clear"` for
the crisper, more transparent tier (decorative surfaces only; no contrast
guarantee), or `data-glass="tinted"` on a coloured element/card to keep its
own `bg-*` fill while adding specular gloss and a bevel rim.

**Controls & lenses.** The `outline`/`secondary`/`swiss-secondary` `Button`s,
`Input`, `Textarea`, `Select` trigger and `InputGroup` get a tint and
directional specular rim without blur of their own; solid `default`/
`destructive`/`swiss-primary` buttons keep their full semantic fill with
specular gloss. `Switch`, `Slider`, `SegmentedControl` and pill `Tabs` use
recessed translucent tracks and glossy glass thumbs (`Switch` and `Slider`
thumbs swell into clear glass lenses while pressed). Buttons are tinted more
opaquely (`--glass-alpha-button`, 80%) than fields (`--glass-alpha-control`,
75%) so their labels stay readable over any backdrop.

**Untouched (opaque).** `Table`, `TableShell`, `@bmsuisse/datagrid`,
`Tabs` (`underline`/`chips`), `StatStrip`, `ResultCard` and menu items are
left alone on purpose: dense, scrolling data needs a solid surface. `KpiCard`
(its colour variants), `GuidedChoice` (its checked state), `MailMessage`
(inbound/outbound tints) and `SearchPanel` (attached results list) style their
own fill or border as state, which a glass fill would replace. `SearchBar`,
`TagCombobox` and the `CommandPalette` input use a raw `<input>` or their own
surface and are not themed either. Any element can opt in or out:
`data-glass="off"` turns the theme off for it and its children.

**Toggle buttons with their own state styling.** The glass fill, border and
hover tint skip buttons with `aria-pressed="true"`, so a toggle that signals
its state with its own `bg-*`/`border-*` classes (`VoiceInputButton` while
listening) keeps them. A consumer `outline`/`secondary` button with its own
state background or border classes should use `aria-pressed`, or
`data-glass="off"`, otherwise the glass rules win over those classes.

**Accessibility fallbacks.** Built in, no setup:

- Browsers without `backdrop-filter` get near-opaque surfaces.
- `prefers-reduced-transparency: reduce` and `prefers-contrast: more` switch
  the fills to fully opaque and remove the blur; with more contrast the
  borders also get stronger. These fallbacks (and the `backdrop-filter` one)
  set their tokens with `!important`, so an app's own `--glass-alpha-*`
  override on `<html>` (or the `.liquid-glass` element) cannot defeat them. A
  token re-declared on a descendant element (`.panel { --glass-alpha-thick:
  60% }`) still wins for that subtree.
- `forced-colors: active` drops the theme's backgrounds, shadows and blur so
  system colours apply.
- Floating, text-heavy surfaces (dialogs, menus, popovers, tooltips, toasts)
  use a thicker, more opaque tier chosen so muted text keeps WCAG AA
  (4.5:1) contrast even over a pure black or white backdrop (in dark mode
  these have no sheen highlight, which would lower it). Cards and the sidebar
  use a lighter tier that only guarantees `--foreground` text; glass buttons
  guarantee their `--foreground` label, hover included.
- Fields (`Input`, `Textarea`, `Select` trigger, `InputGroup`) have no blur, so
  they use a more opaque tint (`--glass-alpha-control`, 75%) that guarantees
  typed text (`--foreground`) 4.5:1 over any backdrop. The placeholder
  (`--muted-foreground`) is only guaranteed 4.5:1 when the field sits inside a
  thick surface (dialog, sheet, popover); directly over a hostile backdrop it
  can fall below that, because guaranteeing it would need a nearly opaque
  field.

**Limits.**

- `backdrop-filter` makes an element a containing block for `position: fixed`
  descendants and creates a stacking context. A fixed-position child inside a
  `Card` or `Sidebar` is positioned against that element, not the viewport.
- Nested blur is shallow: a popover portaled into a dialog (via `container`)
  blurs only the dialog's own content in Chromium, not the page behind the
  dialog.
- Many large blurred surfaces on screen at once cost GPU time. Prefer a few
  big panels over many small blurred ones.
- Pure CSS does not refract on its own; mount `<LiquidGlassOptics />` once near
  the root for optional live SVG edge refraction in Chromium (and pointer-tracking
  specular highlights). Non-Chromium browsers automatically stay on the standard
  `backdrop-filter` blur/saturate/brightness stack.

**Bundler note.** Import the CSS by its package path in an app. Inside this
repo's Storybook and demo, `@bmsuisse/ui` is a Vite alias for `src/index.ts`
(a prefix match), so `@bmsuisse/ui/liquid-glass.css` would resolve to the
wrong place: import `../themes/liquid-glass.css` by relative path there.

Try it in Storybook under **Themes / Liquid Glass** (toolbar: Glass).

## What's in the package

- **[Primitives](/ui/primitives)** — base components: `Button`, `Input`,
  `Label`, `Textarea`, `Card`, `Badge`, `Dialog`, `Popover`, `Select`,
  `Skeleton`, `DropdownMenu`, `Sheet`, `Tooltip`.
- **[Patterns](/ui/patterns)** — components composed on top of the
  primitives for a specific recurring shape: `Modal`/`ConfirmDialog`/
  `FormModal`, `FormField`, `AlertBox`, `StatusBadge`,
  `LoadingSpinner`/`LoadingOverlay`, `Combobox`, `Sidebar`/`NavGroup`/
  `NavItem`.

## Try it live

**[Open the interactive demo →](https://bmsuisse.github.io/bmsui/demo/ui/)** — every component above,
rendered together, with a light/dark toggle.
