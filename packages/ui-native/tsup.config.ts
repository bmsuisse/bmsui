import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/**/*.{ts,tsx}", "!src/**/*.{test,spec}.{ts,tsx}"],
  dts: { entry: "src/index.ts" },
  format: ["esm"],
  sourcemap: true,
  clean: true,
  splitting: true,
  external: ["react", "react-native"],
  esbuildOptions(options) {
    options.sourcesContent = false;
  },
});
