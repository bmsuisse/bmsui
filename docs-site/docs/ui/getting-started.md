---
title: Getting started
---

# @bmsuisse/ui

Shared shadcn/ui-based React primitives and composed UI patterns.

```bash
npm install @bmsuisse/ui
```

Peer dependencies: `react` and `react-dom` (`^18` or `^19`).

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

An optional, CSS-only theme that turns the container surfaces (`Card`,
`Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Select`, `Tooltip`, `HoverCard`,
toasts, `Sidebar`) into translucent, blurred glass with a bright rim, and
gives `Input`, `Textarea`, the `Select` trigger, `InputGroup` and the
`outline`/`secondary`/`swiss-secondary` buttons a light tint.
There is no React API: it is one stylesheet that targets the components'
`data-slot` attributes.

```ts
// once, after your Tailwind stylesheet
import "@bmsuisse/ui/liquid-glass.css";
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

**Escape hatches.** Put `data-glass="off"` on any element to render it and
everything inside as normal opaque components, or `data-glass="clear"` for
the more transparent tier (decorative surfaces only; no contrast guarantee).

**What stays opaque.** Controls (the `outline`/`secondary`/`swiss-secondary`
`Button`s, `Input`, `Textarea`, `Select` trigger, `InputGroup`) get a tint and
rim but no blur of their own. Buttons are tinted more opaquely
(`--glass-alpha-button`, 80%) than fields (`--glass-alpha-control`) so their
labels stay readable over any backdrop. `Table`, `TableShell`,
`@bmsuisse/datagrid`, `Tabs`, `SegmentedControl` and menu items are left
alone on purpose: dense, scrolling data needs a solid surface.

**Accessibility fallbacks.** Built in, no setup:

- Browsers without `backdrop-filter` get near-opaque surfaces.
- `prefers-reduced-transparency: reduce` and `prefers-contrast: more` switch
  the fills to fully opaque and remove the blur; with more contrast the
  borders also get stronger. These fallbacks (and the `backdrop-filter` one)
  set their tokens with `!important`, so an app's own `--glass-alpha-*`
  override cannot defeat them.
- `forced-colors: active` drops the theme's backgrounds, shadows and blur so
  system colours apply.
- Floating, text-heavy surfaces (dialogs, menus, popovers, tooltips, toasts)
  use a thicker, more opaque tier chosen so muted text keeps WCAG AA
  (4.5:1) contrast even over a pure black or white backdrop (in dark mode
  these have no sheen highlight, which would lower it). Cards and the sidebar
  use a lighter tier that only guarantees `--foreground` text; glass buttons
  guarantee their `--foreground` label.

**Limits.**

- `backdrop-filter` makes an element a containing block for `position: fixed`
  descendants and creates a stacking context. A fixed-position child inside a
  `Card` or `Sidebar` is positioned against that element, not the viewport.
- Nested blur is shallow: a popover portaled into a dialog (via `container`)
  blurs only the dialog's own content in Chromium, not the page behind the
  dialog.
- Many large blurred surfaces on screen at once cost GPU time. Prefer a few
  big panels over many small blurred ones.
- This version does not refract (no SVG displacement filter). Every surface
  reads its blur from `--glass-backdrop`, so an app can set that token to its
  own `backdrop-filter` value to experiment.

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
