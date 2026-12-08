import { PencilIcon, TrashIcon } from "@heroicons/react/16/solid";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownButton } from "../../../src/patterns/dropdown-button/DropdownButton";

describe("DropdownButton", () => {
  it("opens the menu from the button and selects an item", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <DropdownButton items={[{ id: "details", label: "Edit details", onSelect }]}>Edit</DropdownButton>,
    );
    const trigger = screen.getByRole("button", { name: "Edit" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    // Base UI opens a pointer-opened menu one animation frame after mousedown.
    await user.click(await screen.findByRole("menuitem", { name: "Edit details" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("does not select a disabled item and flags danger items", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <DropdownButton
        items={[
          { id: "prices", label: "Edit prices", onSelect, disabled: true },
          { id: "delete", label: "Delete", onSelect: () => {}, danger: true, icon: TrashIcon },
        ]}
      >
        Edit
      </DropdownButton>,
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const disabled = await screen.findByRole("menuitem", { name: "Edit prices" });
    expect(disabled).toHaveAttribute("data-disabled");
    await user.click(disabled);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByRole("menuitem", { name: "Delete" }).className).toContain("text-red-700");
    expect(screen.getByRole("menuitem", { name: "Delete" }).querySelector("svg")).not.toBeNull();
  });

  it("opens with the keyboard, closes on Escape and returns focus to the button", async () => {
    const user = userEvent.setup();
    render(<DropdownButton items={[{ id: "a", label: "A", onSelect: () => {} }]}>Edit</DropdownButton>);
    const trigger = screen.getByRole("button", { name: "Edit" });
    trigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("renders nothing without items", () => {
    const { container } = render(<DropdownButton items={[]}>Edit</DropdownButton>);
    expect(container).toBeEmptyDOMElement();
  });

  it("puts the testid on the trigger and derives one per item", async () => {
    const user = userEvent.setup();
    render(
      <DropdownButton
        data-testid="edit"
        items={[
          { id: "details", label: "Edit details", onSelect: () => {} },
          { id: "prices", label: "Edit prices", onSelect: () => {} },
        ]}
      >
        Edit
      </DropdownButton>,
    );
    expect(screen.getByTestId("edit")).toBe(screen.getByRole("button", { name: "Edit" }));
    await user.click(screen.getByTestId("edit"));
    expect(await screen.findByTestId("edit-item-details")).toHaveTextContent("Edit details");
    expect(screen.getByTestId("edit-item-prices")).toHaveTextContent("Edit prices");
  });

  it("has no item testids without a trigger testid", async () => {
    const user = userEvent.setup();
    render(<DropdownButton items={[{ id: "a", label: "A", onSelect: () => {} }]}>Edit</DropdownButton>);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(await screen.findByRole("menuitem", { name: "A" })).not.toHaveAttribute("data-testid");
  });

  it("forwards the ref to the trigger button and shows the leading icon and chevron", () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <DropdownButton ref={ref} icon={PencilIcon} items={[{ id: "a", label: "A", onSelect: () => {} }]}>
        Edit
      </DropdownButton>,
    );
    expect(ref.current).toBe(screen.getByRole("button", { name: "Edit" }));
    expect(ref.current?.querySelectorAll("svg")).toHaveLength(2);
    expect(ref.current?.lastElementChild?.tagName.toLowerCase()).toBe("svg");
  });

  it("is not openable while disabled", async () => {
    const user = userEvent.setup();
    render(<DropdownButton disabled items={[{ id: "a", label: "A", onSelect: () => {} }]}>Edit</DropdownButton>);
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("blocks the menu while loading without the dimmed disabled look", async () => {
    render(<DropdownButton loading items={[{ id: "a", label: "A", onSelect: () => {} }]}>Edit</DropdownButton>);
    const trigger = screen.getByRole("button", { name: "Edit" });
    expect(trigger).toHaveAttribute("aria-busy", "true");
    expect(trigger).toHaveAttribute("aria-disabled", "true");
    expect(trigger).not.toBeDisabled();
    fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: "Enter" });
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByRole("menu")).toBeNull();
  });
  it("does not open once loading is over when it was activated while loading", async () => {
    const user = userEvent.setup();
    const items = [{ id: "details", label: "Edit details", onSelect: () => {} }];
    const { rerender } = render(
      <DropdownButton loading items={items}>
        Edit
      </DropdownButton>,
    );
    const trigger = screen.getByRole("button", { name: "Edit" });
    trigger.focus();
    await user.keyboard("{Enter}");
    rerender(<DropdownButton items={items}>Edit</DropdownButton>);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes the open menu when the button becomes disabled", async () => {
    const user = userEvent.setup();
    const items = [{ id: "details", label: "Edit details", onSelect: () => {} }];
    const { rerender } = render(<DropdownButton items={items}>Edit</DropdownButton>);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(await screen.findByRole("menu")).toBeTruthy();
    rerender(
      <DropdownButton disabled items={items}>
        Edit
      </DropdownButton>,
    );
    await vi.waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  });
});
