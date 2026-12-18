import { expect, type Page, test } from "@playwright/test";

// Behaviour of `TableShell fill="lg"` + `useFillBodyHeight` in the built Storybook: from `lg` (1024px) up the panel
// runs to the bottom of the viewport with the same 16px margin as on the other sides and the rows scroll inside it;
// below `lg` it keeps its natural height and the page scrolls. Both stories are fullscreen pages.
const STORIES = [
  { name: "plain scroller", id: "patterns-tableshell--fill-from-lg" },
  { name: "virtualised DataGrid", id: "datagrid-fill-the-page-height--data-grid-fills-the-page" },
];
const MARGIN = 16;

async function open(page: Page, id: string, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  await page.waitForSelector("[data-table-shell] [data-slot=table-shell-body] *", { timeout: 15_000 });
  await page.waitForTimeout(400);
}

const measure = (page: Page) =>
  page.evaluate(() => {
    const shell = document.querySelector("[data-table-shell]")!.getBoundingClientRect();
    const body = document.querySelector("[data-table-shell] [data-slot=table-shell-body]")!;
    const scrollers = [body, ...body.querySelectorAll("*")].filter((el) => {
      const o = getComputedStyle(el).overflowY;
      return (o === "auto" || o === "scroll") && el.scrollHeight > el.clientHeight + 1;
    });
    return {
      left: Math.round(shell.left),
      right: Math.round(innerWidth - shell.right),
      top: Math.round(shell.top),
      bottom: Math.round(innerHeight - shell.bottom),
      shellHeight: Math.round(shell.height),
      pageScrolls: document.documentElement.scrollHeight > innerHeight + 1,
      sideways: document.documentElement.scrollWidth > innerWidth + 1,
      innerScrolls: scrollers.length > 0,
    };
  });

for (const story of STORIES) {
  test.describe(story.name, () => {
    for (const [w, h] of [
      [1024, 768],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
    ] as const) {
      test(`${w}x${h}: panel ends ${MARGIN}px above the bottom, rows scroll inside, page does not scroll`, async ({ page }) => {
        await open(page, story.id, w, h);
        const m = await measure(page);
        expect(m).toMatchObject({ left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN, pageScrolls: false, sideways: false, innerScrolls: true });
      });
    }

    for (const [w, h] of [
      [375, 812],
      [768, 1024],
      [1023, 800],
    ] as const) {
      test(`${w}x${h}: below lg the table keeps its natural height and the page scrolls`, async ({ page }) => {
        await open(page, story.id, w, h);
        const m = await measure(page);
        expect(m.pageScrolls).toBe(true);
        expect(m.innerScrolls).toBe(false);
        expect(m.sideways).toBe(false);
        expect(m.shellHeight).toBeGreaterThan(h);
      });
    }

    test("short viewport (1024x250): the 280px floor wins and the page scrolls instead of squeezing the table", async ({ page }) => {
      // 250 - 2x16 decorator margin = 218px of page height, well below the 280px floor
      await open(page, story.id, 1024, 250);
      const m = await measure(page);
      expect(m.shellHeight).toBeGreaterThanOrEqual(280);
      expect(m.pageScrolls).toBe(true);
    });

    test("resizing across the breakpoint switches between flow and fill", async ({ page }) => {
      await open(page, story.id, 1440, 900);
      expect((await measure(page)).bottom).toBe(MARGIN);
      await page.setViewportSize({ width: 800, height: 900 });
      await expect.poll(async () => (await measure(page)).innerScrolls).toBe(false);
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect.poll(async () => (await measure(page)).bottom).toBe(MARGIN);
    });
  });
}
