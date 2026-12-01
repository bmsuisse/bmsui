import { defineConfig } from "@playwright/test";
export default defineConfig({ testDir: ".", testMatch: process.env.SPEC ?? "shots.spec.ts", workers: 4, reporter: "list",
  use: { viewport: { width: 900, height: 620 }, deviceScaleFactor: 1 } });
