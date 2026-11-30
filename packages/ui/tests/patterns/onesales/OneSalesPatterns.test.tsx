import { PlusIcon } from "@heroicons/react/24/outline";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BarList } from "../../../src/patterns/bar-list/BarList";
import { DayStrip } from "../../../src/patterns/day-strip/DayStrip";
import { Fab } from "../../../src/patterns/fab/Fab";
import { TrendDelta } from "../../../src/patterns/trend-delta/TrendDelta";

describe("TrendDelta", () => {
  it("colours a rise green and a fall red, inverted when lower is better", () => {
    const { container, rerender } = render(<TrendDelta value={4} suffix="vs PY" />);
    expect(container.textContent).toBe("▲+4%vs PY");
    expect(container.querySelector(".text-emerald-700")).not.toBeNull();
    rerender(<TrendDelta value={-8} />);
    expect(container.querySelector(".text-red-700")?.textContent).toBe("▼−8%");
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
  });
});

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
  });
});

describe("DayStrip", () => {
  it("marks the selected day and reports clicks with the ISO day", () => {
    const onChange = vi.fn();
    render(
      <DayStrip
        locale="en-GB"
        value="2026-11-04"
        onChange={onChange}
        days={[{ date: "2026-11-02", markers: 9, label: "3 visits" }, { date: "2026-11-04" }]}
      />,
    );
    const monday = screen.getByRole("button", { name: /^Monday,? 2 November 2026, 3 visits$/ });
    expect(monday).toHaveAttribute("aria-pressed", "false");
    expect(monday.querySelectorAll(".rounded-full")).toHaveLength(4);
    expect(screen.getByRole("button", { name: /^Wednesday,? 4 November 2026$/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(monday);
    expect(onChange).toHaveBeenCalledWith("2026-11-02");
  });
});

describe("Fab", () => {
  it("is named by label: aria-label when round, visible text when extended", () => {
    const { rerender } = render(<Fab icon={PlusIcon} label="New task" />);
    expect(screen.getByRole("button", { name: "New task" })).toHaveAttribute("aria-label", "New task");
    rerender(<Fab icon={PlusIcon} label="New task" extended aboveBottomNavigation />);
    const button = screen.getByRole("button", { name: "New task" });
    expect(button).not.toHaveAttribute("aria-label");
    expect(button).toHaveTextContent("New task");
    expect(button.className).toContain("72px");
  });
});
