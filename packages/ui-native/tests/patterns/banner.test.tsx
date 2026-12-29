import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { Banner, BannerAction, defaultBannerLabels } from "../../src/patterns/banner/Banner";
import type { BannerTone } from "../../src/patterns/banner/Banner";
import { renderThemed } from "../utils";

const bar = () => screen.getByTestId("banner-bar");

describe("Banner", () => {
  it("shows the message in a live region", async () => {
    await renderThemed(<Banner testID="b">Offline</Banner>);
    expect(screen.getByText("Offline")).toBeTruthy();
    expect(screen.getByTestId("b").props.accessibilityLiveRegion).toBe("polite");
    expect(bar()).toHaveStyle({ backgroundColor: "#f8f8f8" });
    expect(screen.queryByTestId("banner-dismiss")).toBeNull();
  });

  it.each<[BannerTone, "light" | "dark", string]>([
    ["neutral", "dark", "#19202f"],
    ["info", "light", "#e0f2fe"],
    ["info", "dark", "#082f49"],
    ["warning", "light", "#fbbf24"],
    ["brand", "light", "#2e4a62"],
    ["brand", "dark", "#2e4a62"],
    ["danger", "light", "#b91c1c"],
    ["danger", "dark", "#991b1b"],
  ])("paints the %s tone on %s", async (tone, scheme, bg) => {
    await renderThemed(<Banner tone={tone}>x</Banner>, scheme);
    expect(bar()).toHaveStyle({ backgroundColor: bg });
  });

  it("announces urgent errors as an alert", async () => {
    await renderThemed(<Banner role="alert" testID="b">Session expired</Banner>);
    expect(screen.getByTestId("b").props.accessibilityLiveRegion).toBe("assertive");
    expect(screen.getByTestId("b").props.accessibilityRole).toBe("alert");
  });

  it("keeps the wrapper mounted but empties it when closed", async () => {
    await renderThemed(<Banner open={false} testID="b">Offline</Banner>);
    expect(screen.getByTestId("b")).toBeTruthy();
    expect(screen.queryByText("Offline")).toBeNull();
  });

  it("renders a decorative icon, actions and a dismiss button", async () => {
    const onDismiss = jest.fn();
    const onPress = jest.fn();
    await renderThemed(
      <Banner icon={<Text>i</Text>} onDismiss={onDismiss} actions={<BannerAction onPress={onPress}>Reload</BannerAction>} animated safeArea topInset={20} style={{ margin: 1 }}>
        New version
      </Banner>,
    );
    expect(screen.getByText("i", { includeHiddenElements: true })).toBeTruthy();
    expect(bar()).toHaveStyle({ paddingTop: 28 });
    await fireEvent.press(screen.getByRole("button", { name: defaultBannerLabels.dismiss }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Reload" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows only actions without a dismiss button, and translates the dismiss label", async () => {
    await renderThemed(<Banner actions={<BannerAction>Go</BannerAction>}>x</Banner>);
    expect(screen.queryByTestId("banner-dismiss")).toBeNull();
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <Banner onDismiss={() => {}}>x</Banner>
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("banner-dismiss").props.accessibilityLabel).not.toBe("Dismiss");
    await renderThemed(<Banner onDismiss={() => {}} labels={{ dismiss: "Close it" }}>x</Banner>);
    expect(screen.getByRole("button", { name: "Close it" })).toBeTruthy();
  });
});

describe("BannerAction", () => {
  it("is tinted with the banner text colour", async () => {
    await renderThemed(<Banner tone="warning" actions={<BannerAction testID="a">Go</BannerAction>}>x</Banner>);
    expect(screen.getByTestId("a")).toHaveStyle({ borderColor: "#451a0366" });
    expect(screen.getByText("Go")).toHaveStyle({ color: "#451a03" });
  });

  it("falls back to the theme foreground outside a banner and supports disabled", async () => {
    const onPress = jest.fn();
    await renderThemed(<BannerAction testID="a" disabled onPress={onPress} style={{ margin: 1 }}>Go</BannerAction>);
    expect(screen.getByTestId("a")).toHaveStyle({ borderColor: "#14161866", opacity: 0.5 });
    expect(screen.getByTestId("a")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("a"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("is enabled by default", async () => {
    await renderThemed(<BannerAction testID="a">Go</BannerAction>);
    expect(screen.getByTestId("a")).toBeEnabled();
    expect(screen.getByTestId("a")).toHaveStyle({ opacity: 1 });
  });
});
