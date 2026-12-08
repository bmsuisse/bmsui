import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  external: ["react", "react-dom"],
  // Hooks and event handlers need a client module; without the directive a Next/RSC server file importing the grid fails.
  banner: { js: '"use client";' },
});
