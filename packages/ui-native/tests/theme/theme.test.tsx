import { screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { BmsThemeProvider, useTheme } from "../../src/theme/BmsThemeProvider";
import { bmsBrand, createTheme, darkTheme, lightTheme } from "../../src/theme/theme";
import { Text } from "../../src/primitives/text";
import { render } from "@testing-library/react-native";

function Probe() {
  const theme = useTheme();
  return <RNText testID="p">{`${theme.scheme}:${theme.colors.primary}:${theme.space.md}`}</RNText>;
}

describe("createTheme", () => {
  it("returns the base when there are no overrides", () => {
    expect(createTheme(lightTheme)).toBe(lightTheme);
  });

  it("merges nested overrides without mutating the base", () => {
    const next = createTheme(lightTheme, { colors: { primary: "#000000" }, space: { md: 99 }, scheme: "dark" });
    expect(next.colors.primary).toBe("#000000");
    expect(next.colors.background).toBe(lightTheme.colors.background);
    expect(next.space.md).toBe(99);
    expect(lightTheme.colors.primary).toBe("#2e4a62");
  });

  it("skips undefined overrides", () => {
    expect(createTheme(lightTheme, { colors: { primary: undefined } }).colors.primary).toBe("#2e4a62");
  });

  it("replaces a nested object when the base value is not an object", () => {
    const next = createTheme(lightTheme, { tones: { neutral: { border: "#111111" } } });
    expect(next.tones.neutral.border).toBe("#111111");
    expect(next.tones.neutral.foreground).toBe(lightTheme.tones.neutral.foreground);
  });

  it("keeps both schemes complete and the radii finite", () => {
    expect(Object.keys(darkTheme.colors).sort()).toEqual(Object.keys(lightTheme.colors).sort());
    expect(Object.keys(darkTheme.tones).sort()).toEqual(Object.keys(lightTheme.tones).sort());
    expect(lightTheme.radius.pill).toBeGreaterThan(1000);
  });
});

describe("BmsThemeProvider", () => {
  it("falls back to the light theme without a provider", async () => {
    await render(<Probe />);
    expect(screen.getByTestId("p")).toHaveTextContent("light:#2e4a62:12");
  });

  it("applies scheme, brand and theme overrides in that order", async () => {
    await render(
      <BmsThemeProvider scheme="dark" brand={bmsBrand} theme={{ space: { md: 7 } }}>
        <Probe />
      </BmsThemeProvider>,
    );
    expect(screen.getByTestId("p")).toHaveTextContent("dark:#d42325:7");
  });

  it("follows the device scheme by default", async () => {
    // jest's Appearance mock reports "light"
    await render(
      <BmsThemeProvider brand={bmsBrand}>
        <Probe />
      </BmsThemeProvider>,
    );
    expect(screen.getByTestId("p")).toHaveTextContent("light:#dc001a:12");
  });
});

describe("Text", () => {
  it.each(["body", "muted", "small", "label", "title"] as const)("renders the %s variant", async (variant) => {
    await render(
      <BmsThemeProvider scheme="light">
        <Text variant={variant} style={{ opacity: 0.9 }}>
          hello
        </Text>
      </BmsThemeProvider>,
    );
    expect(screen.getByText("hello")).toHaveStyle({ opacity: 0.9 });
  });
});
