# AGENTS.md

```
packages/ui/         @bmsuisse/ui        React primitives + composed patterns
packages/datagrid/   @bmsuisse/datagrid  React datagrid (TanStack Table v9)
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

Before opening or publishing a PR, run an automated code review on your diff and fix what it finds.
