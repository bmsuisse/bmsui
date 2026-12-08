import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * A consumer that imports one export must not pay for the rest of the package. These budgets are the sizes measured
 * when the test was written plus about 25%; a failure means something kept alive code it should not (typically a
 * module-level call without `/* @__PURE__ *\/`, or an assignment such as `X.displayName = ...`).
 * Sizes are minified esbuild bundles including React (about 8 KB) and tailwind-merge 3 (about 30 KB).
 */
const BUDGET_BYTES: Record<string, number> = {
  Button: 60_000,
  Badge: 42_500,
  Input: 52_000,
  Table: 51_500,
  Tabs: 60_000,
  Avatar: 54_500,
  cn: 39_000,
};

const SKIP_EXIT_CODE = 3;
let sizes: Record<string, { bytes: number; hasLocaleTexts: boolean }> | undefined;

beforeAll(() => {
  const here = dirname(fileURLToPath(import.meta.url));
  const result = spawnSync(process.execPath, [join(here, "measure.mjs"), JSON.stringify(Object.keys(BUDGET_BYTES))], {
    encoding: "utf8",
    cwd: join(here, "../.."),
    maxBuffer: 16 * 1024 * 1024,
  });
  // Exit code 3: tsup/esbuild are not installed (e.g. tests run from a tarball), so there is nothing to measure.
  if (result.status === SKIP_EXIT_CODE) return;
  if (result.status !== 0) throw new Error(`measure.mjs failed (${result.status}): ${result.stderr}`);
  sizes = JSON.parse(result.stdout);
}, 120_000);

describe("tree-shaking", () => {
  for (const [name, budget] of Object.entries(BUDGET_BYTES)) {
    it(`${name} alone stays under ${budget} bytes`, (ctx) => {
      if (!sizes) return ctx.skip();
      expect(sizes[name]?.bytes).toBeLessThan(budget);
    });
  }

  it("a component without texts does not bundle the built-in translations", (ctx) => {
    if (!sizes) return ctx.skip();
    expect(sizes.Button?.hasLocaleTexts).toBe(false);
    expect(sizes.Badge?.hasLocaleTexts).toBe(false);
  });
});
