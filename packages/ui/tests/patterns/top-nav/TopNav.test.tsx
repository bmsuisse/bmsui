import { HomeIcon, UsersIcon } from "@heroicons/react/24/outline";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TopNav, TopNavItem } from "../../../src/patterns/top-nav/TopNav";

describe("TopNav", () => {
  it("renders a labelled navigation landmark with one link per item", () => {
    render(
      <TopNav aria-label="Main">
        <TopNavItem href="/home" icon={HomeIcon} label="Home" />
        <TopNavItem href="/people" icon={UsersIcon} label="People" />
      </TopNav>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toContainElement(screen.getByRole("link", { name: "Home" }));
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("marks only the active item as the current page", () => {
    render(
      <TopNav aria-label="Main">
        <TopNavItem href="/home" label="Home" />
        <TopNavItem href="/people" label="People" active />
      </TopNav>,
    );
    expect(screen.getByRole("link", { name: "People" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("keeps start and end outside the navigation landmark", () => {
    render(
      <TopNav aria-label="Main" start={<span>Logo</span>} end={<button type="button">Account</button>}>
        <TopNavItem href="/home" label="Home" />
      </TopNav>,
    );
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).not.toContainElement(screen.getByText("Logo"));
    expect(nav).not.toContainElement(screen.getByRole("button", { name: "Account" }));
  });

  it("renders as the element given in `as` and passes its props through", () => {
    function RouterLink({ to, children, ...rest }: { to: string; children?: React.ReactNode; className?: string }) {
      return (
        <a data-router href={to} {...rest}>
          {children}
        </a>
      );
    }
    render(
      <TopNav aria-label="Main">
        <TopNavItem as={RouterLink} to="/customers" label="Customers" active />
      </TopNav>,
    );
    const link = screen.getByRole("link", { name: "Customers" });
    expect(link).toHaveAttribute("data-router");
    expect(link).toHaveAttribute("href", "/customers");
    expect(link).toHaveAttribute("aria-current", "page");
  });

  it("shows the badge after the label and hides the icon from screen readers", () => {
    const { container } = render(
      <TopNav aria-label="Main">
        <TopNavItem href="/tasks" icon={HomeIcon} label="Tasks" badge={<span>3</span>} />
      </TopNav>,
    );
    expect(screen.getByRole("link", { name: "Tasks 3" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
