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
  it("treats a datetime as its day for selection and onChange, and shows a dash for invalid days", () => {
    const onChange = vi.fn();
    render(<DayStrip locale="en-GB" value="2026-11-04" onChange={onChange} days={[{ date: "2026-11-04T08:30:00Z" }, { date: "nope" }]} />);
    expect(screen.getByRole("button", { name: "nope" })).toHaveTextContent("——");
    const wednesday = screen.getByRole("button", { name: /4 November,? 2026/ });
    expect(wednesday).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(wednesday);
    expect(onChange).toHaveBeenCalledWith("2026-11-04");
  });

  it("scrolls only its own row to the selected day, never the page", () => {
    const pageScroll = vi.spyOn(Element.prototype, "scrollIntoView");
    const { container, rerender } = render(<DayStrip days={[{ date: "2026-11-02" }, { date: "2026-11-03" }]} />);
    const box = container.firstElementChild as HTMLElement;
    box.getBoundingClientRect = () => ({ left: 0, right: 100 }) as DOMRect;
    const tuesday = box.lastElementChild as HTMLElement;
    tuesday.getBoundingClientRect = () => ({ left: 150, right: 190 }) as DOMRect;
    rerender(<DayStrip value="2026-11-03" days={[{ date: "2026-11-02" }, { date: "2026-11-03" }]} />);
    expect(box.scrollLeft).toBe(94);
    expect(pageScroll).not.toHaveBeenCalled();
    pageScroll.mockRestore();
  });
});
