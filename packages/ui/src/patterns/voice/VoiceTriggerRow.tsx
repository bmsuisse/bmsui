import { MicrophoneIcon } from "@heroicons/react/24/outline";
import { type ButtonHTMLAttributes, type HTMLAttributes, type ReactElement, useMemo } from "react";
import { getI18n, type IntegratedI18n, useIntegratedI18n } from "../../i18n/locale";
import { cn } from "../../lib/utils";
import { LoadingSpinner } from "../loading-spinner/LoadingSpinner";

export interface VoiceTriggerRowLabels {
  recording: string;
  transcribing: string;
  defaultHint: string;
  startAria: string;
}

export const voiceTriggerRowLabelsFor = ({ t }: IntegratedI18n): VoiceTriggerRowLabels => ({
  recording: t("voice.recording"),
  transcribing: t("voice.transcribing"),
  defaultHint: t("voice.defaultHint"),
  startAria: t("voice.startAria"),
});

export const defaultVoiceTriggerRowLabels: VoiceTriggerRowLabels = /* @__PURE__ */ voiceTriggerRowLabelsFor(
  /* @__PURE__ */ getI18n("en", false),
);

export interface VoiceTriggerRowProps extends HTMLAttributes<HTMLDivElement> {
  recording: boolean;
  transcribing: boolean;
  error?: string | null;
  onStart: () => void;
  /** Replaces `labels.defaultHint` when idle. */
  hint?: string;
  labels?: Partial<VoiceTriggerRowLabels>;
  locale?: string;
  /** Optional attributes passed through to the trigger `<button>` (e.g. `data-testid`). */
  buttonProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick" | "disabled" | "aria-label"> & {
    "data-testid"?: string;
  };
}

/**
 * Full-width mic trigger row for capture panels: displays the circular start button alongside
 * live recording/transcribing/error status or the idle dictation hint.
 */
export function VoiceTriggerRow({
  recording,
  transcribing,
  error,
  onStart,
  hint,
  labels: labelOverrides,
  locale,
  buttonProps,
  className,
  ...props
}: VoiceTriggerRowProps): ReactElement {
  const i18n = useIntegratedI18n(locale);
  const labels = useMemo<VoiceTriggerRowLabels>(() => {
    const base = voiceTriggerRowLabelsFor(i18n);
    if (!labelOverrides) return base;
    const merged = { ...base } as Record<string, string>;
    for (const [key, value] of Object.entries(labelOverrides)) {
      if (value !== undefined) merged[key] = value;
    }
    return merged as unknown as VoiceTriggerRowLabels;
  }, [i18n, labelOverrides]);

  const statusText = error ? (
    <span className="text-destructive dark:text-red-300">{error}</span>
  ) : recording ? (
    <span className="text-primary font-medium">{labels.recording}</span>
  ) : transcribing ? (
    <span className="text-muted-foreground">{labels.transcribing}</span>
  ) : (
    <span className="text-muted-foreground">{hint ?? labels.defaultHint}</span>
  );

  const { className: btnClassName, ...restBtnProps } = buttonProps ?? {};

  return (
    <div
      data-slot="voice-trigger-row"
      className={cn("bg-muted/20 flex items-center gap-4 px-4 py-3", className)}
      {...props}
    >
      <button
        type="button"
        onClick={onStart}
        disabled={transcribing}
        aria-label={recording ? labels.recording : labels.startAria}
        aria-pressed={recording}
        className={cn(
          "bg-primary text-primary-foreground focus-visible:ring-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-md transition-[border-color,background-color,box-shadow,color] focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none",
          recording
            ? "ring-primary/40 scale-110 animate-pulse ring-4 motion-reduce:scale-100 motion-reduce:animate-none"
            : "hover:scale-105 hover:shadow-lg motion-reduce:hover:scale-100",
          transcribing && "cursor-not-allowed opacity-70",
          btnClassName,
        )}
        {...restBtnProps}
      >
        {transcribing ? (
          <LoadingSpinner size="sm" className="text-primary-foreground" />
        ) : (
          <MicrophoneIcon className="h-5 w-5 max-md:h-6 max-md:w-6" aria-hidden="true" />
        )}
      </button>
      <p className="min-w-0 [overflow-wrap:anywhere] text-xs leading-relaxed max-md:text-sm">{statusText}</p>
    </div>
  );
}
