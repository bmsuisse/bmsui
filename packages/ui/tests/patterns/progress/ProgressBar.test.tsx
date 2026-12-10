import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CircularProgress, ProgressBar } from "../../../src/patterns/progress/ProgressBar";

describe("ProgressBar", () => {
  it("exposes aria values and labels the bar with its label", () => {
    render(<ProgressBar value={42} label="Upload" />);
    const bar = screen.getByRole("progressbar", { name: "Upload" });
    expect(bar).toHaveAttribute("aria-valuenow", "42");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-valuetext", "42%");
    expect(screen.getByText("42%")).toBeInTheDocument();
  });

  it("clamps and scales against max, with a custom formatter", () => {
    render(<ProgressBar value={30} max={20} label="Files" formatValue={(v, m) => `${v} of ${m}`} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "20");
    expect(bar).toHaveAttribute("data-state", "complete");
    expect(screen.getByText("30 of 20")).toBeInTheDocument();
    expect((bar.firstChild as HTMLElement).style.width).toBe("100%");
  });

  it("is indeterminate without a value: no aria-valuenow, busy, no value text", () => {
    render(<ProgressBar label="Syncing" />);
    const bar = screen.getByRole("progressbar", { name: "Syncing" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("aria-busy", "true");
    expect(bar).toHaveAttribute("data-state", "indeterminate");
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("takes aria-label when there is no visible label, and applies tone and size", () => {
    render(<ProgressBar value={10} aria-label="Quota" tone="warning" size="lg" />);
    const bar = screen.getByRole("progressbar", { name: "Quota" });
    expect(bar.className).toContain("h-3");
    expect((bar.firstChild as HTMLElement).className).toContain("bg-amber-500");
    expect(screen.queryByText("10%")).toBeNull();
  });

  describe("marker", () => {
    const fill = (bar: HTMLElement) => bar.firstChild as HTMLElement;

    it("draws the marker at its share of max and turns green at or above it", () => {
      render(<ProgressBar value={70} marker={62} markerLabel="Team avg 62%" aria-label="Win rate" />);
      const bar = screen.getByRole("progressbar", { name: "Win rate" });
      expect(fill(bar).className).toContain("bg-emerald-500");
      expect(screen.getByTestId("progress-marker").style.left).toBe("62%");
      expect(screen.getByTestId("progress-marker")).toHaveAttribute("aria-hidden", "true");
    });

    it("counts a value equal to the marker as on target", () => {
      render(<ProgressBar value={62} marker={62} aria-label="Win rate" />);
      expect(fill(screen.getByRole("progressbar")).className).toContain("bg-emerald-500");
    });

    it("turns amber below the marker", () => {
      render(<ProgressBar value={40} marker={62} aria-label="Win rate" />);
      expect(fill(screen.getByRole("progressbar")).className).toContain("bg-amber-500");
    });

    it("scales the marker against max", () => {
      render(<ProgressBar value={9} max={24} marker={12} aria-label="Files" />);
      expect(screen.getByTestId("progress-marker").style.left).toBe("50%");
      expect(fill(screen.getByRole("progressbar")).className).toContain("bg-amber-500");
    });

    it("lets an explicit tone win over the derived one", () => {
      render(<ProgressBar value={90} marker={50} tone="error" aria-label="x" />);
      expect(fill(screen.getByRole("progressbar")).className).toContain("bg-red-500");
    });

    it("keeps the default tone without a marker", () => {
      render(<ProgressBar value={90} aria-label="x" />);
      expect(fill(screen.getByRole("progressbar")).className).toContain("bg-primary");
      expect(screen.queryByTestId("progress-marker")).toBeNull();
    });

    it("shows the marker label under the bar and describes the bar by it", () => {
      render(<ProgressBar value={30} marker={80} markerLabel="Team avg 80%" label="Win rate" />);
      const bar = screen.getByRole("progressbar", { name: "Win rate" });
      expect(screen.getByText("30%")).toBeInTheDocument();
      expect(screen.getByText("Team avg 80%")).toBeInTheDocument();
      expect(bar).toHaveAccessibleDescription("Team avg 80%");
      // Shifted by its own share of the width so it stays inside the bar.
      expect(screen.getByTestId("progress-marker-label").style.transform).toBe("translateX(-80%)");
    });

    it("clamps a marker outside the scale and ignores it while indeterminate", () => {
      const { rerender } = render(<ProgressBar value={10} marker={150} aria-label="x" />);
      expect(screen.getByTestId("progress-marker").style.left).toBe("100%");
      rerender(<ProgressBar marker={50} markerLabel="Goal" aria-label="x" />);
      expect(screen.queryByTestId("progress-marker")).toBeNull();
      expect(screen.queryByText("Goal")).toBeNull();
    });
  });
});

describe("CircularProgress", () => {
  it("renders a determinate ring with value text", () => {
    render(<CircularProgress value={75} aria-label="Import" showValue size={40} />);
    const ring = screen.getByRole("progressbar", { name: "Import" });
    expect(ring).toHaveAttribute("aria-valuenow", "75");
    expect(ring).toHaveTextContent("75%");
    expect(ring.style.width).toBe("40px");
  });

  it("spins when indeterminate", () => {
    render(<CircularProgress aria-label="Loading" />);
    const ring = screen.getByRole("progressbar", { name: "Loading" });
    expect(ring).not.toHaveAttribute("aria-valuenow");
    expect(ring.querySelector("svg")?.getAttribute("class")).toContain("animate-spin");
  });
});
