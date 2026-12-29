// Public entry point for @bmsuisse/ui-native.

// --- theme -------------------------------------------------------------------
export type { BmsThemeProviderProps } from "./theme/BmsThemeProvider";
export { BmsThemeProvider, useTheme } from "./theme/BmsThemeProvider";
export type { ColorScheme, DeepPartial, Theme, ThemeColors, ToneColors, ToneName } from "./theme/theme";
export { bmsBrand, createTheme, darkTheme, lightTheme } from "./theme/theme";

// --- built-in translations ---------------------------------------------------
export type { IntegratedI18n } from "./i18n/locale";
export { BmsLocaleProvider, useFormatLocale, useIntegratedI18n, useLabels } from "./i18n/locale";
export type { BmsLanguage, MessageKey, MessageParams, Translate } from "./i18n/messages";
export { LANGUAGES, formatMessage, resolveLanguage } from "./i18n/messages";

// --- primitives --------------------------------------------------------------
export type { TextProps, TextVariant } from "./primitives/text";
export { Text } from "./primitives/text";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./primitives/button";
export { Button } from "./primitives/button";
