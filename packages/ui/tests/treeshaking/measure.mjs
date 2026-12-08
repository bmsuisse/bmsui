// Builds the package like `bun run build` (no .d.ts) into a scratch dir, then bundles consumers that import a single
// export with esbuild, as an app would, and prints the minified sizes as JSON. Run in a child process by
// treeshaking.test.ts: esbuild does not work inside vitest's jsdom environment.
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SKIP_EXIT_CODE = 3;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
let esbuild;
let build;
try {
  // esbuild is a dependency of tsup (and vite), not of this package.
  esbuild = createRequire(require.resolve("tsup/package.json"))("esbuild");
  ({ build } = require("tsup"));
} catch {
  process.exit(SKIP_EXIT_CODE); // the build tooling is not installed: the test skips
}

// Inside the package so the bundled files resolve `@base-ui/react` etc. from packages/ui/node_modules and see
// `"sideEffects": false` from packages/ui/package.json, exactly as in a consumer's node_modules.
const out = mkdtempSync(join(root, "node_modules", ".treeshake-dist-"));
try {
  await build({ config: join(root, "tsup.config.ts"), dts: false, outDir: out, clean: false, sourcemap: false, silent: true });

  const cases = JSON.parse(process.argv[2]);
  const sizes = {};
  for (const name of cases) {
    const result = await esbuild.build({
      stdin: { contents: `import { ${name} } from ${JSON.stringify(join(out, "index.js"))}; console.log(${name});`, resolveDir: root },
      bundle: true,
      minify: true,
      format: "esm",
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "silent",
    });
    sizes[name] = { bytes: result.outputFiles[0].contents.length, text: result.outputFiles[0].text };
  }
  process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, { bytes: v.bytes, hasLocaleTexts: v.text.includes("Fertig") || v.text.includes("filter.operator") }]))));
} finally {
  rmSync(out, { recursive: true, force: true });
}
