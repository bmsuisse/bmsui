import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KpiCard, PageHeader, TopNav, TopNavItem } from "../../src";
import { cn } from "../../src/lib/utils";

describe("typography tokens", () => {
  it("PageHeader title reads the --page-title-* tokens", () => {
    render(<PageHeader title="Customers" />);
    expect(screen.getByTestId("page-header-title")).toHaveClass(
      "[font-size:var(--page-title-size,1.25rem)]",
      "font-[weight:var(--page-title-weight,600)]",
      "[text-transform:var(--page-title-transform,none)]",
    );
  });

  it("TopNavItem reads the --nav-item-* tokens, active and inactive", () => {
    render(
      <TopNav aria-label="Main">
        <TopNavItem label="Home" href="/" active />
        <TopNavItem label="Tasks" href="/tasks" />
      </TopNav>,
    );
    expect(screen.getByRole("link", { name: "Home" })).toHaveClass("font-[weight:var(--nav-item-active-font-weight,600)]");
    expect(screen.getByRole("link", { name: "Tasks" })).toHaveClass("font-[weight:var(--nav-item-font-weight,500)]");
  });

  it("KpiCard mini reads the --kpi-* tokens", () => {
    render(<KpiCard variant="mini" label="Open" value={3} />);
    expect(screen.getByText("Open")).toHaveClass("font-[weight:var(--kpi-label-weight,700)]");
    expect(screen.getByText("3")).toHaveClass("font-[weight:var(--kpi-value-weight,900)]");
  });

  it("KpiCard mini inline puts the value before the label on one row", () => {
    const { container } = render(<KpiCard variant="mini" layout="inline" label="At risk" value={2} />);
    const card = container.firstElementChild as HTMLElement;
    expect(card).toHaveClass("flex-row");
    expect(screen.getByText("2").parentElement).toHaveClass("order-1");
    expect(screen.getByText("At risk").parentElement).toHaveClass("order-2");
    expect(screen.getByText("2")).toHaveClass("md:[font-size:var(--kpi-value-size,16px)]");
  });

  it("cn() treats a themed weight as a weight, so font-bold overrides it", () => {
    expect(cn("font-[weight:var(--x,500)]", "font-bold")).toBe("font-bold");
    expect(cn("font-[weight:var(--x,500)]", "font-sans")).toBe("font-[weight:var(--x,500)] font-sans");
  });
});
