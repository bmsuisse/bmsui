import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrendDelta } from "../../../src/patterns/trend-delta/TrendDelta";

describe("TrendDelta", () => {
  it("colours a rise green and a fall red, inverted when lower is better", () => {
    const { container, rerender } = render(<TrendDelta value={4} suffix="vs PY" />);
    expect(container.textContent).toBe("▲+4% (better)vs PY");
    expect(container.querySelector(".text-emerald-700")).not.toBeNull();
    rerender(<TrendDelta value={-8} />);
    expect(container.querySelector(".text-red-700")?.textContent).toBe("▼−8% (worse)");
    rerender(<TrendDelta value={-8} invert />);
    expect(container.querySelector(".text-emerald-700")).not.toBeNull();
    rerender(<TrendDelta value={0} />);
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "flat");
    expect(container.textContent).toBe("0%");
  });

  it("formats the size with the locale or a custom format", () => {
    const { container, rerender } = render(<TrendDelta value={1.5} locale="de-DE" />);
    expect(container.textContent).toContain("1,5%");
    rerender(<TrendDelta value={-1.9} format={(abs) => `${abs} pt`} />);
    expect(container.textContent).toContain("1.9 pt");
    // A custom format gets the unrounded size (fractions, currency).
    rerender(<TrendDelta value={0.0312} format={(abs) => `${(abs * 100).toFixed(2)}%`} />);
    expect(container.textContent).toContain("3.12%");
  });
});

describe("TrendDelta edge values", () => {
  it("is flat for changes that round to 0 and shows a dash for non-finite values", () => {
    const { container, rerender } = render(<TrendDelta value={0.04} />);
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "flat");
    expect(container.textContent).toBe("0%");
    rerender(<TrendDelta value={-0.05} />);
    expect(container.querySelector("[data-trend]")).toHaveAttribute("data-trend", "down");
    rerender(<TrendDelta value={Number.NaN} />);
    expect(container.textContent).toBe("—");
  });
});
