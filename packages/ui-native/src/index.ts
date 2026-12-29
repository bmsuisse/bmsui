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
export type { DialogContentProps, DialogPanelProps } from "./primitives/dialog";
export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
  DialogTrigger,
} from "./primitives/dialog";
export type { SheetContentProps, SheetPanelProps } from "./primitives/sheet";
export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
} from "./primitives/sheet";
export type {
  DropdownMenuCheckboxItemProps,
  DropdownMenuContentProps,
  DropdownMenuItemProps,
  DropdownMenuRadioGroupProps,
  DropdownMenuRadioItemProps,
  MenuSelectEvent,
} from "./primitives/dropdown-menu";
export {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "./primitives/dropdown-menu";
export type { PopoverAnchorProps, PopoverContentProps } from "./primitives/popover";
export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./primitives/popover";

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
export type { NativePickerModule } from "./patterns/nativePicker";
export { NativePickerProvider } from "./patterns/nativePicker";
export type { PhoneInputProps } from "./patterns/PhoneInput";
export { PhoneInput } from "./patterns/PhoneInput";
export type { SearchBarProps } from "./patterns/SearchBar";
export { SearchBar } from "./patterns/SearchBar";
export type { SelectFieldProps, SelectOption } from "./patterns/SelectField";
export { SelectField } from "./patterns/SelectField";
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

// --- compound primitives (web JSX shapes) -------------------------------------
export type { SelectContentProps, SelectItemProps, SelectProps, SelectTriggerProps, SelectValueProps } from "./primitives/select";
export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./primitives/select";
export type { TabsContentProps, TabsCountTone, TabsProps, TabsTriggerProps, TabsVariant } from "./primitives/tabs";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "./primitives/tabs";
export type { CollapsibleContentProps, CollapsibleProps, CollapsibleTriggerProps } from "./primitives/collapsible";
export { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./primitives/collapsible";
export type {
  AccordionContentProps,
  AccordionItemProps,
  AccordionProps,
  AccordionTriggerProps,
  AccordionVariant,
} from "./patterns/accordion/Accordion";
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./patterns/accordion/Accordion";
export type { CollapsibleSectionProps } from "./patterns/collapsible-section/CollapsibleSection";
export { CollapsibleSection } from "./patterns/collapsible-section/CollapsibleSection";

// --- more patterns ------------------------------------------------------------
export { Avatar, AvatarGroup, getInitials, avatarColorIndex, avatarGroupLabelsFor, defaultAvatarGroupLabels } from "./patterns/avatar/Avatar";
export type { AvatarSize, AvatarProps, AvatarGroupItem, AvatarGroupLabels, AvatarGroupProps } from "./patterns/avatar/Avatar";
export { Chip, chipLabelsFor, defaultChipLabels } from "./patterns/chip/Chip";
export type { ChipProps, ChipLabels, ChipSize, ChipTone } from "./patterns/chip/Chip";
export { Banner, BannerAction, bannerLabelsFor, defaultBannerLabels } from "./patterns/banner/Banner";
export type { BannerProps, BannerActionProps, BannerLabels, BannerTone } from "./patterns/banner/Banner";
export { StatusDot } from "./patterns/status-dot/StatusDot";
export type { StatusDotProps } from "./patterns/status-dot/StatusDot";
export { ProgressBar, clampPercent } from "./patterns/progress/ProgressBar";
export type { ProgressBarProps, ProgressTone } from "./patterns/progress/ProgressBar";
export { Fab, BOTTOM_NAVIGATION_HEIGHT } from "./patterns/fab/Fab";
export type { FabProps } from "./patterns/fab/Fab";
export { PageHeader, pageHeaderLabelsFor, defaultPageHeaderLabels } from "./patterns/page-header/PageHeader";
export type { PageHeaderProps, PageHeaderLabels, PageHeaderBadge } from "./patterns/page-header/PageHeader";
export {
  BottomNavigation,
  BottomNavigationAction,
  bottomNavigationLabelsFor,
  defaultBottomNavigationLabels,
} from "./patterns/bottom-navigation/BottomNavigation";
export type {
  BottomNavigationProps,
  BottomNavigationItem,
  BottomNavigationLabels,
  BottomNavigationActionProps,
} from "./patterns/bottom-navigation/BottomNavigation";
export { Timestamp } from "./patterns/timestamp/Timestamp";
export type { TimestampProps, TimestampFormat } from "./patterns/timestamp/Timestamp";
export { formatRelativeTime, relativeRefreshInterval } from "./patterns/timestamp/formatRelativeTime";
export type { RelativeTimeStyle } from "./patterns/timestamp/formatRelativeTime";
export { TrendDelta } from "./patterns/trend-delta/TrendDelta";
export type { TrendDeltaProps } from "./patterns/trend-delta/TrendDelta";
export { ButtonGroup } from "./patterns/button-group/ButtonGroup";
export type { ButtonGroupProps, ButtonGroupOption } from "./patterns/button-group/ButtonGroup";
export { RadioList } from "./patterns/radio-list/RadioList";
export type { RadioListProps, RadioListOption } from "./patterns/radio-list/RadioList";
export { Combobox } from "./patterns/combobox/Combobox";
export type { ComboboxMultiProps, ComboboxOption, ComboboxProps, ComboboxSingleProps } from "./patterns/combobox/Combobox";
export { renderIcon } from "./patterns/visual";
export type { NativeIcon, NativeIconProps } from "./patterns/visual";
