import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { BmsThemeProvider } from "../src/theme/BmsThemeProvider";
import type { ColorScheme } from "../src/theme/theme";

/** Renders `ui` under the theme provider (light by default). */
export function renderThemed(ui: ReactElement, scheme: ColorScheme = "light") {
  return render(<BmsThemeProvider scheme={scheme}>{ui}</BmsThemeProvider>);
}
