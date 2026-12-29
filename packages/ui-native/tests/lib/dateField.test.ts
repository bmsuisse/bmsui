import {
  datePlaceholder,
  formatIsoDay,
  layoutOf,
  parseIsoDay,
  shiftIsoDay,
  toLocalIsoDateTime,
  toLocalIsoDay,
} from "../../src/lib/dateField";

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("layoutOf / datePlaceholder", () => {
  it("knows the field order of a locale and caches it", () => {
    expect(layoutOf("de-CH")).toEqual({ order: ["day", "month", "year"], separator: "." });
    expect(layoutOf("de-CH")).toBe(layoutOf("de-CH"));
    expect(layoutOf("en-US").order).toEqual(["month", "day", "year"]);
    expect(datePlaceholder("de-CH")).toBe("dd.mm.yyyy");
    expect(datePlaceholder("en-US")).toBe("mm/dd/yyyy");
  });

  it.each([
    ["without a literal", [{ type: "day", value: "03" }]],
    [
      "with a blank literal",
      [
        { type: "day", value: "03" },
        { type: "literal", value: " " },
      ],
    ],
  ])("falls back to a dot %s", (_name, parts) => {
    jest.spyOn(Intl, "DateTimeFormat").mockImplementation((() => ({ formatToParts: () => parts })) as never);
    expect(layoutOf(`xx-${_name}`).separator).toBe(".");
  });
});

describe("formatIsoDay", () => {
  it("formats ISO days and the date part of datetimes", () => {
    expect(formatIsoDay("2026-02-03", "de-CH")).toBe("03.02.2026");
    expect(formatIsoDay("2026-02-03T10:00", "en-US")).toBe("02/03/2026");
    expect(formatIsoDay("2026-02-03 10:00", "de-CH")).toBe("03.02.2026");
  });

  it("returns an empty string for anything else", () => {
    expect(formatIsoDay("", "de-CH")).toBe("");
    expect(formatIsoDay("3.2.2026", "de-CH")).toBe("");
  });
});

describe("parseIsoDay", () => {
  it.each([
    ["03.02.2026", "de-CH", "2026-02-03"],
    ["3.2.2026", "de-CH", "2026-02-03"],
    ["3. 2. 2026", "de-CH", "2026-02-03"],
    ["3/2/2026", "de-CH", "2026-02-03"],
    ["3-2-2026.", "de-CH", "2026-02-03"],
    ["02/03/2026", "en-US", "2026-02-03"],
    ["03022026", "de-CH", "2026-02-03"],
    ["030226", "de-CH", "2026-02-03"],
    ["2026-2-3", "de-CH", "2026-02-03"],
    ["2026-02-03T10:00", "en-US", "2026-02-03"],
    ["  2026-02-03 10:00  ", "de-CH", "2026-02-03"],
  ])("reads %s (%s) as %s", (text, locale, iso) => {
    expect(parseIsoDay(text, locale)).toBe(iso);
  });

  it("expands two-digit years around today", () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 5, 15));
    expect(parseIsoDay("1.2.26", "de-CH")).toBe("2026-02-01");
    expect(parseIsoDay("1.2.46", "de-CH")).toBe("2046-02-01");
    expect(parseIsoDay("1.2.47", "de-CH")).toBe("1947-02-01");
    expect(parseIsoDay("1.2.99", "de-CH")).toBe("1999-02-01");
  });

  it.each(["", "abc", "31.02.2026", "32.01.2026", "1.13.2026", "12345", "1.2", "0.1.2026", "01.02.0999", "2026-13-01"])(
    "rejects %p",
    (text) => {
      expect(parseIsoDay(text, "de-CH")).toBeNull();
    },
  );
});

describe("toLocalIsoDay / toLocalIsoDateTime", () => {
  it("uses the local calendar day", () => {
    expect(toLocalIsoDay(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
    expect(toLocalIsoDateTime(new Date(2026, 0, 5, 7, 4))).toBe("2026-01-05T07:04");
  });
});

describe("shiftIsoDay", () => {
  it.each([
    ["2026-01-31", { months: 1 }, "2026-02-28"],
    ["2024-01-31", { months: 1 }, "2024-02-29"],
    ["2026-01-01", { months: -1 }, "2025-12-01"],
    ["2026-12-31", { days: 1 }, "2027-01-01"],
    ["2026-03-01", { days: -1 }, "2026-02-28"],
    ["2026-03-10", { months: 12, days: 2 }, "2027-03-12"],
    ["2026-03-10", {}, "2026-03-10"],
  ])("moves %s by %j to %s", (iso, by, expected) => {
    expect(shiftIsoDay(iso, by)).toBe(expected);
  });

  it("returns the input when it isn't an ISO day or the result leaves 1000-9999", () => {
    expect(shiftIsoDay("soon", { days: 1 })).toBe("soon");
    expect(shiftIsoDay("9999-12-31", { days: 1 })).toBe("9999-12-31");
    expect(shiftIsoDay("1000-01-01", { days: -1 })).toBe("1000-01-01");
  });
});
