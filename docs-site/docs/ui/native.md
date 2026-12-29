---
sidebar_position: 9
---

# React Native (`@bmsuisse/ui-native`)

The phone counterpart of `@bmsuisse/ui`. Same names and props where a phone allows it, themed through
`BmsThemeProvider` instead of CSS, texts from the same built-in translations.

```tsx
<BmsLocaleProvider locale="de-CH">
  <BmsThemeProvider brand={bmsBrand}>
    <App />
    <Toaster />
  </BmsThemeProvider>
</BmsLocaleProvider>
```

| Web | Native |
| --- | --- |
| `className` | `style` and the theme (`useTheme()`) |
| `Dialog`, `ResponsivePanel` | `Dialog`, `Sheet` (bottom sheet, `bottomInset` for the safe area) |
| `Select` | `Select` (modal list picker, no search in v1) |
| `DateInput` | typed date field, no calendar popup in v1 |
| `ResultList` | `FlatList`-based `ResultList` |
| `@bmsuisse/datagrid` | not available; use `ResultList` + `ResultCard` |

Requirements: `react >= 19`, `react-native >= 0.89`, no native modules.
