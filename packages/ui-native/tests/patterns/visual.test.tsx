import { screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { accentColor, renderIcon, toneDotColor, withAlpha } from "../../src/patterns/visual";
import type { NativeIconProps } from "../../src/patterns/visual";
import { darkTheme, lightTheme } from "../../src/theme/theme";
import { renderThemed } from "../utils";

describe("visual helpers", () => {
  it("renders an icon component with colour and size, and a node as is", async () => {
    const Icon = ({ color, size, strokeWidth }: NativeIconProps) => <Text testID="i">{`${color}/${size}/${strokeWidth}`}</Text>;
    await renderThemed(<>{renderIcon(Icon, "#111111", 20, 2)}</>);
    expect(screen.getByTestId("i")).toHaveTextContent("#111111/20/2");
    await renderThemed(<>{renderIcon(<Text testID="n">node</Text>, "#111111", 20)}</>);
    expect(screen.getByTestId("n")).toBeTruthy();
  });

  it("adds alpha to hex colours only", () => {
    expect(withAlpha("#ff0000", 0.1)).toBe("#ff00001a");
    expect(withAlpha("#ff0000", 0)).toBe("#ff000000");
    expect(withAlpha("rgb(1,2,3)", 0.5)).toBe("rgb(1,2,3)");
  });

  it("picks the accent per scheme and the dot colour per tone", () => {
    expect(accentColor(lightTheme)).toBe(lightTheme.colors.primary);
    expect(accentColor(darkTheme)).toBe(darkTheme.colors.ring);
    expect(toneDotColor(lightTheme, "success")).toBe("#10b981");
    expect(toneDotColor(lightTheme, "neutral")).toBe(lightTheme.colors.mutedForeground);
  });
});
