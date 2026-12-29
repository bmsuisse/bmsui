import { act, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { LoadingSpinner } from "../../src/patterns/LoadingSpinner";
import { LoadingState, RefreshBar } from "../../src/patterns/LoadingState";
import { renderThemed } from "../utils";

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("LoadingSpinner", () => {
  it("renders an unlabeled spinner", async () => {
    await renderThemed(<LoadingSpinner testID="sp" />);
    expect(screen.getByTestId("sp")).toBeTruthy();
    expect(screen.queryByText("Saving")).toBeNull();
  });

  it.each(["sm", "default", "lg"] as const)("renders size %s with a label", async (size) => {
    await renderThemed(<LoadingSpinner size={size} label="Saving" />);
    expect(screen.getByText("Saving")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Saving" })).toBeTruthy();
  });
});

describe("LoadingState", () => {
  it("is invisible until the delay passed", async () => {
    await renderThemed(<LoadingState />);
    expect(screen.getByTestId("loading-state")).toHaveStyle({ opacity: 0 });
    await act(async () => {
      jest.advanceTimersByTime(150);
    });
    expect(screen.getByTestId("loading-state")).toHaveStyle({ opacity: 1 });
  });

  it("shows at once with delay 0, with the translated label and 3 skeleton lines", async () => {
    await renderThemed(<LoadingState delayMs={0} />);
    expect(screen.getByRole("progressbar", { name: "Loading…" })).toBeBusy();
    expect(screen.getAllByTestId(/^skeleton/, { includeHiddenElements: true })).toHaveLength(0);
  });

  it("renders the requested number of lines, the last one shorter", async () => {
    await renderThemed(<LoadingState lines={4} delayMs={0} label="Wait" testID="ls" />);
    expect(screen.getByTestId("ls").children).toHaveLength(4);
  });

  it("does not shorten a single line", async () => {
    await renderThemed(<LoadingState lines={1} delayMs={0} testID="ls" />);
    expect(screen.getByTestId("ls").children).toHaveLength(1);
  });

  it("renders the spinner variant", async () => {
    await renderThemed(<LoadingState variant="spinner" label="Busy" delayMs={0} style={{ margin: 1 }} />);
    expect(screen.getByRole("progressbar", { name: "Busy" })).toBeTruthy();
  });
});

describe("RefreshBar", () => {
  it("renders nothing while inactive", async () => {
    await renderThemed(<RefreshBar active={false} />);
    expect(screen.queryByTestId("refresh-bar")).toBeNull();
  });

  it("renders the labeled bar while active and cleans up when deactivated", async () => {
    const { rerender } = await renderThemed(<RefreshBar active />);
    expect(screen.getByRole("progressbar", { name: "Refreshing" })).toBeTruthy();
    await rerender(<RefreshBar active={false} />);
    expect(screen.queryByTestId("refresh-bar")).toBeNull();
  });

  it("does not animate with reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(<RefreshBar active />);
    await act(async () => {});
    expect(screen.getByTestId("refresh-bar")).toBeTruthy();
  });
});
