# @bmsuisse/ui

Shared shadcn/ui-based React primitives and composed UI patterns: `Modal`,
`ConfirmDialog`, `FormModal`, `FormField`, `AlertBox`, `StatusBadge`,
`LoadingSpinner`/`LoadingOverlay`, `Combobox`, plus base primitives
(`Button`, `Input`, `Dialog`, `Popover`, `Select`, `Sheet`, `Tooltip`, …).

## Install

```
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

Optional frosted-glass look: `import "@bmsuisse/ui/liquid-glass.css"` and add the
`liquid-glass` class to `<html>` (see the
[getting-started guide](../../docs-site/docs/ui/getting-started.md#liquid-glass-theme)).

See `packages/ui/demo` for a runnable example of every component. Browse the
components interactively (controls, light/dark, accessibility check) in the
[Storybook](https://bmsuisse.github.io/bmsui/storybook/), or run it locally with
`bun run storybook`.

## License

[MIT](LICENSE)
