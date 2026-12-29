import { formatSwissPhone, normalizePhone } from "../../src/lib/swissPhone";

describe("formatSwissPhone", () => {
  it.each([
    "079 123 45 67",
    "0791234567",
    "0041791234567",
    "+41791234567",
    "+41 (0)79 123 45 67",
    "079/123.45.67",
    "+41-79-123-45-67",
  ])("canonicalises %p", (value) => {
    expect(formatSwissPhone(value)).toBe("+41 79 123 45 67");
  });

  it.each(["+49 170 1234567", "079 123 45", "079 123 45 678", "abc", "+41 79 123 45 6x"])("leaves %p as typed", (value) => {
    expect(formatSwissPhone(value)).toBe(value);
  });

  it("returns blank input trimmed", () => {
    expect(formatSwissPhone("   ")).toBe("");
    expect(formatSwissPhone("")).toBe("");
  });
});

describe("normalizePhone", () => {
  it("formats Swiss numbers and tidies the rest", () => {
    expect(normalizePhone("079 123 45 67")).toBe("+41 79 123 45 67");
    expect(normalizePhone("  +49   170  1234567 ")).toBe("+49 170 1234567");
    expect(normalizePhone("")).toBe("");
  });
});
