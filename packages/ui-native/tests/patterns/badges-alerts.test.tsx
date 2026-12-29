import { screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { AlertBox } from "../../src/patterns/alert-box/AlertBox";
import type { AlertBoxVariant } from "../../src/patterns/alert-box/AlertBox";
import { ScoreBadge, defaultScoreThresholds, resolveScoreTone } from "../../src/patterns/score-badge/ScoreBadge";
import { StatusBadge, deriveStatusLabel, resolveStatusTone } from "../../src/patterns/status-badge/StatusBadge";
import { renderThemed } from "../utils";

describe("deriveStatusLabel / resolveStatusTone", () => {
  it("title-cases and replaces separators", () => {
    expect(deriveStatusLabel("in_review")).toBe("In Review");
    expect(deriveStatusLabel("  APPROVED ")).toBe("Approved");
    expect(deriveStatusLabel("a--b")).toBe("A B");
  });

  it("resolves explicit tone, then toneMap, then defaults, then neutral", () => {
    expect(resolveStatusTone("paid", "info")).toBe("info");
    expect(resolveStatusTone("PAID", undefined, { other: "error", paid: "warning" })).toBe("warning");
    expect(resolveStatusTone("Paid", undefined, { other: "error" })).toBe("success");
    expect(resolveStatusTone("rejected")).toBe("error");
    expect(resolveStatusTone("whatever")).toBe("neutral");
  });

  it.each(["constructor", "__proto__", "toString", "hasOwnProperty"])("treats the inherited name %s as unknown", (status) => {
    expect(resolveStatusTone(status)).toBe("neutral");
    expect(resolveStatusTone(status, undefined, { other: "error" })).toBe("neutral");
  });
});

describe("StatusBadge", () => {
  it("renders an inherited property name as a neutral badge instead of crashing", async () => {
    await renderThemed(<StatusBadge status="constructor" />);
    expect(screen.getByText("Constructor")).toBeTruthy();
  });

  it("shows the derived label in the tone colour", async () => {
    await renderThemed(<StatusBadge status="in_review" testID="sb" />);
    expect(screen.getByText("In Review")).toHaveStyle({ color: "#92400e" });
    expect(screen.getByTestId("sb")).toHaveStyle({ backgroundColor: "#f59e0b1f" });
  });

  it("supports label, tone, size and uppercase", async () => {
    await renderThemed(<StatusBadge status="engine" label="Engine" tone="info" size="sm" uppercase style={{ margin: 1 }} />, "dark");
    expect(screen.getByText("Engine")).toHaveStyle({ textTransform: "uppercase", fontSize: 10.5, fontWeight: "600" });
  });
});

describe("resolveScoreTone", () => {
  it("picks the highest reached threshold in any order", () => {
    expect(resolveScoreTone(90)).toBe("success");
    expect(resolveScoreTone(10)).toBe("warning");
    expect(resolveScoreTone(60, [{ min: 0, tone: "error" }, { min: 50, tone: "info" }])).toBe("info");
    expect(resolveScoreTone(5, [{ min: 50, tone: "info" }])).toBe("neutral");
    expect(defaultScoreThresholds).toHaveLength(2);
  });
});

describe("ScoreBadge", () => {
  it("renders the rounded percentage", async () => {
    await renderThemed(<ScoreBadge value={92.4} testID="score" />);
    expect(screen.getByText("92%")).toBeTruthy();
    expect(screen.getByTestId("score")).toHaveStyle({ backgroundColor: "#10b9811f" });
  });

  it("scales by max, clamps, formats and can hide the dot", async () => {
    await renderThemed(
      <>
        <ScoreBadge value={0.5} max={1} showDot={false} size="sm" tone="info" />
        <ScoreBadge value={250} format={(p) => `${p} pts`} style={{ margin: 1 }} />
        <ScoreBadge value={-4} thresholds={[{ min: 0, tone: "error" }]} />
      </>,
    );
    expect(screen.getByText("50%")).toBeTruthy();
    expect(screen.getByText("100 pts")).toBeTruthy();
    expect(screen.getByText("0%")).toBeTruthy();
  });

  it.each([null, undefined, Number.NaN])("renders nothing for %s", async (value) => {
    await renderThemed(<ScoreBadge value={value} testID="score" />);
    expect(screen.queryByTestId("score")).toBeNull();
  });

  it("renders nothing for a non-positive max", async () => {
    await renderThemed(<ScoreBadge value={5} max={0} testID="score" />);
    expect(screen.queryByTestId("score")).toBeNull();
  });
});

describe("AlertBox", () => {
  it.each<AlertBoxVariant>(["error", "warning", "info", "success"])("renders %s with title and body", async (variant) => {
    await renderThemed(
      <AlertBox variant={variant} title="Heads up" testID="alert">
        Body text
      </AlertBox>,
    );
    expect(screen.getByText("Heads up")).toBeTruthy();
    expect(screen.getByText("Body text")).toBeTruthy();
    expect(screen.getByTestId("alert").props.accessibilityRole).toBe(variant === "error" ? "alert" : undefined);
  });

  it("replaces or hides the icon and skips a missing title", async () => {
    await renderThemed(
      <>
        <AlertBox variant="info" icon={<RNText>custom</RNText>} style={{ margin: 1 }}>
          one
        </AlertBox>
        <AlertBox variant="info" icon={null}>
          <RNText>two</RNText>
        </AlertBox>
      </>,
      "dark",
    );
    expect(screen.getByText("custom")).toBeTruthy();
    expect(screen.queryByText("i")).toBeNull();
    expect(screen.getByText("two")).toBeTruthy();
  });
});
