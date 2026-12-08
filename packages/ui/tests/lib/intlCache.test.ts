import { afterEach, describe, expect, it, vi } from "vitest";
import { longDayLabel, monthGrid } from "../../src/lib/calendar";
import { getDateTimeFormat, getNumberFormat } from "../../src/lib/intlCache";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("intlCache", () => {
  it("returns the same formatter for the same locale and options", () => {
    expect(getDateTimeFormat("de-CH", { weekday: "long" })).toBe(getDateTimeFormat("de-CH", { weekday: "long" }));
    expect(getNumberFormat("de-CH")).toBe(getNumberFormat("de-CH"));
  });

  it("keeps locales and options apart", () => {
    expect(getDateTimeFormat("de-CH", { weekday: "long" })).not.toBe(getDateTimeFormat("de-CH", { weekday: "short" }));
    expect(getDateTimeFormat("de-CH", { weekday: "long" })).not.toBe(getDateTimeFormat("fr-CH", { weekday: "long" }));
    expect(getNumberFormat("de-CH")).not.toBe(getNumberFormat("de-CH", { style: "percent" }));
  });

  it("formats like a fresh formatter", () => {
    const d = new Date(2026, 10, 10);
    const opts: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
    expect(getDateTimeFormat("de-CH", opts).format(d)).toBe(new Intl.DateTimeFormat("de-CH", opts).format(d));
    expect(getNumberFormat("de-CH").format(1234567.5)).toBe(new Intl.NumberFormat("de-CH").format(1234567.5));
  });

  it("does not cache a failed construction", () => {
    expect(() => getDateTimeFormat("not a locale!!")).toThrow(RangeError);
    expect(() => getDateTimeFormat("not a locale!!")).toThrow(RangeError);
  });

  it("builds one formatter for all 42 Calendar day labels", () => {
    const spy = vi.spyOn(Intl, "DateTimeFormat");
    const days = monthGrid("2026-11-01", 1).flat();
    days.forEach((iso) => longDayLabel(iso, "it-CH"));
    days.forEach((iso) => longDayLabel(iso, "it-CH"));
    expect(days).toHaveLength(42);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(longDayLabel("2026-11-10", "de-CH")).toBe("Dienstag, 10. November 2026");
  });
});
