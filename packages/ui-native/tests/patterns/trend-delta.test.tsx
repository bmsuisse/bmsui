import { screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { TrendDelta } from "../../src/patterns/trend-delta/TrendDelta";
import { renderThemed } from "../utils";

describe("TrendDelta", () => {
  it("shows a green up arrow for a rise and speaks sign and verdict", async () => {
    await renderThemed(<TrendDelta value={4} suffix="vs PY" testID="td" />);
    expect(screen.getByText("▲")).toBeTruthy();
    expect(screen.getByText("4%", { exact: false })).toHaveStyle({ color: "#065f46" });
    expect(screen.getByTestId("td").props.accessibilityLabel).toBe("+4% (better) vs PY");
    expect(screen.getByText("vs PY")).toBeTruthy();
  });

  it("shows a red down arrow for a fall; invert flips the verdict", async () => {
    await renderThemed(<TrendDelta value={-1.5} testID="a" />);
    expect(screen.getByTestId("a").props.accessibilityLabel).toBe("−1.5% (worse)");
    expect(screen.getByText("▼")).toBeTruthy();
    await renderThemed(<TrendDelta value={-2} invert testID="b" />);
    expect(screen.getByTestId("b").props.accessibilityLabel).toBe("−2% (better)");
    await renderThemed(<TrendDelta value={2} invert testID="c" />);
    expect(screen.getByTestId("c").props.accessibilityLabel).toBe("+2% (worse)");
  });

  it("treats a change below 0.05 as flat", async () => {
    await renderThemed(<TrendDelta value={0.04} testID="td" />);
    expect(screen.queryByText("▲")).toBeNull();
    expect(screen.getByTestId("td").props.accessibilityLabel).toBe("0%");
  });

  it("shows a dash for a non-finite value", async () => {
    await renderThemed(<TrendDelta value={Number.NaN} testID="td" />);
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByTestId("td").props.accessibilityLabel).toBe("—");
  });

  it("takes a custom format, node suffix and the locale", async () => {
    await renderThemed(<TrendDelta value={-12.34} format={(abs) => `${abs.toFixed(2)} pts`} suffix={<Text>sfx</Text>} style={{ margin: 1 }} testID="td" />);
    expect(screen.getByText("12.34 pts", { exact: false })).toBeTruthy();
    expect(screen.getByTestId("td").props.accessibilityLabel).toBe("−12.34 pts (worse)");
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <TrendDelta value={1.5} testID="de" />
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("de").props.accessibilityLabel).toBe("+1,5% (besser)");
    await renderThemed(<TrendDelta value={1.5} locale="en-US" testID="us" />);
    expect(screen.getByTestId("us").props.accessibilityLabel).toBe("+1.5% (better)");
  });
});
