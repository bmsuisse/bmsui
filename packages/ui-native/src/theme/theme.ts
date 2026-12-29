// Hand-ported from packages/ui (demo/src/globals.css + .storybook/brands.css). RN has no oklch: values are sRGB hex.
export type ColorScheme = "light" | "dark";
export type ToneName = "success" | "warning" | "error" | "info" | "neutral";

export interface ToneColors {
  background: string;
  foreground: string;
  border: string;
}

export interface ThemeColors {
  background: string;
  foreground: string;
  primary: string;
  primaryForeground: string;
  muted: string;
  mutedForeground: string;
  popover: string;
  popoverForeground: string;
  accent: string;
  accentForeground: string;
  destructive: string;
  destructiveForeground: string;
  border: string;
  input: string;
  ring: string;
  overlay: string;
}

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  tones: Record<ToneName, ToneColors>;
  /** Corner radii in dp; `pill` is a full round. */
  radius: { sm: number; md: number; lg: number; xl: number; pill: number };
  /** Spacing steps in dp (4-based). */
  space: { xs: number; sm: number; md: number; lg: number; xl: number };
  fontSize: { xs: number; sm: number; md: number; lg: number; xl: number };
  /** Minimum touch target in dp (Apple HIG 44, Material 48). */
  touchTarget: number;
}

export type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

const BASE_RADIUS = 10;
const shared = {
  radius: {
    sm: BASE_RADIUS * 0.6,
    md: BASE_RADIUS * 0.8,
    lg: BASE_RADIUS,
    xl: BASE_RADIUS * 1.4,
    pill: 9999,
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 },
  fontSize: { xs: 12, sm: 14, md: 16, lg: 18, xl: 22 },
  touchTarget: 44,
} as const;

export const lightTheme: Theme = {
  scheme: "light",
  colors: {
    background: "#fcfcfc",
    foreground: "#141618",
    primary: "#2e4a62",
    primaryForeground: "#ffffff",
    muted: "#f8f8f8",
    mutedForeground: "#575e66",
    popover: "#ffffff",
    popoverForeground: "#141618",
    accent: "#3d6080",
    accentForeground: "#ffffff",
    destructive: "#d8151e",
    destructiveForeground: "#ffffff",
    border: "#dcdfe4",
    input: "#dcdfe4",
    ring: "#2e4a62",
    overlay: "rgba(0,0,0,0.5)",
  },
  tones: {
    success: { background: "#10b9811f", foreground: "#065f46", border: "#10b981" },
    warning: { background: "#f59e0b1f", foreground: "#92400e", border: "#f59e0b" },
    info: { background: "#0ea5e91f", foreground: "#075985", border: "#0ea5e9" },
    error: { background: "#d8151e1f", foreground: "#991b1b", border: "#d8151e" },
    neutral: { background: "#f8f8f8", foreground: "#575e66", border: "#dcdfe4" },
  },
  ...shared,
};

export const darkTheme: Theme = {
  scheme: "dark",
  colors: {
    background: "#0a0e18",
    foreground: "#f2f5fc",
    primary: "#2e4a62",
    primaryForeground: "#ffffff",
    muted: "#19202f",
    mutedForeground: "#848c9e",
    popover: "#111723",
    popoverForeground: "#f2f5fc",
    accent: "#6b90b8",
    accentForeground: "#0a0e18",
    destructive: "#fc5950",
    destructiveForeground: "#0a0e18",
    border: "#2c3549",
    input: "#2c3549",
    ring: "#6b90b8",
    overlay: "rgba(0,0,0,0.6)",
  },
  tones: {
    success: { background: "#10b98133", foreground: "#6ee7b7", border: "#10b981" },
    warning: { background: "#f59e0b33", foreground: "#fcd34d", border: "#f59e0b" },
    info: { background: "#0ea5e933", foreground: "#7dd3fc", border: "#0ea5e9" },
    error: { background: "#fc595033", foreground: "#fca5a5", border: "#fc5950" },
    neutral: { background: "#19202f", foreground: "#848c9e", border: "#2c3549" },
  },
  ...shared,
};

/** BMS corporate red on top of the reference theme (brands.css, `data-brand="bms"`). */
export const bmsBrand: Record<ColorScheme, DeepPartial<Theme>> = {
  light: {
    colors: { primary: "#dc001a", primaryForeground: "#ffffff", ring: "#dc001a", accent: "#d73431" },
  },
  dark: {
    colors: {
      primary: "#d42325",
      primaryForeground: "#ffffff",
      ring: "#ff534b",
      accent: "#ff534b",
      accentForeground: "#0a0e18",
    },
  },
};

/** `base` with the (nested) `overrides` applied; neither is mutated. */
export function createTheme(base: Theme, overrides?: DeepPartial<Theme>): Theme {
  return overrides ? (merge(base, overrides) as Theme) : base;
}

function merge(base: object, overrides: object): object {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) continue;
    const current = out[key];
    out[key] =
      typeof value === "object" && value !== null && typeof current === "object" && current !== null
        ? merge(current, value)
        : value;
  }
  return out;
}
