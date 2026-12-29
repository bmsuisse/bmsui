import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Files copied verbatim from packages/ui (see AGENTS.md, "ui-native sync").
const WEB = join(__dirname, "../../ui/src");
const NATIVE = join(__dirname, "../src");
const LIBS = ["dateField", "errorState", "intlCache", "numberField", "swissPhone", "timeField"].map((name) => `lib/${name}.ts`).concat("patterns/timestamp/formatRelativeTime.ts");

/** Relative paths of every file below `root/dir`, sorted. */
function filesUnder(root: string, dir: string): string[] {
  return (readdirSync(join(root, dir), { recursive: true }) as string[])
    .map((path) => join(dir, path))
    .filter((path) => statSync(join(root, path)).isFile())
    .sort();
}

const I18N = filesUnder(WEB, "i18n");

describe("verbatim copies of @bmsuisse/ui", () => {
  it("has exactly the web i18n files, no more and no fewer", () => {
    expect(filesUnder(NATIVE, "i18n")).toEqual(I18N);
  });

  it.each([...LIBS, ...I18N])("%s equals the web original", (file) => {
    expect(readFileSync(join(NATIVE, file), "utf8")).toBe(readFileSync(join(WEB, file), "utf8"));
  });
});
