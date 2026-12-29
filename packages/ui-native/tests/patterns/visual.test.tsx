import { render, screen } from "@testing-library/react-native";
import { Text, Text as RNText } from "react-native";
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

describe("renderIcon with component types", () => {
  const { memo, forwardRef } = require("react") as typeof import("react");
  const Plain = ({ color }: { color: string; size: number }) => <RNText>{`plain ${color}`}</RNText>;

  it("instantiates function, memo and forwardRef components", async () => {
    const Memo = memo(Plain);
    const Forwarded = forwardRef<unknown, { color: string; size: number }>((props, _ref) => <RNText>{`fwd ${props.color}`}</RNText>);
    await render(<>{renderIcon(Plain, "red", 10)}{renderIcon(Memo, "green", 10)}{renderIcon(Forwarded, "blue", 10)}</>);
    expect(screen.getByText("plain red")).toBeTruthy();
    expect(screen.getByText("plain green")).toBeTruthy();
    expect(screen.getByText("fwd blue")).toBeTruthy();
  });

  it("passes elements, arrays, strings and empty values through", () => {
    const element = <RNText>x</RNText>;
    expect(renderIcon(element, "red", 10)).toBe(element);
    const list = [element];
    expect(renderIcon(list, "red", 10)).toBe(list);
    expect(renderIcon("★", "red", 10)).toBe("★");
    expect(renderIcon(null, "red", 10)).toBeNull();
    expect(renderIcon(undefined, "red", 10)).toBeUndefined();
    const plainObject = {} as unknown as React.ReactNode;
    expect(renderIcon(plainObject, "red", 10)).toBe(plainObject);
  });
});
