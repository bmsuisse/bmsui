import { ExclamationTriangleIcon, MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import type { ComponentType, InputHTMLAttributes, ReactElement, ReactNode, Ref } from "react";
import { type ErrorInput, toErrorInfo } from "../../lib/errorState";
import { cn } from "../../lib/utils";
import { InlineError } from "../error-state/ErrorState";
import { LoadingSpinner } from "../loading-spinner/LoadingSpinner";

export interface SearchPanelMode {
  key: string;
  label: string;
  icon?: ComponentType<{ className?: string }>;
}

export interface SearchPanelProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "size"> {
  value: string;
  onChange: (value: string) => void;
  /** Swaps the leading search icon for a spinner while a search request is in flight. */
  loading?: boolean;
  /** @deprecated Use `loading`. */
  isLoading?: boolean;
  /** A failed search request. Shows an `InlineError` row below the input. */
  error?: ErrorInput;
  /** Shows a Retry action in the error row. */
  onRetry?: () => void;
  /** Extra content after the input, e.g. a mic button. */
  trailingSlot?: ReactNode;
  /** Keyboard-shortcut hint rendered after `trailingSlot`, e.g. `"⌘K"`. Omit to hide it. */
  shortcutHint?: string;
  /** Mode-switcher pills rendered below the input row (e.g. "Search" / "Ask AI"). Omit to hide the row entirely. */
  modes?: SearchPanelMode[];
  activeMode?: string;
  onModeChange?: (key: string) => void;
  /** Squares the panel's bottom corners so a results dropdown anchored directly below it reads as one continuous surface. */
  expanded?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/**
 * Bordered search card: an input row (leading icon/spinner, input, optional
 * trailing slot and keyboard-shortcut hint) plus an optional row of
 * mode-switcher pills below it. Headless on results — the caller renders
 * whatever dropdown or inline results belong under it.
 */
export function SearchPanel({
  value,
  onChange,
  loading,
  isLoading,
  error,
  onRetry,
  trailingSlot,
  shortcutHint,
  modes,
  activeMode,
  onModeChange,
  expanded = false,
  inputRef,
  className,
  ...props
}: SearchPanelProps): ReactElement {
  const busy = loading ?? isLoading;
  const hasError = toErrorInfo(error) !== undefined;
  return (
    <div
      data-slot="search-panel"
      className={cn(
        "flex flex-col border border-border bg-background shadow-sm",
        expanded ? "rounded-t-2xl border-b-transparent" : "rounded-2xl",
        className,
      )}
    >
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
        {busy ? (
          <LoadingSpinner size="sm" />
        ) : hasError ? (
          <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
        ) : (
          <MagnifyingGlassIcon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 truncate bg-transparent text-[15px] text-foreground outline-none placeholder:truncate placeholder:text-muted-foreground"
          {...props}
        />
        {trailingSlot && (
          <div className="flex shrink-0 items-center gap-1 [&_button]:inline-flex [&_button]:min-h-7 [&_button]:min-w-7 [&_button]:items-center [&_button]:justify-center [&_button]:rounded-md">
            {trailingSlot}
          </div>
        )}
        {shortcutHint && (
          <kbd
            aria-hidden="true"
            className="hidden shrink-0 items-center rounded-[min(4px,var(--radius,0.625rem))] border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground select-none sm:inline-flex"
          >
            {shortcutHint}
          </kbd>
        )}
      </div>

      {hasError && (
        <div className="px-4 pb-3">
          <InlineError error={error} onRetry={onRetry} />
        </div>
      )}

      {modes && modes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 pb-3 sm:px-4">
          {modes.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => onModeChange?.(key)}
              className={cn(
                "flex items-center gap-1.5 rounded-[var(--radius-pill,9999px)] px-3 py-1.5 text-[13px] font-medium transition-colors",
                activeMode === key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
