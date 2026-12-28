import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Combobox, type ComboboxOption } from "../../../src/patterns/combobox/Combobox";
import { TagCombobox } from "../../../src/patterns/tag-combobox/TagCombobox";

const OPTIONS: ComboboxOption[] = Array.from({ length: 40 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));

function Multi() {
  const [value, setValue] = useState<string[]>([]);
  return <Combobox multiple options={OPTIONS} value={value} onChange={setValue} />;
}

function Tags() {
  const [value, setValue] = useState<string[]>([]);
  return <TagCombobox options={OPTIONS} value={value} onChange={setValue} placeholder="Add items" />;
}

const activeId = (input: HTMLElement): string | null => input.getAttribute("aria-activedescendant");

afterEach(() => vi.restoreAllMocks());

describe("Combobox ARIA wiring", () => {
  it("makes the search input a combobox that controls the named listbox", async () => {
    render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} placeholder="Pick one" />);
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText("Search…");
    const listbox = screen.getByRole("listbox", { name: "Pick one" });
    expect(input).toHaveAttribute("role", "combobox");
    expect(input).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(listbox).not.toHaveAttribute("aria-multiselectable");
  });

  it("points aria-activedescendant at the active option and moves it with the arrow keys", async () => {
    render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText("Search…");
    const options = screen.getAllByRole("option");
    expect(activeId(input)).toBe(options[0]?.id);
    expect(options[0]).toHaveAttribute("data-active");
    await userEvent.type(input, "{ArrowDown}{ArrowDown}");
    expect(activeId(input)).toBe(options[2]?.id);
    expect(options[2]).toHaveAttribute("data-active");
    expect(options[0]).not.toHaveAttribute("data-active");
    await userEvent.type(input, "{ArrowUp}");
    expect(activeId(input)).toBe(options[1]?.id);
  });

  it("has unique option ids, and drops the active descendant when nothing matches", async () => {
    render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText("Search…");
    const ids = screen.getAllByRole("option").map((o) => o.id);
    expect(new Set(ids).size).toBe(OPTIONS.length);
    await userEvent.type(input, "zzz");
    expect(input).not.toHaveAttribute("aria-activedescendant");
  });

  it("marks a multi-select listbox as multiselectable", async () => {
    render(<Multi />);
    await userEvent.click(screen.getByRole("combobox"));
    expect(await screen.findByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
  });

  it("scrolls the active option into view on keyboard navigation, but not on hover", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText("Search…");
    scroll.mockClear();
    await userEvent.type(input, "{ArrowDown}");
    const options = screen.getAllByRole("option");
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest" });
    expect(scroll.mock.contexts.at(-1)).toBe(options[1]);
    scroll.mockClear();
    fireEvent.mouseEnter(options[5] as HTMLElement);
    expect(activeId(input)).toBe(options[5]?.id);
    expect(scroll).not.toHaveBeenCalled();
    await userEvent.type(input, "{ArrowDown}");
    expect(scroll.mock.contexts.at(-1)).toBe(options[6]);
  });

  it("scrolls the selected option into view when the list opens", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<Combobox options={OPTIONS} value="v30" onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    await screen.findByPlaceholderText("Search…");
    const selected = screen.getByRole("option", { name: "Option 30" });
    expect(scroll.mock.contexts).toContain(selected);
  });

  it("keeps the cursor row marked after the list is filtered", async () => {
    render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    const input = await screen.findByPlaceholderText("Search…");
    await userEvent.type(input, "Option 3");
    const first = screen.getAllByRole("option")[0];
    expect(first).toHaveAttribute("data-active");
    expect(activeId(input)).toBe(first?.id);
    expect(document.querySelectorAll("[data-active]")).toHaveLength(1);
  });

  it("marks the cursor row again when the open list switches to grid mode", async () => {
    const { rerender } = render(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole("combobox"));
    await screen.findByPlaceholderText("Search…");
    rerender(<Combobox options={OPTIONS} value={null} onChange={vi.fn()} columns={[{ key: "label", header: "Name" }]} />);
    const first = screen.getAllByRole("option")[0];
    expect(first?.tagName).toBe("TR");
    expect(first).toHaveAttribute("data-active");
  });
});

