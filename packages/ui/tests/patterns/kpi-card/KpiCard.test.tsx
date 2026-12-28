import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DonutChart, KpiCard } from "../../../src/patterns/kpi-card/KpiCard";

describe("KpiCard", () => {
  it("renders the label and value in the default variant", () => {
    render(<KpiCard label="Revenue" value="42 kunden" />);
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("kunden")).toBeInTheDocument();
  });

  it.each(["mini", "default"] as const)("makes the %s card a pressable button with onClick, marked by selected", (variant) => {
    const onClick = vi.fn();
    const { rerender } = render(<KpiCard variant={variant} label="Worse" value={3} onClick={onClick} testId="tile" />);
    const tile = screen.getByTestId("tile");
    expect(tile).toHaveAttribute("role", "button");
    expect(tile).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(tile);
    fireEvent.keyDown(tile, { key: "Enter" });
    fireEvent.keyDown(tile, { key: " " });
    expect(onClick).toHaveBeenCalledTimes(3);
    rerender(<KpiCard variant={variant} label="Worse" value={3} onClick={onClick} selected testId="tile" />);
    expect(screen.getByTestId("tile")).toHaveAttribute("aria-pressed", "true");
  });

  it("is no button without onClick", () => {
    render(<KpiCard variant="mini" label="Worse" value={3} testId="tile" />);
    expect(screen.getByTestId("tile")).not.toHaveAttribute("role");
  });

  it("renders a dash when value is null", () => {
    render(<KpiCard label="Revenue" value={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it.each(["hero", "mini", "default", "donut"] as const)("renders an en dash for a missing value in the %s variant", (variant) => {
    const { rerender } = render(<KpiCard variant={variant} label="Revenue" value={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
    rerender(<KpiCard variant={variant} label="Revenue" />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it.each(["mini", "default"] as const)("colors the value of the %s variant by valueTone", (variant) => {
    const { rerender } = render(<KpiCard variant={variant} label="Overdue" value="7" />);
    expect(screen.getByText("7").className).toContain("text-foreground");
    rerender(<KpiCard variant={variant} label="Overdue" value="7" valueTone="danger" />);
    expect(screen.getByText("7").className).toContain("text-red-700");
    rerender(<KpiCard variant={variant} label="Overdue" value="7" valueTone="warn" />);
    expect(screen.getByText("7").className).toContain("text-amber-700");
    rerender(<KpiCard variant={variant} label="Overdue" value="7" valueTone="success" />);
    expect(screen.getByText("7").className).toContain("text-emerald-700");
    expect(screen.getByText("7").className).not.toContain("text-foreground");
  });

  it("keeps the dash muted-neutral when a toned card has no value", () => {
    render(<KpiCard variant="mini" label="Overdue" value={null} valueTone="danger" />);
    expect(screen.getByText("—").className).not.toContain("text-red-700");
  });

  it("accepts success as a subTone", () => {
    render(<KpiCard variant="mini" label="Won" value="3" sub="on track" subTone="success" />);
    expect(screen.getByText("on track").className).toContain("text-emerald-700");
  });

  it.each(["mini", "default"] as const)("renders a toned, named progress bar in the %s variant", (variant) => {
    const { rerender } = render(<KpiCard variant={variant} label="Quota" value="62" progress={62} progressLabel="62% of target" />);
    const bar = screen.getByRole("progressbar", { name: "Quota" });
    expect(bar).toHaveAttribute("aria-valuenow", "62");
    expect(screen.getByText("62% of target")).toBeInTheDocument();
    expect((bar.firstChild as HTMLElement).className).toContain("bg-primary");
    rerender(<KpiCard variant={variant} label="Quota" value="62" progress={62} progressTone="warn" progressAriaLabel="Quota reached" />);
    const warn = screen.getByRole("progressbar", { name: "Quota reached" });
    expect((warn.firstChild as HTMLElement).className).toContain("bg-amber-500");
    rerender(<KpiCard variant={variant} label="Quota" value="62" progress={100} progressTone="success" />);
    expect((screen.getByRole("progressbar").firstChild as HTMLElement).className).toContain("bg-emerald-500");
    rerender(<KpiCard variant={variant} label="Quota" value="62" progress={10} progressTone="danger" />);
    expect((screen.getByRole("progressbar").firstChild as HTMLElement).className).toContain("bg-red-500");
  });

  it("shows no progress bar without progress, while loading, or in the inline mini layout", () => {
    const { rerender } = render(<KpiCard variant="default" label="Quota" value="62" />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    rerender(<KpiCard variant="default" label="Quota" value="62" progress={50} loading />);
    expect(screen.queryByRole("progressbar")).toBeNull();
    rerender(<KpiCard variant="mini" layout="inline" label="Quota" value="62" progress={50} />);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("shows a skeleton instead of the value while loading", () => {
    render(<KpiCard label="Revenue" value="42" loading />);
    expect(screen.queryByText("42")).not.toBeInTheDocument();
  });

  it("renders the hero variant with a badge and progress bar", () => {
    render(
      <KpiCard
        label="Umsatz"
        value="1.2M"
        variant="hero"
        badge={{ text: "+12%", positive: true }}
        progress={72}
        progressLabel="72% of target"
      />,
    );
    expect(screen.getByText("1.2M")).toBeInTheDocument();
    expect(screen.getByText("+12%")).toBeInTheDocument();
    expect(screen.getByText("72% of target")).toBeInTheDocument();
  });

  it("renders the mini variant with a linked icon", () => {
    const Icon = ({ className }: { className?: string }) => <svg className={className} data-testid="icon" />;
    render(<KpiCard label="Tasks" value="5" variant="mini" icon={Icon} href="/tasks" testId="kpi" />);
    const link = screen.getByRole("link", { name: "Tasks" });
    expect(link).toHaveAttribute("href", "/tasks");
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    const card = screen.getByTestId("kpi");
    expect(card).toHaveAttribute("data-slot", "kpi-card");
    expect(card.className).toContain("bg-background");
    expect(card.className).not.toContain("bg-card");
  });

  it("exposes data-slot='kpi-card' and avoids bg-card across variants", () => {
    for (const variant of ["hero", "mini", "donut", "default"] as const) {
      const { unmount } = render(<KpiCard label="Revenue" value="CHF 999'999'999.95" variant={variant} testId="kpi" />);
      const card = screen.getByTestId("kpi");
      expect(card).toHaveAttribute("data-slot", "kpi-card");
      expect(card.className).not.toContain("bg-card");
      unmount();
    }
  });

  it("colors the mini variant's sub text by subTone", () => {
    render(<KpiCard label="Overdue" value="3" variant="mini" sub="2 days late" subTone="danger" />);
    expect(screen.getByText("2 days late")).toHaveClass("text-red-700");
  });

  it("renders a sparkline once given at least two data points", () => {
    const { container } = render(<KpiCard label="Trend" value="10" sparkline={[1, 2, 3]} />);
    expect(container.querySelector("polyline")).toBeInTheDocument();
  });

  it("renders the donut variant with a legend and percentage shares", () => {
    render(
      <KpiCard
        label="Pipeline"
        variant="donut"
        segments={[
          { label: "Won", value: 30 },
          { label: "Open", value: 10 },
        ]}
      />,
    );
    expect(screen.getByText("Won")).toBeInTheDocument();
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
    expect(screen.getByText("40")).toBeInTheDocument();
  });

  it("shows a skeleton in the donut variant while loading", () => {
    const { container } = render(
      <KpiCard label="Pipeline" variant="donut" segments={[{ label: "Won", value: 1 }]} loading />,
    );
    expect(container.querySelector("svg")).not.toBeInTheDocument();
    expect(screen.queryByText("Won")).not.toBeInTheDocument();
  });

  it("applies the background prop on every variant, overriding the default surface", () => {
    for (const variant of ["hero", "mini", "donut", "default"] as const) {
      const { container, unmount } = render(
        <KpiCard label="Revenue" value="1.2M" variant={variant} background="#0f766e" testId="kpi" />,
      );
      expect(container.querySelector('[data-testid="kpi"]')).toHaveStyle({ background: "#0f766e" });
      unmount();
    }
  });
});

describe("DonutChart", () => {
  it("returns null when the total is zero", () => {
    const { container } = render(<DonutChart data={[{ label: "Empty", value: 0 }]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders one circle per segment plus the track", () => {
    const { container } = render(
      <DonutChart data={[{ label: "A", value: 1 }, { label: "B", value: 1 }]} centerValue="2" centerLabel="total" />,
    );
    expect(container.querySelectorAll("circle")).toHaveLength(3);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("total")).toBeInTheDocument();
  });
});
