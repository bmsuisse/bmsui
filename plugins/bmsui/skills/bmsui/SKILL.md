---
name: bmsui
description: "Use when building or changing React or React Native UI in a project that depends on @bmsuisse/ui, @bmsuisse/ui-native or @bmsuisse/datagrid (OneSales, OneDocs, CCMT, master-data apps): choosing components, adding dialogs, forms, tables, toasts, empty/error/loading states, dates, search, or navigation."
---

`@bmsuisse/ui` and `@bmsuisse/datagrid` (web) and `@bmsuisse/ui-native` (React Native, rule 8) are the shared component libraries for these apps. Use them before writing a local component.

1. Check `node_modules/@bmsuisse/ui/dist/index.d.ts` (and the docs/Storybook linked from its README) before building anything. If an export covers it, import it from `@bmsuisse/ui`.
2. Tables with sorting, filtering, paging, grouping, editing or trees: `@bmsuisse/datagrid` (`DataGrid`, `TreeDataGrid`). Read its README in `node_modules/@bmsuisse/datagrid/`.
3. Prefer the composed patterns over raw primitives: `AsyncBoundary` for fetched data, `FormField` around every control, `FormModal`/`ConfirmDialog`/`ResponsivePanel` over raw `Dialog`, `DateInput` over `<input type="date">`, `toast(...)` + one `<Toaster />` for notices, `EmptyState`/`FilteredEmptyState`/`ErrorState` for empty and failed states.
4. User-facing strings: these components take English defaults and a `labels` (or `*Label`) prop. Pass the app's translations through it; don't fork the component to translate it.
5. If the app already has a local copy of something exported by the library (e.g. `components/ui/EmptyState.tsx`), migrate call sites to the library version when you touch them, and delete the local copy once unused.
6. `@bmsuisse/ui` needs React 19. Its primitives run on Base UI but keep Radix's API (`asChild`, `onSelect`, `data-state`); don't add `@radix-ui/*` packages next to it.
7. If nothing fits, build it locally in the app. If it's generic and likely needed by another app too, mention that it's a candidate for bmsui (https://github.com/bmsuisse/bmsui).
8. React Native apps: use `@bmsuisse/ui-native` (same names and props, themed with `BmsThemeProvider`, no datagrid). The web components do not run on React Native.
