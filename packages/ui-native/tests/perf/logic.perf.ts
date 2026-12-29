import { formatMessage } from "../../src/i18n/messages";
import { formatIsoDay, parseIsoDay } from "../../src/lib/dateField";
import { formatLocaleNumber, parseLocaleNumber } from "../../src/lib/numberField";
import { medianMs, report } from "./measure";

const N = 5_000;

// Budgets are ~20x the measured median on a laptop: they catch an accidentally quadratic or uncached path, not noise.
describe("logic microbenchmarks", () => {
  it("formatMessage: plural + placeholders", () => {
    const ms = medianMs(() => {
      for (let i = 0; i < N; i++) formatMessage({ one: "{count} item", other: "{count} items" }, "de-CH", { count: i % 3 });
    });
    report(`formatMessage x${N}`, ms);
    expect(ms).toBeLessThan(150);
  });

  it("number format and parse reuse cached Intl formatters", () => {
    const ms = medianMs(() => {
      for (let i = 0; i < N; i++) formatLocaleNumber(1234.5 + i, "de-CH", { decimals: 2 });
      for (let i = 0; i < N; i++) parseLocaleNumber("1'234.50", "de-CH");
    });
    report(`number format+parse x${N}`, ms);
    expect(ms).toBeLessThan(300);
  });

  it("date format and parse", () => {
    const ms = medianMs(() => {
      for (let i = 0; i < N; i++) formatIsoDay("2026-12-29", "de-CH");
      for (let i = 0; i < N; i++) parseIsoDay("29.12.2026", "de-CH");
    });
    report(`date format+parse x${N}`, ms);
    expect(ms).toBeLessThan(300);
  });
});
