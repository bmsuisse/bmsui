import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  external: ["react", "react-dom"],
  // The published `src` is not shipped, so embedded sources only bloat the tarball; the dist is unminified and readable.
  esbuildOptions(options) {
    options.sourcesContent = false;
  },
});
