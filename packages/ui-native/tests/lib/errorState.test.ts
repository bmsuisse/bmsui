import { toErrorInfo } from "../../src/lib/errorState";

describe("toErrorInfo", () => {
  it.each([undefined, null, false, ""])("has no error for %p", (input) => {
    expect(toErrorInfo(input)).toBeUndefined();
  });

  it("wraps a string as the message", () => {
    expect(toErrorInfo("boom")).toEqual({ message: "boom" });
  });

  it("reads an Error's message and stack", () => {
    const error = new Error("nope");
    expect(toErrorInfo(error)).toEqual({ message: "nope", details: error.stack });
    expect(toErrorInfo(new Error(""))?.message).toBeUndefined();
  });

  it("passes ErrorInfo objects through", () => {
    expect(toErrorInfo({ title: "T", message: "M", details: "D" })).toEqual({ title: "T", message: "M", details: "D" });
    expect(toErrorInfo({ details: "D" })).toEqual({ title: undefined, message: undefined, details: "D" });
  });

  it("falls back for unknown shapes", () => {
    expect(toErrorInfo({ code: 1 })).toEqual({ message: "Unknown error" });
    expect(toErrorInfo({ code: 1 }, "Fehler")).toEqual({ message: "Fehler" });
    expect(toErrorInfo(42)).toEqual({ message: "42" });
    const hostile = Object.assign(() => {}, {
      toString: () => {
        throw new Error("no string form");
      },
    });
    expect(toErrorInfo(hostile)).toEqual({ message: "Unknown error" });
  });
});
