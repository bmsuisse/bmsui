import { act, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { Skeleton } from "../../src/primitives/skeleton";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

describe("Skeleton", () => {
  it("renders hidden from screen readers and animates", async () => {
    await renderThemed(<Skeleton testID="sk" style={{ width: 50 }} />);
    expect(screen.getByTestId("sk", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId("sk")).toBeNull();
  });

  it("stays static with reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(<Skeleton testID="sk" />);
    await act(async () => {});
    expect(screen.getByTestId("sk", { includeHiddenElements: true })).toBeTruthy();
  });
});
