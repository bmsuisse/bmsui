import { act, render } from "@testing-library/react-native";
import { memo } from "react";
import { Text as RNText } from "react-native";
import { BmsLocaleProvider, useIntegratedI18n } from "../../src/i18n/locale";
import { Button } from "../../src/primitives/button";
import { BmsThemeProvider, useTheme } from "../../src/theme/BmsThemeProvider";
import { bmsBrand } from "../../src/theme/theme";
import { medianMsAsync, report } from "./measure";

// Exact render counts (deterministic) plus wall-clock budgets ~10x the measured median.
describe("provider stability", () => {
  it("theme consumers do not re-render when the provider re-renders with equal props", async () => {
    let renders = 0;
    const Consumer = memo(function Consumer() {
      renders++;
      return <RNText>{useTheme().scheme}</RNText>;
    });
    const tree = (n: number) => (
      <BmsThemeProvider scheme="dark" brand={bmsBrand}>
        <Consumer key="c" />
        <RNText>{n}</RNText>
      </BmsThemeProvider>
    );
    const { rerender } = await render(tree(0));
    for (let i = 1; i <= 20; i++) await rerender(tree(i));
    expect(renders).toBe(1);
  });

  it("locale consumers do not re-render when the provider re-renders with the same locale", async () => {
    let renders = 0;
    const Consumer = memo(function Consumer() {
      renders++;
      return <RNText>{useIntegratedI18n().t("common.close")}</RNText>;
    });
    const tree = (n: number) => (
      <BmsLocaleProvider locale="de-CH">
        <Consumer />
        <RNText>{n}</RNText>
      </BmsLocaleProvider>
    );
    const { rerender } = await render(tree(0));
    for (let i = 1; i <= 20; i++) await rerender(tree(i));
    expect(renders).toBe(1);
  });
});

describe("mount cost", () => {
  it("mounts 200 buttons under a themed provider within budget", async () => {
    const ms = await medianMsAsync(async () => {
      const { unmount } = await render(
        <BmsThemeProvider scheme="light">
          {Array.from({ length: 200 }, (_, i) => (
            <Button key={i}>{`Button ${i}`}</Button>
          ))}
        </BmsThemeProvider>,
      );
      await act(async () => unmount());
    });
    report(`mount 200 buttons`, ms);
    expect(ms).toBeLessThan(1_000);
  });
});
