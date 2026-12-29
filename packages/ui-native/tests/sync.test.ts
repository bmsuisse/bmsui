import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Files copied verbatim from packages/ui (see AGENTS.md, "ui-native sync").
const WEB = join(__dirname, "../../ui/src");
const NATIVE = join(__dirname, "../src");
const COPIES = [
  "lib/dateField.ts",
  "lib/errorState.ts",
  "lib/intlCache.ts",
  "lib/numberField.ts",
  "lib/swissPhone.ts",
  "lib/timeField.ts",
  "i18n/messages.ts",
  "i18n/locale.tsx",
  ...readdirSync(join(WEB, "i18n/locales")).map((file) => `i18n/locales/${file}`),
];

describe("verbatim copies of @bmsuisse/ui", () => {
  it.each(COPIES)("%s equals the web original", (file) => {
    expect(readFileSync(join(NATIVE, file), "utf8")).toBe(readFileSync(join(WEB, file), "utf8"));
  });

  it("has no extra locale the web package lacks", () => {
    expect(readdirSync(join(NATIVE, "i18n/locales")).sort()).toEqual(readdirSync(join(WEB, "i18n/locales")).sort());
  });

  it("copies nothing that does not exist in the web package", () => {
    for (const file of COPIES) expect(existsSync(join(NATIVE, file))).toBe(true);
  });
});
