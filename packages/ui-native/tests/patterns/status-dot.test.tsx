import { act, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, Text } from "react-native";
import { StatusDot } from "../../src/patterns/status-dot/StatusDot";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

describe("StatusDot", () => {
  it("shows a dot in the tone of the status with the derived label", async () => {
    await renderThemed(<StatusDot status="in_review" testID="sd" />);
    expect(screen.getByText("In Review")).toBeTruthy();
    expect(screen.getByTestId("status-dot", { includeHiddenElements: true })).toHaveStyle({ backgroundColor: "#f59e0b", width: 8 });
  });

  it("uses an explicit tone, a toneMap, a custom label and the md size", async () => {
    await renderThemed(<StatusDot status="x" tone="success" label="Online" size="md" />);
    expect(screen.getByText("Online")).toBeTruthy();
    expect(screen.getByTestId("status-dot", { includeHiddenElements: true })).toHaveStyle({ backgroundColor: "#10b981", width: 10 });
    await renderThemed(<StatusDot status="mine" toneMap={{ mine: "error" }} />);
    expect(screen.getByTestId("status-dot", { includeHiddenElements: true })).toHaveStyle({ backgroundColor: "#d8151e" });
  });

  it("renders just a dot without status and label", async () => {
    await renderThemed(<StatusDot />);
    expect(screen.queryByTestId("status-dot-label")).toBeNull();
    expect(screen.getByTestId("status-dot", { includeHiddenElements: true })).toHaveStyle({ backgroundColor: "#575e66" });
  });

  it("keeps a hidden label in the tree for screen readers", async () => {
    await renderThemed(<StatusDot status="active" hideLabel style={{ margin: 1 }} />);
    expect(screen.getByTestId("status-dot-label", { includeHiddenElements: true })).toHaveStyle({ opacity: 0, width: 1 });
  });

  it("accepts node labels", async () => {
    await renderThemed(<StatusDot label={<Text>custom</Text>} />);
    expect(screen.getByText("custom")).toBeTruthy();
  });

  it("pulses with a native-driven loop, and stops it on unmount", async () => {
    const stop = jest.fn();
    const loop = jest.spyOn(Animated, "loop").mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() });
    const view = await renderThemed(<StatusDot status="active" pulse />);
    expect(screen.getByTestId("status-dot-pulse", { includeHiddenElements: true })).toBeTruthy();
    expect(loop).toHaveBeenCalled();
    await view.unmount();
    expect(stop).toHaveBeenCalled();
  });

  it("drops the pulse ring under reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(<StatusDot status="active" pulse />);
    await act(async () => {});
    expect(screen.queryByTestId("status-dot-pulse", { includeHiddenElements: true })).toBeNull();
  });
});
