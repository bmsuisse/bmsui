// Public entry point for @bmsuisse/ui.

// --- built-in translations ----------------------------------------------------
export type { IntegratedI18n } from "./i18n/locale";
export { BmsLocaleProvider, useFormatLocale, useIntegratedI18n } from "./i18n/locale";
export type { BmsLanguage, MessageKey, MessageParams, Translate } from "./i18n/messages";
export { LANGUAGES, formatMessage, resolveLanguage } from "./i18n/messages";

// --- primitives (shadcn/ui-based) -------------------------------------------
export type { ButtonProps } from "./primitives/button";
export { Button, buttonVariants } from "./primitives/button";
export type { InputProps } from "./primitives/input";
export { Input } from "./primitives/input";
export { Label } from "./primitives/label";
export type { TextareaProps } from "./primitives/textarea";
export { Textarea } from "./primitives/textarea";
export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./primitives/card";
export type { BadgeProps } from "./primitives/badge";
export { Badge, badgeVariants } from "./primitives/badge";
export {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./primitives/dialog";
export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./primitives/popover";
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./primitives/select";
export { Skeleton } from "./primitives/skeleton";
export { Checkbox } from "./primitives/checkbox";
export type { SwitchProps } from "./primitives/switch";
export { Switch } from "./primitives/switch";
export type { TabsCountTone, TabsListProps, TabsOverflow, TabsVariant } from "./primitives/tabs";
export { Tabs, TabsContent, TabsList, TabsTrigger } from "./primitives/tabs";
export { Separator } from "./primitives/separator";
export { ScrollArea, ScrollBar } from "./primitives/scroll-area";
export type { SelectTriggerProps } from "./primitives/select";
export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./primitives/table";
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "./primitives/dropdown-menu";
export type { SheetContentProps } from "./primitives/sheet";
export {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
  sheetVariants,
} from "./primitives/sheet";
export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./primitives/tooltip";
export { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./primitives/collapsible";
export {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "./primitives/context-menu";
export type { LinkLabels, LinkProps } from "./primitives/link";
export { defaultLinkLabels, Link, linkVariants } from "./primitives/link";
export { HoverCard, HoverCardContent, HoverCardTrigger } from "./primitives/hover-card";
export { RadioGroup, RadioGroupItem } from "./primitives/radio-group";
export type { SliderProps } from "./primitives/slider";
export { Slider } from "./primitives/slider";

// --- patterns (composed on top of the primitives above) ---------------------
export type { ModalProps } from "./patterns/modal/Modal";
export { Modal, ModalBody, ModalFooter } from "./patterns/modal/Modal";
export type { ConfirmDialogProps } from "./patterns/modal/ConfirmDialog";
export { ConfirmDialog } from "./patterns/modal/ConfirmDialog";
export type { DialogActionsProps } from "./patterns/modal/DialogActions";
export { DialogActions } from "./patterns/modal/DialogActions";
export type { FormModalProps } from "./patterns/modal/FormModal";
export { FormModal } from "./patterns/modal/FormModal";
export type { ResponsivePanelProps, ResponsivePanelSize } from "./patterns/modal/ResponsivePanel";
export { ResponsivePanel } from "./patterns/modal/ResponsivePanel";
export type { QuestionDialogAction, QuestionDialogProps } from "./patterns/modal/QuestionDialog";
export { QuestionDialog } from "./patterns/modal/QuestionDialog";
export type {
  ReasonDialogLabels,
  ReasonDialogProps,
  ReasonDialogResult,
  ReasonOption,
} from "./patterns/reason-dialog/ReasonDialog";
export { defaultReasonDialogLabels, ReasonDialog } from "./patterns/reason-dialog/ReasonDialog";

export type { FormFieldProps } from "./patterns/form-field/FormField";
export { FormField } from "./patterns/form-field/FormField";

export type { GridColumn as ComboboxColumn } from "./lib/optionGrid";

export type {
  ComboboxMultiProps,
  ComboboxOption,
  ComboboxProps,
  ComboboxSingleProps,
} from "./patterns/combobox/Combobox";
export { Combobox } from "./patterns/combobox/Combobox";

export type { TagComboboxOption, TagComboboxProps } from "./patterns/tag-combobox/TagCombobox";
export { TagCombobox } from "./patterns/tag-combobox/TagCombobox";

export type { AlertBoxProps, AlertBoxVariant } from "./patterns/alert-box/AlertBox";
export { AlertBox } from "./patterns/alert-box/AlertBox";

export type { StatusBadgeProps, StatusTone } from "./patterns/status-badge/StatusBadge";
export { StatusBadge } from "./patterns/status-badge/StatusBadge";

export type { ButtonGroupOption, ButtonGroupProps } from "./patterns/button-group/ButtonGroup";
export { ButtonGroup } from "./patterns/button-group/ButtonGroup";

export type {
  LoadingOverlayProps,
  LoadingSpinnerProps,
} from "./patterns/loading-spinner/LoadingSpinner";
export {
  LoadingOverlay,
  LoadingSpinner,
  loadingSpinnerIconVariants,
} from "./patterns/loading-spinner/LoadingSpinner";

export type { LoadingStateProps } from "./patterns/loading-spinner/LoadingState";
export { LoadingState, RefreshBar, useDelayedFlag } from "./patterns/loading-spinner/LoadingState";
export type { ErrorInfo, ErrorInput } from "./lib/errorState";
export { toErrorInfo } from "./lib/errorState";
export type {
  ErrorStateLabels,
  ErrorStateProps,
  RetryButtonProps,
  InlineErrorProps,
} from "./patterns/error-state/ErrorState";
export { defaultErrorStateLabels, ErrorState, InlineError } from "./patterns/error-state/ErrorState";
export type { AsyncBoundaryProps } from "./patterns/async-boundary/AsyncBoundary";
export { AsyncBoundary } from "./patterns/async-boundary/AsyncBoundary";

export type { SearchBarProps } from "./patterns/search-bar/SearchBar";
export { SearchBar } from "./patterns/search-bar/SearchBar";

export type { DonutSegment, KpiCardProps, KpiTone } from "./patterns/kpi-card/KpiCard";
export { DonutChart, KpiCard, Sparkline } from "./patterns/kpi-card/KpiCard";

export type { SearchPanelMode, SearchPanelProps } from "./patterns/search-panel/SearchPanel";
export { SearchPanel } from "./patterns/search-panel/SearchPanel";
export type { SearchTriggerProps } from "./patterns/search-panel/SearchTrigger";
export { SearchTrigger } from "./patterns/search-panel/SearchTrigger";

export type { NavIconProps, NavItemProps } from "./patterns/sidebar/NavItem";
export { NavItem } from "./patterns/sidebar/NavItem";
export type { NavGroupProps } from "./patterns/sidebar/NavGroup";
export { NavGroup } from "./patterns/sidebar/NavGroup";
export type { SidebarNavProps, SidebarProps } from "./patterns/sidebar/Sidebar";
export { Sidebar, SidebarNav } from "./patterns/sidebar/Sidebar";
export { useSidebarCollapsed } from "./patterns/sidebar/context";
export type { TopNavItemProps, TopNavProps } from "./patterns/top-nav/TopNav";
export { TopNav, TopNavItem } from "./patterns/top-nav/TopNav";

export type { AiButtonProps, AiButtonVariant } from "./patterns/ai/AiButton";
export { AiButton } from "./patterns/ai/AiButton";
export type { AiExplainButtonProps } from "./patterns/ai/AiExplainButton";
export { AiExplainButton } from "./patterns/ai/AiExplainButton";
export type { VoiceInputButtonProps } from "./patterns/ai/VoiceInputButton";
export { VoiceInputButton } from "./patterns/ai/VoiceInputButton";
export type { VoiceTranscriptProps } from "./patterns/ai/VoiceTranscript";
export { VoiceTranscript } from "./patterns/ai/VoiceTranscript";
export type {
  SpeechRecognitionEngine,
  SpeechRecognitionEngineFactory,
  SpeechRecognitionState,
  UseSpeechRecognitionOptions,
} from "./patterns/ai/useSpeechRecognition";
export { describeSpeechError, useSpeechRecognition } from "./patterns/ai/useSpeechRecognition";
export type {
  ChatMessageLabels,
  ChatMessageProps,
  ChatMessageStatus,
  ChatRole,
} from "./patterns/chat-message/ChatMessage";
export { ChatMessage, defaultChatMessageLabels } from "./patterns/chat-message/ChatMessage";
export type {
  ChatConversationLabels,
  ChatConversationProps,
} from "./patterns/chat-conversation/ChatConversation";
export { ChatConversation, defaultChatConversationLabels } from "./patterns/chat-conversation/ChatConversation";
export type { PromptInputLabels, PromptInputProps } from "./patterns/prompt-input/PromptInput";
export { PromptInput, defaultPromptInputLabels } from "./patterns/prompt-input/PromptInput";
export type { PromptSuggestion, PromptSuggestionsProps } from "./patterns/prompt-suggestions/PromptSuggestions";
export { PromptSuggestions } from "./patterns/prompt-suggestions/PromptSuggestions";
export type {
  ApprovalCardLabels,
  ApprovalCardProps,
  ApprovalChoice,
  ApprovalStatus,
} from "./patterns/approval-card/ApprovalCard";
export { ApprovalCard, defaultApprovalCardLabels } from "./patterns/approval-card/ApprovalCard";
export type { GuidedChoiceLabels, GuidedChoiceOption, GuidedChoiceProps } from "./patterns/guided-choice/GuidedChoice";
export { defaultGuidedChoiceLabels, GuidedChoice } from "./patterns/guided-choice/GuidedChoice";
export type { StepperProps, StepperStep } from "./patterns/stepper/Stepper";
export { Stepper } from "./patterns/stepper/Stepper";

export type {
  EmptyStateProps,
  FilteredEmptyStateLabels,
  FilteredEmptyStateProps,
} from "./patterns/empty-state/EmptyState";
export { defaultFilteredEmptyStateLabels, EmptyState, FilteredEmptyState } from "./patterns/empty-state/EmptyState";

export type { ToastAction, ToastItem, ToastOptions, ToastTone } from "./patterns/toast/toastStore";
export { MAX_TOASTS, resetToasts, toast } from "./patterns/toast/toastStore";
export type { ToasterLabels, ToasterPosition, ToasterProps } from "./patterns/toast/Toaster";
export { defaultToasterLabels, Toaster } from "./patterns/toast/Toaster";

export type { DateInputError, DateInputLabels, DateInputProps } from "./patterns/date-input/DateInput";
export { DateInput, defaultDateInputLabels } from "./patterns/date-input/DateInput";
export { datePlaceholder, formatIsoDay, parseIsoDay, shiftIsoDay, toLocalIsoDay, toLocalIsoDateTime } from "./lib/dateField";

export type { TimeInputError, TimeInputLabels, TimeInputProps } from "./patterns/time-input/TimeInput";
export { defaultTimeInputLabels, TimeInput } from "./patterns/time-input/TimeInput";
export type { DateTimeInputLabels, DateTimeInputProps } from "./patterns/time-input/DateTimeInput";
export { DateTimeInput, defaultDateTimeInputLabels } from "./patterns/time-input/DateTimeInput";
export { formatTime, parseTime, shiftTime, timePlaceholder, toTime } from "./lib/timeField";

export type { PhoneInputProps } from "./patterns/phone-input/PhoneInput";
export { PhoneInput } from "./patterns/phone-input/PhoneInput";
export { formatSwissPhone, normalizePhone } from "./lib/swissPhone";

export type { RatingLabels, RatingProps } from "./patterns/rating/Rating";
export { defaultRatingLabels, Rating } from "./patterns/rating/Rating";

export type { MetadataItem, MetadataListLabels, MetadataListProps } from "./patterns/metadata-list/MetadataList";
export { defaultMetadataListLabels, MetadataList } from "./patterns/metadata-list/MetadataList";

export type { CircularProgressProps, ProgressBarProps, ProgressTone } from "./patterns/progress/ProgressBar";
export { CircularProgress, ProgressBar } from "./patterns/progress/ProgressBar";
export type { TrendDeltaProps } from "./patterns/trend-delta/TrendDelta";
export { TrendDelta } from "./patterns/trend-delta/TrendDelta";
export type { BarListItem, BarListProps } from "./patterns/bar-list/BarList";
export { BarList } from "./patterns/bar-list/BarList";
export type { DayStripDay, DayStripProps } from "./patterns/day-strip/DayStrip";
export { DayStrip } from "./patterns/day-strip/DayStrip";
export type { FabProps } from "./patterns/fab/Fab";
export { Fab } from "./patterns/fab/Fab";

export type { TimestampFormat, TimestampProps } from "./patterns/timestamp/Timestamp";
export { Timestamp } from "./patterns/timestamp/Timestamp";
export type { RelativeTimeStyle } from "./patterns/timestamp/formatRelativeTime";
export { formatRelativeTime } from "./patterns/timestamp/formatRelativeTime";

export type { KbdProps, KeyComboLabels, KeyComboProps } from "./patterns/kbd/Kbd";
export { defaultKeyComboLabels, formatKey, Kbd, KeyCombo } from "./patterns/kbd/Kbd";
export type { Shortcut, ShortcutGroup, ShortcutSheetLabels, ShortcutSheetProps } from "./patterns/kbd/ShortcutSheet";
export { defaultShortcutSheetLabels, ShortcutSheet } from "./patterns/kbd/ShortcutSheet";

export type {
  AvatarGroupItem,
  AvatarGroupLabels,
  AvatarGroupProps,
  AvatarProps,
  AvatarSize,
} from "./patterns/avatar/Avatar";
export { Avatar, AvatarGroup, avatarColorIndex, defaultAvatarGroupLabels, getInitials } from "./patterns/avatar/Avatar";

export type {
  TimelineGroupProps,
  TimelineItemProps,
  TimelineLabels,
  TimelineProps,
  TimelineSize,
  TimelineStatus,
} from "./patterns/timeline/Timeline";
export { defaultTimelineLabels, Timeline, TimelineGroup, TimelineItem } from "./patterns/timeline/Timeline";

export type { AccordionContentProps, AccordionProps, AccordionTriggerProps, AccordionVariant } from "./patterns/accordion/Accordion";
export { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./patterns/accordion/Accordion";

export type { CollapsibleSectionProps } from "./patterns/collapsible-section/CollapsibleSection";
export { CollapsibleSection } from "./patterns/collapsible-section/CollapsibleSection";

export type { StatusDotProps } from "./patterns/status-dot/StatusDot";
export { StatusDot } from "./patterns/status-dot/StatusDot";

export type { ChipClassOptions, ChipLabels, ChipProps, ChipSize, ChipTone } from "./patterns/chip/Chip";
export { Chip, chipClass, defaultChipLabels } from "./patterns/chip/Chip";

export type { BannerLabels, BannerProps, BannerTone } from "./patterns/banner/Banner";
export { Banner, BannerAction, defaultBannerLabels } from "./patterns/banner/Banner";
export type { UpdatePromptLabels, UpdatePromptProps } from "./patterns/pwa/UpdatePrompt";
export { UpdatePrompt, defaultUpdatePromptLabels } from "./patterns/pwa/UpdatePrompt";
export type { InstallPromptLabels, InstallPromptProps } from "./patterns/pwa/InstallPrompt";
export { InstallPrompt, defaultInstallPromptLabels } from "./patterns/pwa/InstallPrompt";
export type { OfflineIndicatorLabels, OfflineIndicatorProps } from "./patterns/pwa/OfflineIndicator";
export { OfflineIndicator, defaultOfflineIndicatorLabels } from "./patterns/pwa/OfflineIndicator";

export type { ConfirmPopoverLabels, ConfirmPopoverProps } from "./patterns/confirm-popover/ConfirmPopover";
export { ConfirmPopover, defaultConfirmPopoverLabels } from "./patterns/confirm-popover/ConfirmPopover";

export type { CopyButtonLabels, CopyButtonProps } from "./patterns/copy-button/CopyButton";
export { CopyButton, defaultCopyButtonLabels } from "./patterns/copy-button/CopyButton";

export type { LiveIndicatorLabels, LiveIndicatorProps } from "./patterns/live-indicator/LiveIndicator";
export { LiveIndicator, defaultLiveIndicatorLabels } from "./patterns/live-indicator/LiveIndicator";

export type { StatStripItemProps, StatStripProps, StatStripTone } from "./patterns/stat-strip/StatStrip";
export { StatStrip, StatStripItem } from "./patterns/stat-strip/StatStrip";

export type { SkipLink, SkipLinksProps } from "./patterns/skip-links/SkipLinks";
export { SkipLinks } from "./patterns/skip-links/SkipLinks";
export type { CodeBlockLabels, CodeBlockProps } from "./patterns/code-block/CodeBlock";
export { CodeBlock, defaultCodeBlockLabels } from "./patterns/code-block/CodeBlock";
export type { JsonViewLabels, JsonViewProps } from "./patterns/json-view/JsonView";
export { defaultJsonViewLabels, JsonView } from "./patterns/json-view/JsonView";
export type { ToolCallCardProps, ToolCallGroupProps, ToolCallLabels, ToolCallStatus } from "./patterns/tool-call/ToolCall";
export { defaultToolCallLabels, formatToolDuration, ToolCallCard, ToolCallGroup } from "./patterns/tool-call/ToolCall";
export type { ReasoningLabels, ReasoningProps } from "./patterns/reasoning/Reasoning";
export { defaultReasoningLabels, Reasoning } from "./patterns/reasoning/Reasoning";
export type { CitationLabels, CitationProps, CitationSource, SourceListProps } from "./patterns/citation/Citation";
export { Citation, defaultCitationLabels, getSourceDomain, SourceList } from "./patterns/citation/Citation";
export type { TypingIndicatorProps } from "./patterns/typing-indicator/TypingIndicator";
export { TypingIndicator } from "./patterns/typing-indicator/TypingIndicator";
export type { BreadcrumbItem, BreadcrumbLinkRenderProps, BreadcrumbsLabels, BreadcrumbsProps } from "./patterns/breadcrumbs/Breadcrumbs";
export { Breadcrumbs, defaultBreadcrumbsLabels } from "./patterns/breadcrumbs/Breadcrumbs";

export type { PageHeaderBadge, PageHeaderLabels, PageHeaderProps } from "./patterns/page-header/PageHeader";
export { defaultPageHeaderLabels, PageHeader } from "./patterns/page-header/PageHeader";

export type {
  TablePageProps,
  TableResultCountLabels,
  TableResultCountProps,
  TableSearchProps,
  TableShellProps,
  TableToolbarProps,
} from "./patterns/table-shell/TableShell";
export {
  defaultTableResultCountLabels,
  TablePage,
  TableResultCount,
  TableSearch,
  TableShell,
  TableToolbar,
} from "./patterns/table-shell/TableShell";

export type { PageRangeItem, PaginationLabels, PaginationProps } from "./patterns/pagination/Pagination";
export { defaultPaginationLabels, getPageRange, Pagination } from "./patterns/pagination/Pagination";

export type { CommandItem } from "./patterns/command-palette/types";
export type {
  CommandPaletteLabels,
  CommandPaletteProps,
  CommandPaletteTriggerProps,
  UseCommandPaletteHotkeyOptions,
} from "./patterns/command-palette/CommandPalette";
export {
  CommandPalette,
  CommandPaletteTrigger,
  defaultCommandPaletteLabels,
  formatCommandPaletteShortcut,
  useCommandPaletteHotkey,
  useRecentCommands,
} from "./patterns/command-palette/CommandPalette";
export { scoreCommand } from "./patterns/command-palette/commandFilter";
export {
  CommandRegistryProvider,
  useRegisterCommands,
  useRegisteredCommands,
} from "./patterns/command-palette/registry";

export type {
  SplitPaneLabels,
  SplitPaneLimit,
  SplitPanePanelProps,
  SplitPaneProps,
} from "./patterns/split-pane/SplitPane";
export { defaultSplitPaneLabels, SplitPane, SplitPanePanel } from "./patterns/split-pane/SplitPane";

export type { ToolbarButtonProps, ToolbarLabels, ToolbarProps } from "./patterns/toolbar/Toolbar";
export { defaultToolbarLabels, Toolbar, ToolbarButton, ToolbarSeparator } from "./patterns/toolbar/Toolbar";
export type {
  CalendarLabels,
  CalendarProps,
  CalendarRangeProps,
  CalendarSingleProps,
  DateRange,
} from "./patterns/calendar/Calendar";
export { Calendar, defaultCalendarLabels } from "./patterns/calendar/Calendar";
export type { DateRangePickerLabels, DateRangePickerProps } from "./patterns/date-range-picker/DateRangePicker";
export { DateRangePicker, defaultDateRangePickerLabels } from "./patterns/date-range-picker/DateRangePicker";

export type { NumberInputLabels, NumberInputProps } from "./patterns/number-input/NumberInput";
export { defaultNumberInputLabels, NumberInput } from "./patterns/number-input/NumberInput";
export type { FormatNumberOptions } from "./lib/numberField";
export { formatLocaleNumber, parseLocaleNumber } from "./lib/numberField";

export type { InputGroupProps } from "./patterns/input-group/InputGroup";
export { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./patterns/input-group/InputGroup";

export type {
  SegmentedControlOption,
  SegmentedControlProps,
} from "./patterns/segmented-control/SegmentedControl";
export { SegmentedControl } from "./patterns/segmented-control/SegmentedControl";

export type { RadioListOption, RadioListProps } from "./patterns/radio-list/RadioList";
export { RadioList } from "./patterns/radio-list/RadioList";

export type { RangeSliderLabels, RangeSliderProps } from "./patterns/range-slider/RangeSlider";
export { defaultRangeSliderLabels, RangeSlider } from "./patterns/range-slider/RangeSlider";

export type { FileInputLabels, FileInputProps, FileRejection } from "./patterns/file-input/FileInput";
export { defaultFileInputLabels, FileInput, formatFileSize, matchesAccept } from "./patterns/file-input/FileInput";

// --- shared utility -----------------------------------------------------------
export { cn } from "./lib/utils";
export { useMediaQuery } from "./lib/useMediaQuery";
export type { ConfirmButtonPlacement } from "./lib/platform";
export { getConfirmButtonPlacement, isMacPlatform, isWindowsPlatform } from "./lib/platform";

export type { AnimatedBrandProps } from "./patterns/animated-brand/AnimatedBrand";
export { AnimatedBrand } from "./patterns/animated-brand/AnimatedBrand";
export type { BrandAnimation, BrandMode } from "./patterns/animated-brand/brandMotion";
export { BRAND_ANIMATIONS } from "./patterns/animated-brand/brandMotion";

// --- hooks --------------------------------------------------------------------
export type { Hotkey, UseHotkeysOptions } from "./hooks/useHotkeys";
export { formatHotkey, useHotkeys } from "./hooks/useHotkeys";
export type { UseClipboardOptions, UseClipboardResult } from "./hooks/useClipboard";
export { useClipboard } from "./hooks/useClipboard";
export { useOnlineStatus } from "./hooks/useOnlineStatus";
export { useStandaloneMode } from "./hooks/useStandaloneMode";
export type { ServiceWorkerUpdateStatus, UseServiceWorkerUpdateOptions, UseServiceWorkerUpdateResult } from "./hooks/useServiceWorkerUpdate";
export { useServiceWorkerUpdate } from "./hooks/useServiceWorkerUpdate";
export type { InstallOutcome, InstallPlatform, UseInstallPromptOptions, UseInstallPromptResult } from "./hooks/useInstallPrompt";
export { captureInstallPrompt, useInstallPrompt } from "./hooks/useInstallPrompt";
export type { AnnounceOptions, AnnouncePoliteness } from "./hooks/useAnnounce";
export { announce, Announcer, useAnnounce } from "./hooks/useAnnounce";
export { useMergedRefs } from "./hooks/useMergedRefs";
export { useKeyboardOffset } from "./hooks/useKeyboardOffset";
export { useVisualViewportHeight } from "./hooks/useVisualViewportHeight";
export type { UseFocusTrapOptions } from "./hooks/useFocusTrap";
export { useFocusTrap } from "./hooks/useFocusTrap";
export type { LongPressHandlers, UseLongPressOptions } from "./hooks/useLongPress";
export { useLongPress } from "./hooks/useLongPress";
export type { ScrollOverflow, UseScrollOverflowResult } from "./hooks/useScrollOverflow";
export { useScrollOverflow } from "./hooks/useScrollOverflow";
export type { UseFillBodyHeightOptions, UseFillBodyHeightResult } from "./hooks/useFillBodyHeight";
export { useFillBodyHeight } from "./hooks/useFillBodyHeight";
export type { SetLocalStorageState, UseLocalStorageStateOptions } from "./hooks/useLocalStorageState";
export { useLocalStorageState } from "./hooks/useLocalStorageState";

export type { ScoreBadgeProps, ScoreThreshold, RankBadgeProps } from "./patterns/score-badge/ScoreBadge";
export { ScoreBadge, RankBadge, defaultScoreThresholds, resolveScoreTone } from "./patterns/score-badge/ScoreBadge";
export type {
  FacetDateRangeConfig,
  FacetDefinition,
  FacetFilterLabels,
  FacetFilterProps,
  FacetFilterSkeletonProps,
  FacetFilterValue,
  FacetGroupProps,
  FacetOption,
  FacetRangeConfig,
} from "./patterns/facet-filter/FacetFilter";
export {
  FacetFilter,
  FacetFilterSkeleton,
  FacetGroup,
  countActiveFacets,
  defaultFacetFilterLabels,
  formatFacetRange,
  parseFacetRange,
} from "./patterns/facet-filter/FacetFilter";
export type { ActiveFacetsLabels, ActiveFacetsProps } from "./patterns/facet-filter/ActiveFacets";
export { ActiveFacets, defaultActiveFacetsLabels } from "./patterns/facet-filter/ActiveFacets";
export type {
  FilterSheetLabels,
  FilterSheetProps,
  FilterSheetTriggerProps,
} from "./patterns/filter-sheet/FilterSheet";
export { FilterSheet, FilterSheetTrigger, defaultFilterSheetLabels } from "./patterns/filter-sheet/FilterSheet";
export type { ResultCardProps, ResultListProps, ThumbnailProps } from "./patterns/result-card/ResultCard";
export { ResultCard, ResultList, Thumbnail } from "./patterns/result-card/ResultCard";

export { TreeSelect } from "./patterns/tree-select/TreeSelect";
export type { TreeSelectNode, TreeSelectProps } from "./patterns/tree-select/TreeSelect";
export type {
  TreeViewLabels,
  TreeViewNode,
  TreeViewNodeState,
  TreeViewProps,
} from "./patterns/tree-view/TreeView";
export { TreeView, defaultTreeViewLabels } from "./patterns/tree-view/TreeView";
export type {
  BottomNavigationActionProps,
  BottomNavigationItem,
  BottomNavigationLabels,
  BottomNavigationLinkRenderProps,
  BottomNavigationProps,
} from "./patterns/bottom-navigation/BottomNavigation";
export {
  BottomNavigation,
  BottomNavigationAction,
  defaultBottomNavigationLabels,
} from "./patterns/bottom-navigation/BottomNavigation";
export type {
  AttachmentItem,
  AttachmentListLabels,
  AttachmentListProps,
} from "./patterns/attachment-list/AttachmentList";
export {
  AttachmentList,
  defaultAttachmentListLabels,
} from "./patterns/attachment-list/AttachmentList";
export type { QuotedTextLabels, QuotedTextProps } from "./patterns/quoted-text/QuotedText";
export { defaultQuotedTextLabels, QuotedText } from "./patterns/quoted-text/QuotedText";
export type {
  MailDirection,
  MailMessageLabels,
  MailMessageProps,
  MailMessageStatus,
  MailRecipients,
  MailSender,
} from "./patterns/mail-message/MailMessage";
export { defaultMailMessageLabels, MailMessage } from "./patterns/mail-message/MailMessage";
export type { MailEventProps, MailEventTone } from "./patterns/mail-event/MailEvent";
export { MailEvent } from "./patterns/mail-event/MailEvent";

// Mail
export type {
  EmailAddressInputLabels,
  EmailAddressInputProps,
  EmailSuggestion,
} from "./patterns/email-address-input/EmailAddressInput";
export {
  EmailAddressInput,
  defaultEmailAddressInputLabels,
  isValidEmail,
  parseEmailAddresses,
} from "./patterns/email-address-input/EmailAddressInput";
export type { SplitButtonItem, SplitButtonProps } from "./patterns/split-button/SplitButton";
export { SplitButton } from "./patterns/split-button/SplitButton";
export type { DropdownButtonItem, DropdownButtonProps } from "./patterns/dropdown-button/DropdownButton";
export { DropdownButton } from "./patterns/dropdown-button/DropdownButton";
export type {
  ConversationListProps,
  ConversationPerson,
  ConversationRowLabels,
  ConversationRowProps,
  ConversationStatus,
} from "./patterns/conversation-row/ConversationRow";
export { ConversationList, ConversationRow, defaultConversationRowLabels } from "./patterns/conversation-row/ConversationRow";

// Voice Kit (WebRTC -> WebSocket -> Batch dictation, drawer, trigger row, mic button)
export type { AudioLevelStore } from "./patterns/voice/audioLevelStore";
export { createAudioLevelStore } from "./patterns/voice/audioLevelStore";
export type {
  TranscriptionDelay,
  VoiceConfig,
  VoiceEndpoints,
  VoiceTransport,
} from "./patterns/voice/voiceConfig";
export {
  describeMicError,
  getVoiceConfig,
  resetVoiceConfigCache,
  voiceModelLabel,
} from "./patterns/voice/voiceConfig";
export type { UseVoiceInputOptions, UseVoiceInputResult } from "./patterns/voice/useVoiceInput";
export { useVoiceInput } from "./patterns/voice/useVoiceInput";
export { useVoiceDelayPref } from "./patterns/voice/useVoiceDelayPref";
export type {
  VoiceBarVisualizerProps,
  VoiceDrawerLabels,
  VoiceDrawerOption,
  VoiceDrawerProps,
} from "./patterns/voice/VoiceDrawer";
export {
  defaultVoiceDrawerLabels,
  VoiceBarVisualizer,
  VoiceDrawer,
  voiceDrawerLabelsFor,
} from "./patterns/voice/VoiceDrawer";
export type { VoiceTriggerRowLabels, VoiceTriggerRowProps } from "./patterns/voice/VoiceTriggerRow";
export {
  defaultVoiceTriggerRowLabels,
  VoiceTriggerRow,
  voiceTriggerRowLabelsFor,
} from "./patterns/voice/VoiceTriggerRow";
export type { VoiceMicButtonLabels, VoiceMicButtonProps } from "./patterns/voice/VoiceMicButton";
export {
  defaultVoiceMicButtonLabels,
  VoiceMicButton,
  voiceMicButtonLabelsFor,
} from "./patterns/voice/VoiceMicButton";
