// Screenshots of selected Storybook stories (light + dark) into
// packages/ui/stories/screenshots. Run `bun run build-storybook` in
// packages/ui first, then `bun run scripts/storybook-screenshots.ts`.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "..");
const STATIC_DIR = path.join(ROOT, "packages/ui/storybook-static");
const OUT_DIR = path.join(ROOT, "packages/ui/stories/screenshots");

interface Shot {
  name: string;
  id: string;
  /** Click this button first (for stories that open a sheet). */
  open?: string;
  /** Selectors that must be visible before shooting (stories that open portaled content on mount). */
  waitFor?: string[];
  /** Turn on the liquid-glass theme (`glass:on` global) -> adds `.liquid-glass` on <html>. */
  glass?: boolean;
  /** Override the full-page default (full page unless `open` is set). */
  fullPage?: boolean;
  width?: number;
  height?: number;
}

const SHOTS: Shot[] = [
  { name: "score-badge", id: "patterns-scorebadge--high" },
  { name: "score-badge-ranks", id: "patterns-scorebadge--ranks" },
  { name: "facet-filter", id: "patterns-facetfilter--preselected", width: 420, height: 760 },
  { name: "active-chips", id: "patterns-facetfilter--with-active-chips", width: 420, height: 880 },
  { name: "facet-collapsible", id: "patterns-facetfilter--collapsible-and-single", width: 420, height: 520 },
  { name: "facet-data-types", id: "patterns-facetfilter--data-types", width: 440, height: 900 },
  { name: "facet-loading", id: "patterns-facetfilter--loading", width: 360, height: 420 },
  { name: "facet-german", id: "patterns-facetfilter--german", width: 420, height: 760 },
  { name: "empty-state", id: "patterns-emptystate--default", width: 520, height: 320 },
  { name: "status-badges", id: "patterns-statusbadge--all-tones", width: 480, height: 120 },
  { name: "facet-dropdown", id: "patterns-facetfilter--dropdown", width: 420, height: 420 },
  { name: "facet-load-more", id: "patterns-facetfilter--load-more", width: 420, height: 780 },
  { name: "result-card", id: "patterns-resultcard--product-list", width: 560, height: 360 },
  { name: "search-bar-actions", id: "patterns-searchbar--with-actions", width: 520, height: 140 },
  { name: "filter-sheet", id: "patterns-filtersheet--with-apply", open: "Filters", width: 900, height: 640 },
  { name: "filter-sheet-mobile", id: "patterns-filtersheet--with-apply", open: "Filters", width: 390, height: 720 },
  // Liquid glass theme (themes/liquid-glass.css). Fixed backdrop, so viewport-sized shots
  // for the stories that open overlays on mount.
  { name: "liquid-glass-surfaces", id: "themes-liquid-glass--surfaces", glass: true, fullPage: false, width: 1100, height: 500 },
  {
    name: "liquid-glass-dialog",
    id: "themes-liquid-glass--dialog-open",
    glass: true,
    fullPage: false,
    waitFor: ["[role=dialog]"],
    width: 900,
    height: 640,
  },
  {
    name: "liquid-glass-menus",
    id: "themes-liquid-glass--menus",
    glass: true,
    fullPage: false,
    waitFor: ["[role=listbox]", "[role=menu]"],
    width: 900,
    height: 560,
  },
  {
    name: "liquid-glass-sheet",
    id: "themes-liquid-glass--sheet-open",
    glass: true,
    fullPage: false,
    waitFor: ["[role=dialog]"],
    width: 900,
    height: 640,
  },
];

const server = Bun.serve({
  port: 0,
  async fetch(req) {
    const url = new URL(req.url);
    const file = Bun.file(path.join(STATIC_DIR, url.pathname === "/" ? "index.html" : url.pathname));
    return (await file.exists()) ? new Response(file) : new Response("not found", { status: 404 });
  },
});

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch();
try {
  for (const theme of ["light", "dark"] as const) {
    for (const shot of SHOTS) {
      const page = await browser.newPage({
        viewport: { width: shot.width ?? 600, height: shot.height ?? 300 },
        deviceScaleFactor: 2,
      });
      await page.goto(
        `http://localhost:${server.port}/iframe.html?id=${shot.id}&viewMode=story&globals=theme:${theme}${shot.glass ? ";glass:on" : ""}`,
      );
      await page.waitForSelector("#storybook-root > *", { timeout: 15_000 });
      if (shot.open) {
        await page.getByRole("button", { name: new RegExp(shot.open) }).click();
        await page.getByRole("dialog").waitFor();
      }
      for (const selector of shot.waitFor ?? []) {
        await page.locator(selector).first().waitFor({ state: "visible", timeout: 15_000 });
      }
      // Glass stories open Radix layers on mount (portal, then position + fade/slide in).
      await page.waitForTimeout(shot.glass ? 900 : 400);
      await page.screenshot({
        path: path.join(OUT_DIR, `${shot.name}-${theme}.png`),
        fullPage: shot.fullPage ?? !shot.open,
      });
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.stop();
}
console.log(`wrote screenshots to ${OUT_DIR}`);
