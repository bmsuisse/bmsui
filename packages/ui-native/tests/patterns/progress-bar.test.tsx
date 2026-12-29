import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, Text } from "react-native";
import { ProgressBar, clampPercent } from "../../src/patterns/progress/ProgressBar";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

const track = () => screen.getByTestId("progress-track");

describe("clampPercent", () => {
  it("clamps and rejects non-finite input", () => {
    expect(clampPercent(50, 200)).toBe(25);
    expect(clampPercent(-5, 100)).toBe(0);
    expect(clampPercent(500, 100)).toBe(100);
    expect(clampPercent(Number.NaN, 100)).toBe(0);
    expect(clampPercent(1, Number.POSITIVE_INFINITY)).toBe(0);
    expect(clampPercent(1, 0)).toBe(0);
  });
});

describe("ProgressBar (determinate)", () => {
  it("fills to the percentage and exposes the value to screen readers", async () => {
    await renderThemed(<ProgressBar value={42} accessibilityLabel="Upload" testID="p" />);
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "42%", backgroundColor: "#2e4a62", height: 8 });
    expect(track().props.accessibilityValue).toEqual({ min: 0, max: 100, now: 42, text: "42%" });
    expect(track().props.accessibilityLabel).toBe("Upload");
    expect(track().props.accessibilityState).toEqual({ busy: false });
    expect(screen.getByTestId("p")).toBeTruthy();
    expect(screen.queryByText("42%")).toBeNull();
  });

  it("shows label and value, names the bar after a text label", async () => {
    await renderThemed(<ProgressBar value={3} max={4} label="Import" size="lg" />);
    expect(screen.getByText("Import")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
    expect(track().props.accessibilityLabel).toBe("Import");
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ height: 12 });
  });

  it("hides the value with showValue=false and shows it without a label on request", async () => {
    await renderThemed(<ProgressBar value={10} label="x" showValue={false} />);
    expect(screen.queryByText("10%")).toBeNull();
    await renderThemed(<ProgressBar value={10} showValue formatValue={(v, m) => `${v} of ${m}`} size="sm" />);
    expect(screen.getByText("10 of 100")).toBeTruthy();
    expect(track().props.accessibilityValue.text).toBe("10 of 100");
  });

  it("clamps the announced value and leaves node labels unnamed", async () => {
    await renderThemed(<ProgressBar value={250} label={<Text>node</Text>} />);
    expect(track().props.accessibilityValue.now).toBe(100);
    expect(track().props.accessibilityLabel).toBeUndefined();
    await renderThemed(<ProgressBar value={-3} label={12} />);
    expect(track().props.accessibilityValue.now).toBe(0);
    expect(track().props.accessibilityLabel).toBe("12");
  });

  it.each([
    ["success", "#10b981"],
    ["warning", "#f59e0b"],
    ["error", "#ef4444"],
  ] as const)("paints the %s tone", async (tone, hex) => {
    await renderThemed(<ProgressBar value={50} tone={tone} />);
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ backgroundColor: hex });
  });

  it("uses the ring accent on dark", async () => {
    await renderThemed(<ProgressBar value={50} />, "dark");
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ backgroundColor: "#6b90b8" });
  });
});

describe("ProgressBar marker", () => {
  it("turns green at or above the marker and amber below it, and an explicit tone wins", async () => {
    await renderThemed(<ProgressBar value={70} marker={62} />);
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ backgroundColor: "#10b981" });
    expect(screen.getByTestId("progress-marker", { includeHiddenElements: true })).toHaveStyle({ left: "62%" });
    await renderThemed(<ProgressBar value={50} marker={62} />);
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ backgroundColor: "#f59e0b" });
    await renderThemed(<ProgressBar value={50} marker={62} tone="error" />);
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ backgroundColor: "#ef4444" });
  });

  it("describes the marker and pins its label to the nearer side", async () => {
    await renderThemed(<ProgressBar value={50} marker={20} markerLabel="Target 20%" />);
    expect(track().props.accessibilityHint).toBe("Target 20%");
    expect(screen.getByTestId("progress-marker-label")).toHaveStyle({ paddingLeft: "20%", alignItems: "flex-start" });
    await renderThemed(<ProgressBar value={50} marker={80} markerLabel={<Text>node</Text>} accessibilityHint="own" />);
    expect(track().props.accessibilityHint).toBe("own");
    expect(screen.getByTestId("progress-marker-label")).toHaveStyle({ paddingRight: "20%", alignItems: "flex-end" });
  });

  it("ignores a marker that is not finite and a marker label without a marker", async () => {
    await renderThemed(<ProgressBar value={50} marker={Number.NaN} markerLabel="x" />);
    expect(screen.queryByTestId("progress-marker", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId("progress-marker-label")).toBeNull();
    await renderThemed(<ProgressBar value={50} marker={null} />);
    expect(screen.queryByTestId("progress-marker", { includeHiddenElements: true })).toBeNull();
  });
});

describe("ProgressBar (indeterminate)", () => {
  it("is busy, has no value text and slides a native-driven loop once laid out", async () => {
    const stop = jest.fn();
    const start = jest.fn();
    const loop = jest.spyOn(Animated, "loop").mockReturnValue({ start, stop, reset: jest.fn() });
    const view = await renderThemed(<ProgressBar label="Loading" marker={5} markerLabel="m" />);
    expect(track().props.accessibilityState).toEqual({ busy: true });
    expect(track().props.accessibilityValue).toEqual({ min: 0, max: 100 });
    expect(screen.queryByText("0%")).toBeNull();
    expect(screen.queryByTestId("progress-marker", { includeHiddenElements: true })).toBeNull();
    expect(loop).not.toHaveBeenCalled();
    await fireEvent(track(), "layout", { nativeEvent: { layout: { width: 200, height: 8, x: 0, y: 0 } } });
    expect(loop).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalled();
    expect(screen.getByTestId("progress-indeterminate")).toHaveStyle({ width: 80, opacity: 1 });
    await view.unmount();
    expect(stop).toHaveBeenCalled();
  });

  it("stays static, dimmed, under reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    const loop = jest.spyOn(Animated, "loop");
    await renderThemed(<ProgressBar />);
    await act(async () => {});
    await fireEvent(track(), "layout", { nativeEvent: { layout: { width: 200, height: 8, x: 0, y: 0 } } });
    expect(loop).not.toHaveBeenCalled();
    expect(screen.getByTestId("progress-indeterminate")).toHaveStyle({ opacity: 0.6 });
  });
});
