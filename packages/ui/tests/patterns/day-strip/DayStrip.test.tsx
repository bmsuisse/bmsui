import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DayStrip } from "../../../src/patterns/day-strip/DayStrip";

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
    const monday = screen.getByRole("button", { name: /^Monday,? 2 November,? 2026, 3 visits$/ });
    expect(monday).toHaveAttribute("aria-pressed", "false");
    expect(monday.querySelectorAll(".rounded-full")).toHaveLength(4);
    expect(screen.getByRole("button", { name: /^Wednesday,? 4 November,? 2026$/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(monday);
    expect(onChange).toHaveBeenCalledWith("2026-11-02");
  });
});

describe("DayStrip input", () => {
  it("accepts datetimes and keeps one column per day when a style is passed", () => {
    const { container } = render(<DayStrip locale="en-GB" style={{ marginTop: 8 }} days={[{ date: "2026-11-04T00:00" }, { date: "2026-11-05" }]} />);
    expect(screen.getByRole("button", { name: /4 November 2026/ })).toBeInTheDocument();
    const group = container.firstElementChild as HTMLElement;
    expect(group.style.gridTemplateColumns).toBe("repeat(2, minmax(0, 1fr))");
    expect(group.style.marginTop).toBe("8px");
  });
});
