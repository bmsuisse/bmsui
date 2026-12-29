# @bmsuisse/ui-native

React Native counterpart of `@bmsuisse/ui`: same component names, props and texts where a phone allows it.
Peers: `react >= 19`, `react-native >= 0.89`. No native modules, so it works in Expo Go and bare apps.

Not in v1: the datagrid (`@bmsuisse/datagrid`); use a `FlatList` of `ResultCard`s on phones. Scope is phones only; desktop, iPad and Windows use the web packages. Date/time: add `@react-native-community/datetimepicker` and mount `NativePickerProvider` for OS pickers in `DateInput`/`TimeInput`.

```tsx
import { BmsThemeProvider, BmsLocaleProvider, bmsBrand, Button, FormField, Input, Toaster } from "@bmsuisse/ui-native";

export function App() {
  return (
    <BmsLocaleProvider locale="de-CH">
      <BmsThemeProvider brand={bmsBrand}>
        <FormField label="Name"><Input /></FormField>
        <Button onPress={save}>Save</Button>
        <Toaster />
      </BmsThemeProvider>
    </BmsLocaleProvider>
  );
}
```

- Theme: `BmsThemeProvider` (`scheme` light | dark | system, `brand`, `theme` overrides); `useTheme()`. Tokens are hex mirrors of the web CSS tokens.
- Texts: built-in de, fr, it, en, nl, es through `BmsLocaleProvider`; `labels` props win.
- Sync with the web package: root `AGENTS.md`, "ui-native sync".

## Develop

```sh
bun install
bun run --filter @bmsuisse/ui-native check   # typecheck + jest, 100% coverage gate
bun run --filter @bmsuisse/ui-native perf    # render-count and timing budgets
```

jest needs real Node 22+ (it fails under bun's runtime).
