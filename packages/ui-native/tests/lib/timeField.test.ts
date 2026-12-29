import {
  formatTime,
  minutesToTime,
  parseTime,
  shiftTime,
  timePlaceholder,
  timeToMinutes,
  toTime,
  usesHour12,
} from "../../src/lib/timeField";

afterEach(() => jest.restoreAllMocks());

describe("usesHour12 / timePlaceholder", () => {
  it("tells 24 h from am/pm locales and caches the answer", () => {
    expect(usesHour12("de-CH")).toBe(false);
    expect(usesHour12("en-US")).toBe(true);
    expect(usesHour12("en-US")).toBe(true);
    expect(timePlaceholder("de-CH")).toBe("hh:mm");
    expect(timePlaceholder("en-US")).toBe("hh:mm am");
  });

  it("treats a locale Intl rejects as 24 h", () => {
    expect(usesHour12("not a locale")).toBe(false);
  });
});

describe("timeToMinutes / minutesToTime / toTime", () => {
  it.each([
    ["09:30", 570],
    ["00:00", 0],
    ["23:59", 1439],
    ["09:30:15", 570],
    ["09:30:15.5", 570],
  ])("reads %s as %i minutes", (value, minutes) => {
    expect(timeToMinutes(value)).toBe(minutes);
  });

  it.each([undefined, "", "24:00", "09:60", "9:30", "noon"])("rejects %p", (value) => {
    expect(timeToMinutes(value)).toBeNull();
  });

  it("clamps and pads minutes", () => {
    expect(minutesToTime(570)).toBe("09:30");
    expect(minutesToTime(-5)).toBe("00:00");
    expect(minutesToTime(5000)).toBe("23:59");
    expect(minutesToTime(60.4)).toBe("01:00");
  });

  it("takes the time part of datetimes", () => {
    expect(toTime("2026-02-03T14:30")).toBe("14:30");
    expect(toTime("2026-02-03 14:30:59")).toBe("14:30");
    expect(toTime("14:30")).toBe("14:30");
    expect(toTime("")).toBe("");
    expect(toTime(undefined)).toBe("");
    expect(toTime("later")).toBe("");
  });
});

describe("formatTime", () => {
  it("formats 24 h and 12 h clocks", () => {
    expect(formatTime("14:30", "de-CH")).toBe("14:30");
    expect(formatTime("14:30", "en-US")).toBe("2:30 PM");
    expect(formatTime("00:05", "en-US")).toBe("12:05 AM");
    expect(formatTime("12:00", "en-US")).toBe("12:00 PM");
    expect(formatTime("", "de-CH")).toBe("");
  });
});

describe("parseTime", () => {
  it.each([
    ["9", "09:00"],
    ["930", "09:30"],
    ["0930", "09:30"],
    ["9:30", "09:30"],
    ["09.30", "09:30"],
    ["9,30", "09:30"],
    ["9h30", "09:30"],
    ["9:30:15", "09:30"],
    ["9:30 pm", "21:30"],
    ["12am", "00:00"],
    ["12 pm", "12:00"],
    ["9 a.m.", "09:00"],
    ["  14:05 ", "14:05"],
  ])("reads %p as %s", (text, time) => {
    expect(parseTime(text)).toBe(time);
  });

  it.each(["", "abc", "24:00", "9:60", "13pm", "0am", "12345", "9:3x"])("rejects %p", (text) => {
    expect(parseTime(text)).toBeNull();
  });
});

describe("shiftTime", () => {
  it("steps inside the day and the bounds", () => {
    expect(shiftTime("09:30", 15)).toBe("09:45");
    expect(shiftTime("09:30", -600)).toBe("00:00");
    expect(shiftTime("09:30", 60, "08:00", "10:00")).toBe("10:00");
    expect(shiftTime("09:30", -90, "09:00", "10:00")).toBe("09:00");
    expect(shiftTime("garbage", 5)).toBe("00:05");
  });
});
