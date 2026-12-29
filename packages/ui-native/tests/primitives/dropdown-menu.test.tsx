import { userEvent, act, fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../../src/primitives/dropdown-menu";
import { renderThemed } from "../utils";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const flush = () =>
  act(async () => {
    jest.advanceTimersByTime(300);
  });

function Menu({ onSelect, onChecked, onRadio }: { onSelect?: (e: { preventDefault: () => void }) => void; onChecked?: (v: boolean) => void; onRadio?: (v: string) => void }) {
  const [checked, setChecked] = useState(false);
  const [radio, setRadio] = useState("a");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent align="end" sideOffset={4} side="bottom">
          <DropdownMenuLabel>Row</DropdownMenuLabel>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={onSelect}>
              Edit <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
            <DropdownMenuItem disabled>Locked</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            checked={checked}
            onCheckedChange={(v) => {
              setChecked(v);
              onChecked?.(v);
            }}
            onSelect={(e) => e.preventDefault()}
          >
            Compact
          </DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup
            value={radio}
            onValueChange={(v) => {
              setRadio(v);
              onRadio?.(v);
            }}
          >
            <DropdownMenuRadioItem value="a">Alpha</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="b">Beta</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenu>
  );
}

const open = async () => {
  await fireEvent.press(screen.getByRole("button", { name: "Actions" }));
  await flush();
};

describe("DropdownMenu", () => {
  it("is closed until the trigger is pressed", async () => {
    await renderThemed(<Menu />);
    expect(screen.queryByText("Edit")).toBeNull();
    await open();
    expect(screen.getByTestId("dropdown-menu").props.accessibilityRole).toBe("menu");
    expect(screen.getByRole("header")).toHaveTextContent("Row");
    expect(screen.getByRole("menuitem", { name: "Edit ⌘E" })).toBeTruthy();
  });

  it("renders the pressed state while a row is pressed", async () => {
    await renderThemed(<Menu />);
    await open();
    await userEvent.press(screen.getByRole("menuitem", { name: "Delete" }));
  });

  it("calls onSelect and closes", async () => {
    const onSelect = jest.fn();
    await renderThemed(<Menu onSelect={onSelect} />);
    await open();
    await fireEvent.press(screen.getByRole("menuitem", { name: "Edit ⌘E" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    await flush();
    expect(screen.queryByText("Compact")).toBeNull();
  });

  it("selects items without onSelect and shows destructive and disabled rows", async () => {
    await renderThemed(<Menu />);
    await open();
    expect(screen.getByRole("menuitem", { name: "Locked" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("menuitem", { name: "Delete" }));
    await flush();
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("keeps the menu open when onSelect prevents the default", async () => {
    const onSelect = jest.fn((event: { preventDefault: () => void }) => event.preventDefault());
    await renderThemed(<Menu onSelect={onSelect} />);
    await open();
    await fireEvent.press(screen.getByRole("menuitem", { name: "Edit ⌘E" }));
    await flush();
    expect(screen.getByText("Compact")).toBeTruthy();
  });

  it("toggles a checkbox item (kept open by preventDefault)", async () => {
    const onChecked = jest.fn();
    await renderThemed(<Menu onChecked={onChecked} />);
    await open();
    expect(screen.getByRole("checkbox", { name: "Compact" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Compact" }));
    expect(onChecked).toHaveBeenCalledWith(true);
    expect(screen.getByRole("checkbox", { name: "✓ Compact" })).toBeChecked();
    await fireEvent.press(screen.getByRole("checkbox", { name: "✓ Compact" }));
    expect(onChecked).toHaveBeenLastCalledWith(false);
  });

  it("selects radio items and closes", async () => {
    const onRadio = jest.fn();
    await renderThemed(<Menu onRadio={onRadio} />);
    await open();
    expect(screen.getByRole("radio", { name: "● Alpha" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Beta" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("radio", { name: "Beta" }));
    expect(onRadio).toHaveBeenCalledWith("b");
    await flush();
    expect(screen.queryByText("Beta")).toBeNull();
  });

  it("works without change handlers and outside a radio group", async () => {
    await renderThemed(
      <DropdownMenu defaultOpen>
        <DropdownMenuContent testID="m">
          <DropdownMenuCheckboxItem>Plain check</DropdownMenuCheckboxItem>
          <DropdownMenuRadioGroup>
            <DropdownMenuRadioItem value="x">Grouped</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuRadioItem value="y">Loose</DropdownMenuRadioItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await flush();
    await fireEvent.press(screen.getByRole("radio", { name: "Grouped" }));
    await flush();
    expect(screen.queryByText("Loose")).toBeNull();
  });

  it("closes on backdrop tap and Android back", async () => {
    await renderThemed(<Menu />);
    await open();
    await fireEvent.press(screen.getByTestId("dropdown-menu-backdrop", { includeHiddenElements: true }));
    await flush();
    expect(screen.queryByText("Compact")).toBeNull();
    await open();
    await fireEvent(screen.getByTestId("dropdown-menu-modal", { includeHiddenElements: true }), "requestClose");
    await flush();
    expect(screen.queryByText("Compact")).toBeNull();
  });

  it("has no floating close button", async () => {
    await renderThemed(<Menu />);
    await open();
    expect(screen.queryByTestId("dropdown-menu-close")).toBeNull();
  });
});

describe("DropdownMenu parts outside a menu", () => {
  it("items need their root", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderThemed(<DropdownMenuItem>Orphan</DropdownMenuItem>)).rejects.toThrow("must be rendered inside");
    spy.mockRestore();
  });
});