describe("TagCombobox ARIA wiring", () => {
  it("wires the input and field to a named, multiselectable listbox", async () => {
    render(<Tags />);
    const input = screen.getByPlaceholderText("Add items");
    await userEvent.click(input);
    const listbox = await screen.findByRole("listbox", { name: "Add items" });
    expect(listbox).toHaveAttribute("aria-multiselectable", "true");
    expect(input).toHaveAttribute("aria-controls", listbox.id);
    expect(input).toHaveAttribute("aria-autocomplete", "list");
    const field = screen.getByRole("combobox");
    expect(field).toHaveAttribute("aria-controls", listbox.id);
    expect(field).toHaveAttribute("aria-haspopup", "listbox");
    expect(field).toHaveAttribute("aria-expanded", "true");
  });

  it("moves aria-activedescendant and scrolls the active option into view", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    render(<Tags />);
    const input = screen.getByPlaceholderText("Add items");
    await userEvent.click(input);
    await screen.findByRole("listbox");
    const options = screen.getAllByRole("option");
    expect(activeId(input)).toBe(options[0]?.id);
    scroll.mockClear();
    await userEvent.type(input, "{ArrowDown}{ArrowDown}");
    expect(activeId(input)).toBe(options[2]?.id);
    expect(scroll).toHaveBeenLastCalledWith({ block: "nearest" });
    expect(scroll.mock.contexts.at(-1)).toBe(options[2]);
    scroll.mockClear();
    fireEvent.mouseEnter(options[7] as HTMLElement);
    expect(activeId(input)).toBe(options[7]?.id);
    expect(scroll).not.toHaveBeenCalled();
  });

  it("has no active descendant or aria-controls while the list is closed", () => {
    render(<Tags />);
    const input = screen.getByPlaceholderText("Add items");
    const field = screen.getByRole("combobox");
    expect(input).not.toHaveAttribute("aria-activedescendant");
    expect(input).not.toHaveAttribute("aria-controls");
    expect(field).not.toHaveAttribute("aria-controls");
  });

  it("names the popover dialog and moves empty/loading status outside role=listbox", async () => {
    const { rerender } = render(<TagCombobox options={OPTIONS} value={[]} onChange={vi.fn()} placeholder="Add items" loading />);
    const input = screen.getByPlaceholderText("Add items");
    await userEvent.click(input);
    const dialog = await screen.findByRole("dialog", { name: "Add items" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-controls");

    rerender(<TagCombobox options={[]} value={[]} onChange={vi.fn()} placeholder="Add items" emptyMessage="Nothing found" />);
    expect(screen.getByRole("status")).toHaveTextContent("Nothing found");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-controls");
  });

  it("wraps grouped options in role=group with aria-labelledby, keeps checkboxes outside role=listbox, and clamps container to available height", async () => {
    const grouped: ComboboxOption[] = [
      { value: "a", label: "Alpha", group: "Group One" },
      { value: "b", label: "Beta", group: "Group One" },
    ];
    render(<TagCombobox options={grouped} value={[]} onChange={vi.fn()} placeholder="Pick" />);
    await userEvent.click(screen.getByPlaceholderText("Pick"));
    const container = await screen.findByRole("group", { name: "Pick" });
    expect(container.className).toContain("var(--available-height");
    const group = container.querySelector('[role="group"]');
    expect(group).toBeInTheDocument();
    const labelledBy = group?.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)?.textContent).toBe("Group One");
    const listbox = group!.querySelector('[role="listbox"]');
    expect(listbox).toBeInTheDocument();
    expect(listbox).toHaveAttribute("aria-labelledby", labelledBy);
    expect(listbox).toHaveAttribute("aria-multiselectable", "true");
    expect(listbox!.querySelector('input[type="checkbox"]')).toBeNull();
    expect(group!.querySelector('input[type="checkbox"]')).toBeInTheDocument();
  });
});
