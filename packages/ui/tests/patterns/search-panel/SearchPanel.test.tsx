import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SearchPanel } from "../../../src/patterns/search-panel/SearchPanel";
import { SearchTrigger } from "../../../src/patterns/search-panel/SearchTrigger";

describe("SearchPanel", () => {
  it("calls onChange as the user types", () => {
    const onChange = vi.fn();
    render(<SearchPanel value="" onChange={onChange} placeholder="Search…" />);
    fireEvent.change(screen.getByPlaceholderText("Search…"), { target: { value: "acme" } });
    expect(onChange).toHaveBeenCalledWith("acme");
  });

  it("shows a spinner instead of the search icon while loading", () => {
    const { container, rerender } = render(<SearchPanel value="" onChange={vi.fn()} />);
    expect(container.querySelector("svg")).toBeInTheDocument();
    rerender(<SearchPanel value="" onChange={vi.fn()} isLoading />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders the shortcut hint only when given one", () => {
    const { rerender } = render(<SearchPanel value="" onChange={vi.fn()} />);
    expect(screen.queryByText("⌘K")).not.toBeInTheDocument();
    rerender(<SearchPanel value="" onChange={vi.fn()} shortcutHint="⌘K" />);
    expect(screen.getByText("⌘K")).toBeInTheDocument();
  });

  it("renders mode pills and calls onModeChange when one is clicked", () => {
    const onModeChange = vi.fn();
    render(
      <SearchPanel
        value=""
        onChange={vi.fn()}
        modes={[
          { key: "search", label: "Search" },
          { key: "ask", label: "Ask AI" },
        ]}
        activeMode="search"
        onModeChange={onModeChange}
      />,
    );
    fireEvent.click(screen.getByText("Ask AI"));
    expect(onModeChange).toHaveBeenCalledWith("ask");
  });

  it("squares the bottom corners when expanded", () => {
    const { container, rerender } = render(<SearchPanel value="" onChange={vi.fn()} />);
    expect(container.firstChild).toHaveClass("rounded-2xl");
    rerender(<SearchPanel value="" onChange={vi.fn()} expanded />);
    expect(container.firstChild).toHaveClass("rounded-t-2xl");
  });

  it("uses bg-background with data-slot, truncates placeholder, and enforces trailing button target size", () => {
    const { container } = render(
      <SearchPanel
        value=""
        onChange={vi.fn()}
        placeholder="Very long placeholder text for narrow screens"
        trailingSlot={<button type="button" aria-label="Voice">M</button>}
      />,
    );
    const root = container.firstChild as HTMLElement;
    expect(root).toHaveAttribute("data-slot", "search-panel");
    expect(root.className).toContain("bg-background");
    expect(root.className).not.toContain("bg-card");
    const input = screen.getByPlaceholderText("Very long placeholder text for narrow screens");
    expect(input.className).toContain("truncate");
    const trailingWrap = screen.getByRole("button", { name: "Voice" }).parentElement!;
    expect(trailingWrap.className).toContain("[&_button]:min-h-7");
    expect(trailingWrap.className).toContain("[&_button]:min-w-7");
  });
});

describe("SearchTrigger", () => {
  it("renders an accessible icon button and forwards onClick", () => {
    const onClick = vi.fn();
    render(<SearchTrigger onClick={onClick} />);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onClick).toHaveBeenCalled();
  });

  it("accepts a custom label", () => {
    render(<SearchTrigger label="Open global search" onClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Open global search" })).toBeInTheDocument();
  });
});
