import { test } from "@playwright/test";
test("probe", async ({ page }) => {
  await page.goto("http://localhost:6108/iframe.html?id=patterns-kpicard--default&viewMode=story");
  await page.waitForTimeout(800);
  console.log(await page.evaluate(async () => {
    const w = window as any; const p = w.__STORYBOOK_PREVIEW__;
    const s = await p.storyStoreValue.loadStory({ storyId: "patterns-kpicard--default" });
    return JSON.stringify({ keys: Object.keys(p).slice(0, 20), args: s.initialArgs, at: Object.fromEntries(Object.entries(s.argTypes).map(([k, v]: any) => [k, v.type?.name ?? v.control?.type])) }).slice(0, 1200);
  }));
});
