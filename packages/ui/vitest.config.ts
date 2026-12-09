import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // vitest 2 ships Vite 5 types while the package builds Storybook 11 on Vite 7: same plugin, two PluginOption types.
  // @ts-expect-error TS2769
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    css: true,
  },
});
