import { appendFileSync, readFileSync } from "node:fs";
import { type Page, test } from "@playwright/test";

// Renders each story twice: as written, then with every text arg replaced by a long word with no
// break opportunity. Reports text that leaves its bordered/filled box, or page-wide sideways scroll,
// that only the long text causes.
const OUT = process.env.OUT!;
const BASE = "http://localhost:6108";
const LONG = "Ausserordentlichkeitsueberpruefungsverfahrensdokumentation-4711-0815-ABCDEFGHIJKL";
const SKIP = /^(href|src|url|id|testId|className|class|key|type|variant|size|tone|subTone|color|background|lang|locale|as|role|mode|align|side|format|currency|unit|inputMode|autoComplete|.*Color|.*Id|.*At|date|.*Date)$/;
const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const ids: string[] = Object.values(index.entries).filter((e: any) => e.type === "story").map((e: any) => e.id);
const shard = Number(process.env.SHARD ?? 0), shards = Number(process.env.SHARDS ?? 1);

const measure = (page: Page) =>
  page.evaluate(() => {
    const visible = (c: string) => c && c !== "transparent" && !/rgba\(.*, 0\)$/.test(c);
    const isBox = (el: Element) => {
      const s = getComputedStyle(el);
      return (parseFloat(s.borderRightWidth) > 0 && visible(s.borderRightColor)) || visible(s.backgroundColor);
    };
    const escapes: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim()) continue;
      const el = n.parentElement!;
      if (el.closest("script,style,[aria-hidden=true],.sb-wrapper,#storybook-docs")) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      const t = r.getBoundingClientRect();
      if (!t.width) continue;
      let box: Element | null = el;
      while (box && box !== document.body && !(box.id === "storybook-root") && !isBox(box)) box = box.parentElement;
      if (!box || box === document.body || box.id === "storybook-root") continue;
      const b = box.getBoundingClientRect();
      let right = t.right, left = t.left;
      for (let a: Element | null = el; a && a !== box.parentElement; a = a.parentElement)
        if (getComputedStyle(a).overflowX !== "visible") {
          const c = a.getBoundingClientRect(); right = Math.min(right, c.right); left = Math.max(left, c.left);
        }
      if (right > b.right + 2 || left < b.left - 2)
        escapes.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}: "${n.textContent.trim().slice(0, 30)}" +${Math.round(right - b.right)}px`);
    }
    return { escapes, hscroll: document.documentElement.scrollWidth > innerWidth + 1 };
  });

for (const [i, id] of ids.entries()) {
  if (i % shards !== shard) continue;
  test(id, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    await page.goto(`${BASE}/iframe.html?id=${id}&viewMode=story`);
    await page.waitForTimeout(500);
    const before = await measure(page);
    const stressed = await page.evaluate(
      async ({ id, LONG, SKIP }) => {
        const skip = new RegExp(SKIP);
        const w = window as any;
        const story = await w.__STORYBOOK_PREVIEW__.storyStoreValue.loadStory({ storyId: id });
        const paths: string[] = [];
        const swap = (v: any, key: string, path: string, depth: number): any => {
          if (typeof v === "string") {
            if (!v.trim() || skip.test(key) || /^(#|https?:|\/|rgb|hsl|var\()/.test(v)) return v;
            paths.push(path); return LONG;
          }
          if (depth > 3 || v == null || typeof v !== "object" || v.$$typeof || v instanceof Date) return v;
          if (Array.isArray(v)) return v.map((x, j) => swap(x, key, `${path}[${j}]`, depth + 1));
          if (Object.getPrototypeOf(v) !== Object.prototype) return v;
          return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x, k, `${path}.${k}`, depth + 1)]));
        };
        const updatedArgs = Object.fromEntries(Object.entries(story.initialArgs).map(([k, v]) => [k, swap(v, k, k, 0)]));
        if (paths.length) w.__STORYBOOK_ADDONS_CHANNEL__.emit("updateStoryArgs", { storyId: id, updatedArgs });
        return paths;
      },
      { id, LONG, SKIP: SKIP.source },
    );
    if (!stressed.length) { appendFileSync(`${OUT}/results.jsonl`, `${JSON.stringify({ id, stressed: [] })}\n`); return; }
    await page.waitForTimeout(500);
    const after = await measure(page);
    const fresh = after.escapes.filter((e) => !before.escapes.includes(e));
    const hit = fresh.length > 0 || (after.hscroll && !before.hscroll);
    if (hit || process.env.ALWAYS) await page.screenshot({ path: `${OUT}/${id}.png`, fullPage: true });
    appendFileSync(`${OUT}/results.jsonl`, `${JSON.stringify({ id, stressed, hit, escapes: fresh.slice(0, 6), hscroll: after.hscroll && !before.hscroll, errors })}\n`);
  });
}
