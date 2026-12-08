import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarList } from "../../../src/patterns/bar-list/BarList";

describe("BarList", () => {
  it("scales bars to the largest value unless max is given", () => {
    const items = [{ label: "A", value: 50 }, { label: "B", value: 100, valueLabel: "€100k" }];
    const { container, rerender } = render(<BarList items={items} locale="de-CH" />);
    const widths = () => [...container.querySelectorAll<HTMLElement>("[style]")].map((bar) => bar.style.width);
    expect(widths()).toEqual(["50%", "100%"]);
    expect(screen.getByText("€100k")).toBeInTheDocument();
    expect(screen.getByText("50")).toBeInTheDocument();
    rerender(<BarList items={items} max={200} />);
    expect(widths()).toEqual(["25%", "50%"]);
    rerender(<BarList items={[{ label: "none", value: 0 }]} />);
    expect(widths()).toEqual(["0%"]);
    // A NaN (0/0 upstream) must not zero the other bars.
    rerender(<BarList items={[{ label: "A", value: 50 }, { label: "B", value: Number.NaN }]} />);
    expect(widths()).toEqual(["100%", "0%"]);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});
