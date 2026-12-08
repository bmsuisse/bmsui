# AGENTS.md

```
packages/ui/         @bmsuisse/ui        React primitives + composed patterns
packages/datagrid/   @bmsuisse/datagrid  React datagrid (TanStack Table v9)
python/datagrid/     bmsdna-datagrid     filter/sort contract -> SQL / Meilisearch
plugins/bmsui/       Claude Code plugin for apps that consume the packages
e2e/server/          FastAPI harness for packages/datagrid/e2e
```

## Where to look

- What exists / when to use it: `packages/ui/CATALOG.md`
- Exact props and signatures: `packages/*/api-report.md`, TSDoc in the source
- Usage and examples: `docs-site/docs/`, `packages/*/README.md`, `packages/ui/stories/`
- Running it: `packages/*/demo`, `bun run check`, `python/datagrid` (`uv run pytest`)

## Rules

- New `@bmsuisse/ui` export: add its line to `CATALOG.md` (`tests/catalog.test.ts` fails otherwise).
- Public API change: `bun run build && bun run api-report` and commit the result (CI diffs it).
- The filter contract exists twice, by hand: `packages/datagrid/src/filter/types.ts` and
  `python/datagrid/bmsdna/datagrid/filters.py`. A new operator goes in both, plus `evaluate.ts`,
  `sql.py` and `meili.py`.
- One query uses `sql.py` or `meili.py`, never both. `meili.py` raising `UnsupportedOperatorError`
  (substring/prefix/suffix, `ignoreCase` with equality) is intended: use Meilisearch's `q` instead.
- `ColumnDef.sortable` / `filterable` default to `false`; set them for the column to show a sort or filter control.
