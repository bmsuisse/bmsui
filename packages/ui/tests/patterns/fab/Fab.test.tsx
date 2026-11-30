import { createRef } from "react";
import { PlusIcon } from "@heroicons/react/24/outline";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Fab } from "../../../src/patterns/fab/Fab";

describe("Fab", () => {
  it("is named by label: aria-label when round, visible text when extended", () => {
    const { rerender } = render(<Fab icon={PlusIcon} label="New task" />);
    expect(screen.getByRole("button", { name: "New task" })).toHaveAttribute("aria-label", "New task");
    rerender(<Fab icon={PlusIcon} label="New task" extended aboveBottomNavigation />);
    const button = screen.getByRole("button", { name: "New task" });
    expect(button).not.toHaveAttribute("aria-label");
    expect(button).toHaveTextContent("New task");
  });

  it("never submits a surrounding form unless asked, and forwards its ref", () => {
    const ref = createRef<HTMLButtonElement>();
    const { rerender } = render(<Fab ref={ref} icon={PlusIcon} label="Save" />);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "button");
    expect(ref.current).toBe(screen.getByRole("button", { name: "Save" }));
    rerender(<Fab icon={PlusIcon} label="Save" type="submit" />);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "submit");
  });
});
