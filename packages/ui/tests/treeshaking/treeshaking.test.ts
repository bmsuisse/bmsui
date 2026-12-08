import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * A consumer that imports one export must not pay for the rest of the package. These budgets are the sizes measured
 * when the test was written plus about 25%; a failure means something kept alive code it should not (typically a
 * module-level call without `/* @__PURE__ *\/`, or an assignment such as `X.displayName = ...`).
 * Sizes are minified esbuild bundles including React (about 8 KB) and tailwind-merge (about 20 KB).
 */
const BUDGET_BYTES: Record<string, number> = {
  Button: 47_000,
  Badge: 30_000,
  Input: 39_000,
  Table: 38_000,
  Tabs: 60_000,
  Avatar: 42_000,
  cn: 27_000,
};

let sizes: Record<string, { bytes: number; hasLocaleTexts: boolean }> | undefined;

beforeAll(() => {
  const here = dirname(fileURLToPath(import.meta.url));
  try {
    const stdout = execFileSync(process.execPath, [join(here, "measure.mjs"), JSON.stringify(Object.keys(BUDGET_BYTES))], {
      encoding: "utf8",
      cwd: join(here, "../.."),
      maxBuffer: 16 * 1024 * 1024,
    });
    sizes = JSON.parse(stdout);
  } catch (error) {
    // Skip rather than fail where tsup/esbuild are not installed (e.g. a consumer running the tests from a tarball).
    if (error instanceof Error && /Cannot find module/.test(error.message)) sizes = undefined;
    else throw error;
  }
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
