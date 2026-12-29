import { getDateTimeFormat, getNumberFormat } from "../../src/lib/intlCache";

afterEach(() => {
  jest.restoreAllMocks();
});

describe("intlCache", () => {
  it("returns the same formatter for the same locale and options", () => {
    expect(getDateTimeFormat("de-CH", { weekday: "long" })).toBe(getDateTimeFormat("de-CH", { weekday: "long" }));
    expect(getNumberFormat("de-CH")).toBe(getNumberFormat("de-CH"));
    expect(getNumberFormat("de-CH", { style: "percent" })).toBe(getNumberFormat("de-CH", { style: "percent" }));
  });

  it("keeps formatters of different locales or options apart", () => {
    expect(getNumberFormat("de-CH")).not.toBe(getNumberFormat("fr-CH"));
    expect(getDateTimeFormat("de-CH", { month: "long" })).not.toBe(getDateTimeFormat("de-CH", { month: "short" }));
  });

  it("constructs each formatter once", () => {
    const spy = jest.spyOn(Intl, "NumberFormat");
    getNumberFormat("it-CH", { maximumFractionDigits: 3 });
    getNumberFormat("it-CH", { maximumFractionDigits: 3 });
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

it("clears the cache once it holds 100 entries", () => {
  const first = getNumberFormat("de-CH", { maximumFractionDigits: 0 });
  for (let i = 1; i <= 100; i++) getNumberFormat("de-CH", { minimumFractionDigits: 0, maximumFractionDigits: i % 20, minimumIntegerDigits: (i % 21) + 1 });
  getNumberFormat("de-CH", { maximumFractionDigits: 1, useGrouping: false });
  expect(getNumberFormat("de-CH", { maximumFractionDigits: 0 })).not.toBe(first);
});
