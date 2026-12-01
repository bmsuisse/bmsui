import { type Page, test } from "@playwright/test";

const OUT = process.env.OUT!;
const builds = { before: "http://localhost:6107", after: "http://localhost:6108" };
const btn = (p: Page) => p.locator("#storybook-root button").first();
const pause = (p: Page) => p.waitForTimeout(450);

const scenes: [string, string, (p: Page) => Promise<void>][] = [
  ["dialog", "primitives-dialog--default", async (p) => { await btn(p).click(); await p.getByRole("dialog").waitFor(); await p.mouse.move(2, 2); }],
  ["sheet", "primitives-sheet--right", async (p) => { await btn(p).click(); await p.getByRole("dialog").waitFor(); await p.mouse.move(2, 2); }],
  ["select", "primitives-select--grouped", async (p) => { await p.getByRole("combobox").first().click(); await p.getByRole("option").first().waitFor(); await p.mouse.move(2, 2); }],
  ["dropdown-submenu", "primitives-dropdownmenu--with-submenu", async (p) => { await btn(p).click(); await p.locator('[role=menuitem][aria-haspopup=menu]').first().hover(); await p.waitForTimeout(300); }],
  ["dropdown-checkbox-radio", "primitives-dropdownmenu--checkbox-and-radio", async (p) => { await btn(p).click(); await p.getByRole("menu").waitFor(); await p.mouse.move(2, 2); }],
  ["context-menu", "primitives-contextmenu--default", async (p) => { await p.getByText(/Right-click/).click({ button: "right" }); await p.getByRole("menu").waitFor(); }],
  ["tooltip", "primitives-tooltip--default", async (p) => { await btn(p).hover(); await p.waitForTimeout(1200); }],
  ["popover", "primitives-popover--with-form", async (p) => { await btn(p).click(); await p.mouse.move(2, 2); }],
  ["hover-card", "primitives-hovercard--default", async (p) => { await btn(p).hover(); await p.waitForTimeout(900); }],
  ["tabs", "primitives-tabs--with-disabled-tab", async () => {}],
  ["accordion", "patterns-accordion--card", async () => {}],
  ["collapsible-section", "patterns-collapsiblesection--card", async () => {}],
  ["checkbox", "primitives-checkbox--indeterminate", async () => {}],
  ["switch", "primitives-switch--default", async () => {}],
  ["radio-group", "primitives-radiogroup--default", async () => {}],
  ["slider", "primitives-slider--range", async () => {}],
  ["scroll-area", "primitives-scrollarea--vertical", async () => {}],
  ["combobox", "patterns-combobox--single", async (p) => { await p.getByRole("combobox").first().click(); await p.mouse.move(2, 2); }],
  ["command-palette", "patterns-commandpalette--default", async () => {}],
  ["datagrid-column-selector", "datagrid-columnselector--grouped", async (p) => { await btn(p).click(); await p.mouse.move(2, 2); }],
  ["datagrid-always-edit", "datagrid-cellediting--always-edit", async () => {}],
  ["guided-choice", "patterns-guidedchoice--product-review", async () => {}],
];

for (const theme of ["light", "dark"] as const)
  for (const [name, id, act] of scenes)
    for (const [label, base] of Object.entries(builds)) {
      if (name === "guided-choice" && label === "before") continue;
      test(`${theme} ${name} ${label}`, async ({ page }) => {
        await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
        await page.locator("#storybook-root > *").first().waitFor();
        await page.waitForTimeout(300);
        await act(page).catch((e) => console.log(`ACTION FAILED ${label} ${name}: ${String(e).slice(0, 120)}`));
        await pause(page);
        await page.screenshot({ path: `${OUT}/${name}-${theme}-${label}.png` });
      });
    }
