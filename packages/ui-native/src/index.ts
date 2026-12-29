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
export type { TextareaProps } from "./primitives/textarea";
export { Textarea } from "./primitives/textarea";
export type { InputProps } from "./primitives/input";
export { Input } from "./primitives/input";
export { Label } from "./primitives/label";
export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./primitives/card";
export type { BadgeProps, BadgeVariant } from "./primitives/badge";
export { Badge } from "./primitives/badge";
export type { SeparatorProps } from "./primitives/separator";
export { Separator } from "./primitives/separator";
export type { SkeletonProps } from "./primitives/skeleton";
export { Skeleton } from "./primitives/skeleton";
export type { SwitchProps } from "./primitives/switch";
export { Switch } from "./primitives/switch";
export type { CheckboxProps } from "./primitives/checkbox";
export { Checkbox } from "./primitives/checkbox";
export type { RadioGroupItemProps, RadioGroupProps } from "./primitives/radio-group";
export { RadioGroup, RadioGroupItem } from "./primitives/radio-group";
export type { DialogProps } from "./primitives/dialog";
export { Dialog } from "./primitives/dialog";
export type { SheetProps } from "./primitives/sheet";
export { Sheet } from "./primitives/sheet";

// --- patterns ----------------------------------------------------------------
export type { StatusBadgeProps, StatusTone } from "./patterns/status-badge/StatusBadge";
export { StatusBadge, deriveStatusLabel, resolveStatusTone } from "./patterns/status-badge/StatusBadge";
export type { ScoreBadgeProps, ScoreThreshold } from "./patterns/score-badge/ScoreBadge";
export { ScoreBadge, defaultScoreThresholds, resolveScoreTone } from "./patterns/score-badge/ScoreBadge";
export type { AlertBoxProps, AlertBoxVariant } from "./patterns/alert-box/AlertBox";
export { AlertBox } from "./patterns/alert-box/AlertBox";
export type { SegmentedControlOption, SegmentedControlProps } from "./patterns/segmented-control/SegmentedControl";
export { SegmentedControl } from "./patterns/segmented-control/SegmentedControl";
export type { ResultCardProps, ResultListProps } from "./patterns/result-card/ResultCard";
export { ResultCard, ResultList } from "./patterns/result-card/ResultCard";
export type { ToastAction, ToastOptions, ToastTone } from "./patterns/toast/toastStore";
export { dismissToast, resetToasts, toast } from "./patterns/toast/toastStore";
export type { ToasterLabels, ToasterProps } from "./patterns/toast/Toaster";
export { Toaster, defaultToasterLabels, toasterLabelsFor } from "./patterns/toast/Toaster";
export type { FormFieldProps } from "./patterns/FormField";
export { FormField } from "./patterns/FormField";
export type { NumberInputLabels, NumberInputProps } from "./patterns/NumberInput";
export { NumberInput, defaultNumberInputLabels, numberInputLabelsFor } from "./patterns/NumberInput";
export type { DateInputError, DateInputLabels, DateInputProps } from "./patterns/DateInput";
export { DateInput, dateInputLabelsFor, defaultDateInputLabels } from "./patterns/DateInput";
export type { TimeInputError, TimeInputLabels, TimeInputProps } from "./patterns/TimeInput";
export { TimeInput, defaultTimeInputLabels, timeInputLabelsFor } from "./patterns/TimeInput";
export type { PhoneInputProps } from "./patterns/PhoneInput";
export { PhoneInput } from "./patterns/PhoneInput";
export type { SearchBarProps } from "./patterns/SearchBar";
export { SearchBar } from "./patterns/SearchBar";
export type { SelectOption, SelectProps } from "./patterns/Select";
export { Select } from "./patterns/Select";
export type { ConfirmDialogProps } from "./patterns/ConfirmDialog";
export { ConfirmDialog } from "./patterns/ConfirmDialog";
export type { FormModalProps } from "./patterns/FormModal";
export { FormModal } from "./patterns/FormModal";
export type { LoadingSpinnerProps } from "./patterns/LoadingSpinner";
export { LoadingSpinner } from "./patterns/LoadingSpinner";
export type { LoadingStateProps } from "./patterns/LoadingState";
export { LoadingState, RefreshBar } from "./patterns/LoadingState";
export type { ErrorStateLabels, ErrorStateProps, InlineErrorProps, RetryButtonProps } from "./patterns/ErrorState";
export { defaultErrorStateLabels, ErrorState, errorStateLabelsFor, InlineError } from "./patterns/ErrorState";
export type { ErrorInfo, ErrorInput } from "./lib/errorState";
export { toErrorInfo } from "./lib/errorState";
export type { EmptyStateProps, FilteredEmptyStateLabels, FilteredEmptyStateProps } from "./patterns/EmptyState";
export {
  defaultFilteredEmptyStateLabels,
  EmptyState,
  FilteredEmptyState,
  filteredEmptyStateLabelsFor,
} from "./patterns/EmptyState";
export type { AsyncBoundaryProps } from "./patterns/AsyncBoundary";
export { AsyncBoundary } from "./patterns/AsyncBoundary";

// --- hooks -------------------------------------------------------------------
export { useAnnounce } from "./hooks/useAnnounce";
export { useDelayedFlag } from "./hooks/useDelayedFlag";
export { useKeyboardOffset } from "./hooks/useKeyboardOffset";
export { useReducedMotion } from "./hooks/useReducedMotion";
