import { render, renderHook, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import type { ReactNode } from "react";
import { BmsLocaleProvider, I18nText, getI18n, useFormatLocale, useIntegratedI18n, useLabels } from "../../src/i18n/locale";

const wrap = (locale: string) => ({ children }: { children: ReactNode }) => (
  <BmsLocaleProvider locale={locale}>{children}</BmsLocaleProvider>
);

describe("locale", () => {
  it("defaults to English texts and Swiss-German number formats without a provider", async () => {
    const { result } = await renderHook(() => ({ i18n: useIntegratedI18n(), format: useFormatLocale() }));
    expect(result.current.i18n.language).toBe("en");
    expect(result.current.i18n.explicit).toBe(false);
    expect(result.current.format).toBe("de-CH");
  });

  it("takes language and format locale from the provider; a component locale wins", async () => {
    const { result } = await renderHook(() => ({ i18n: useIntegratedI18n(), format: useFormatLocale(), own: useFormatLocale("it-CH"), de: useIntegratedI18n("de-CH") }), {
      wrapper: wrap("fr-CH"),
    });
    expect(result.current.i18n.language).toBe("fr");
    expect(result.current.format).toBe("fr-CH");
    expect(result.current.own).toBe("it-CH");
    expect(result.current.de.t("common.close")).toBe("Schliessen");
  });

  it("returns one stable object per tag", () => {
    expect(getI18n("de-CH")).toBe(getI18n("de-CH"));
    expect(getI18n("de-CH")).not.toBe(getI18n("de-CH", false));
  });

  it("merges label overrides over built-in texts and ignores undefined", async () => {
    const factory = (i18n: ReturnType<typeof useIntegratedI18n>) => ({ close: i18n.t("common.close"), back: i18n.t("common.back") });
    const { result, rerender } = await renderHook(({ o }: { o?: { close?: string; back?: string } }) => useLabels(factory, o), {
      wrapper: wrap("de"),
      initialProps: {},
    });
    const base = result.current;
    expect(base.close).toBe("Schliessen");
    await rerender({ o: { close: "X", back: undefined } });
    expect(result.current).toEqual({ close: "X", back: base.back });
    await rerender({});
    expect(result.current).toBe(base);
  });

  it("renders one built-in text", async () => {
    await render(
      <BmsLocaleProvider locale="de">
        <Text testID="t">
          <I18nText k="common.close" />
        </Text>
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("t")).toHaveTextContent("Schliessen");
  });
});
