import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Button } from "../../src/primitives/button";
import { Card, CardFooter } from "../../src/primitives/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../src/primitives/dropdown-menu";
import { RadioGroup, RadioGroupItem } from "../../src/primitives/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../src/primitives/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../../src/primitives/sheet";
import { Switch } from "../../src/primitives/switch";

describe("Primitives audit fixes", () => {
  it("Switch size='sm' fits its thumb symmetrically inside the pill track", () => {
    render(<Switch size="sm" aria-label="Compact toggle" />);
    const toggle = screen.getByRole("switch", { name: "Compact toggle" });
    expect(toggle.className).toContain("h-3.5");
    expect(toggle.className).toContain("w-6");
    const thumb = toggle.querySelector("span");
    expect(thumb?.className).toContain("h-2.5");
    expect(thumb?.className).toContain("w-2.5");
    expect(thumb?.className).toContain("data-[state=checked]:translate-x-2.5");
  });

  it("RadioGroupItem uses dark:bg-accent-foreground on the checked inner dot", () => {
    render(
      <RadioGroup defaultValue="a" aria-label="Choice">
        <RadioGroupItem value="a" aria-label="Option A" />
      </RadioGroup>,
    );
    const radio = screen.getByRole("radio", { name: "Option A" });
    const dot = radio.querySelector("span span");
    expect(dot?.className).toContain("bg-primary-foreground");
    expect(dot?.className).toContain("dark:bg-accent-foreground");
  });

  it("DropdownMenuContent disables native outline and scrolls vertically when constrained", async () => {
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Edit</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Actions" }));
    const menu = await screen.findByRole("menu");
    expect(menu.className).toContain("outline-none");
    expect(menu.className).toContain("overflow-y-auto");
    expect(menu.className).toContain("overflow-x-hidden");
    expect(menu.className).toContain("max-h-[var(--available-height,calc(100dvh-2rem))]");
  });

  it("SelectContent disables native focus outline", async () => {
    render(
      <Select>
        <SelectTrigger aria-label="Country">
          <SelectValue placeholder="Select" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ch">Switzerland</SelectItem>
        </SelectContent>
      </Select>,
    );
    await userEvent.click(screen.getByRole("combobox", { name: "Country" }));
    const popup = document.querySelector('[data-slot="select-content"]');
    expect(popup?.className).toContain("outline-none");
  });

  it("SheetHeader clears the 44px mobile close button and wraps long titles", () => {
    render(
      <Sheet open onOpenChange={() => {}}>
        <SheetContent>
          <SheetHeader data-testid="sheet-header">
            <SheetTitle data-testid="sheet-title">Donaudampfschifffahrtsgesellschaft</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );
    const header = screen.getByTestId("sheet-header");
    expect(header.className).toContain("pr-14");
    expect(header.className).toContain("md:pr-12");
    expect(header.className).toContain("min-w-0");
    expect(screen.getByTestId("sheet-title").className).toContain("[overflow-wrap:anywhere]");
  });

  it("CardFooter wraps actions cleanly on narrow viewports", () => {
    render(
      <Card>
        <CardFooter data-testid="card-footer">
          <Button>One</Button>
          <Button>Two</Button>
        </CardFooter>
      </Card>,
    );
    expect(screen.getByTestId("card-footer").className).toContain("flex-wrap");
  });

  it("Button uses high-contrast text on secondary and subtle neutral hover on outline", () => {
    render(
      <>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Secondary" }).className).toContain("text-foreground");
    expect(screen.getByRole("button", { name: "Secondary" }).className).not.toContain("text-muted-foreground");
    const outline = screen.getByRole("button", { name: "Outline" }).className;
    expect(outline).toContain("hover:bg-foreground/5");
    expect(outline).not.toContain("hover:bg-accent");
  });
});
