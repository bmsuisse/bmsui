import { createContext, useContext, useMemo } from "react";
import type { ReactElement, ReactNode } from "react";
import { useColorScheme } from "react-native";
import { createTheme, darkTheme, lightTheme } from "./theme";
import type { ColorScheme, DeepPartial, Theme } from "./theme";

const ThemeContext = /* @__PURE__ */ createContext<Theme>(lightTheme);

export interface BmsThemeProviderProps {
  /** `"system"` follows the device setting. @default "system" */
  scheme?: ColorScheme | "system";
  /** Per-scheme overrides on the reference theme, e.g. `bmsBrand`. */
  brand?: Record<ColorScheme, DeepPartial<Theme>>;
  /** Final overrides, applied after `brand`. */
  theme?: DeepPartial<Theme>;
  children: ReactNode;
}

/** Sets the theme of every `@bmsuisse/ui-native` component below it. Without a provider: `lightTheme`. */
export function BmsThemeProvider({ scheme = "system", brand, theme, children }: BmsThemeProviderProps): ReactElement {
  const system = useColorScheme();
  const resolved: ColorScheme = scheme === "system" ? (system === "dark" ? "dark" : "light") : scheme;
  const value = useMemo(
    () => createTheme(createTheme(resolved === "dark" ? darkTheme : lightTheme, brand?.[resolved]), theme),
    [resolved, brand, theme],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
