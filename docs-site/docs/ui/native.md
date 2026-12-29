---
sidebar_position: 9
---

# React Native (`@bmsuisse/ui-native`)

The phone counterpart of `@bmsuisse/ui`. Same component names, props and JSX shapes where a phone allows it, themed through
`BmsThemeProvider` instead of CSS, same built-in translations. Requirements: `react >= 19`, `react-native >= 0.89`, no native modules
(works in Expo Go).

```tsx
<BmsLocaleProvider locale="de-CH">
  <BmsThemeProvider brand={bmsBrand}>
    <App />
    <Toaster />
  </BmsThemeProvider>
</BmsLocaleProvider>
```

## Porting a web screen

1. Swap the import: `@bmsuisse/ui` -> `@bmsuisse/ui-native`. Wrap the app in `BmsLocaleProvider` and `BmsThemeProvider`.
2. Replace layout (`div`, `span`, `p`, Tailwind classes) with `View`/`Text` and `style`. Components have no `className`; use `style` or `useTheme()` tokens.
3. `onClick` -> `onPress`, `data-testid` -> `testID`, `aria-label` -> `accessibilityLabel`. Icon props take a ReactNode or a component receiving `color` and `size`.
4. Check [PARITY.md](https://github.com/bmsuisse/bmsui/blob/main/packages/ui-native/PARITY.md) for the components without a native twin (generated, always current).

## Where the native API differs

| Web | Native |
| --- | --- |
| `Dialog` + `DialogContent`, `Sheet` + `SheetContent` | same compound shape (modal / bottom sheet); `side` is ignored, `bottomInset` replaces the safe area |
| `DialogPanel`, `SheetPanel` | native-only one-component variants (title, description, footer props) |
| `DropdownMenu`, `Popover` | open as a bottom sheet / centred card; no sub-menus |
| `Select` + `SelectTrigger`/`SelectItem` | same shape (modal list); `SelectField` is the options-array variant |
| `DateInput`, `TimeInput` | typed field, committed on blur or Save; no calendar popup yet |
| `Combobox` | single select with search; no `multiple`, no `TagCombobox` |
| `FormModal` | a bottom sheet; Save first commits typed fields (`NumberInput`, `DateInput`, `TimeInput`, `PhoneInput`) |
| `ResultList` | `FlatList`-based, windowed (10 initial rows) |
| `@bmsuisse/datagrid` | not available; use `ResultList` + `ResultCard`. Native targets are phones only; desktop, iPad and Windows keep the web grid (e.g. in a WebView shell) |

## Memory and responsiveness

There is no browser or WebView: components are native views driven by React. The package tests (`bun run perf`) guard what decides memory and
snappiness on the JS side:

- closed `Dialog`/`Sheet`/`DropdownMenu` mount none of their children;
- lists mount one window of rows (`ResultList` defaults: 10 initial, window 7), rows are memoised;
- animations run on the native driver and stop under "reduce motion";
- subscriptions (keyboard, accessibility, timers) are released on unmount;
- a keystroke costs one commit of the field, siblings are not re-rendered;
- heap per mount/unmount cycle stays within 1.6x of the same tree written with plain RN primitives.

These run in jest, not on a device: measure RAM and frame rate on real phones before quoting numbers.
