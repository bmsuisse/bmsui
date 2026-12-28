import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  type CSSProperties,
  type ReactElement,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { getI18n, type IntegratedI18n, useIntegratedI18n } from "../../i18n/locale";
import { cn } from "../../lib/utils";
import type { AudioLevelStore } from "./audioLevelStore";

const BAR_SLOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export interface VoiceBarVisualizerProps {
  levelStore: AudioLevelStore;
  /** Freezes bar motion at resting baseline (e.g. while connecting or reconnecting). */
  muted?: boolean;
  /** Drives the `requestAnimationFrame` animation loop when `true`. */
  active?: boolean;
  className?: string;
}

/**
 * 12-bar live microphone level meter subscribing directly to an `AudioLevelStore` outside React
 * state so ~60 RMS updates/s animate smoothly without re-rendering parent forms. Respects
 * `prefers-reduced-motion: reduce` by updating static levels without continuous wave animation.
 */
export function VoiceBarVisualizer({
  levelStore,
  muted = false,
  active = true,
  className,
}: VoiceBarVisualizerProps): ReactElement {
  const rafRef = useRef<number>(0);
  const levelRef = useRef(muted ? 0 : levelStore.get());
  const mutedRef = useRef(muted);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);
  const jitterRef = useRef<number[]>(BAR_SLOTS.map(() => Math.random()));
  const smoothRef = useRef(0);

  const applyStaticLevel = (lvl: number) => {
    const scale = String(Math.min(1, Math.max(0.08, 0.08 + 0.72 * lvl)));
    const opacity = String(Math.min(1, Math.max(0.55, 0.65 + 0.35 * lvl)));
    for (const el of barsRef.current) {
      if (!el) continue;
      el.style.transform = `scaleY(${scale})`;
      el.style.opacity = opacity;
    }
  };

  useEffect(() => {
    mutedRef.current = muted;
    levelRef.current = muted ? 0 : levelStore.get();
  }, [levelStore, muted]);

  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    return levelStore.subscribe((value) => {
      const next = mutedRef.current ? 0 : value;
      levelRef.current = next;
      if (reduceMotion) applyStaticLevel(next);
    });
  }, [levelStore]);

  useEffect(() => {
    if (!active) return;
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    if (reduceMotion) {
      applyStaticLevel(levelRef.current);
      return;
    }
    const animate = () => {
      const target = levelRef.current;
      smoothRef.current += (target - smoothRef.current) * (target > smoothRef.current ? 0.18 : 0.07);
      const now = performance.now() / 1000;

      barsRef.current.forEach((el, i) => {
        if (!el) return;
        const jitter = jitterRef.current[i] ?? 0;
        const wave = 0.5 + 0.5 * Math.sin(now * 3.2 + jitter * Math.PI * 2);
        const scale = Math.min(1, Math.max(0.08, (8 + (wave * 72 + 20) * smoothRef.current) / 100));
        el.style.transform = `scaleY(${scale})`;
        const opacity = 0.65 + 0.35 * wave * smoothRef.current;
        el.style.opacity = String(Math.min(1, Math.max(0.55, opacity)));
      });

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active]);

  return (
    <div className={cn("flex h-14 items-center justify-center gap-1 px-1", className)}>
      {BAR_SLOTS.map((slot) => (
        <div
          key={`bar-${slot}`}
          ref={(el) => {
            barsRef.current[slot] = el;
          }}
          className="bg-destructive h-full max-w-[14px] flex-1 origin-center rounded-[3px] forced-colors:bg-[Highlight]"
          style={{ transform: "scaleY(0.2)", opacity: 0.65 }}
        />
      ))}
    </div>
  );
}

function ElapsedTimer({
  open,
  active,
  className,
}: {
  open: boolean;
  active: boolean;
  className?: string;
}): ReactElement {
  const [seconds, setSeconds] = useState(0);
  const accumulatedRef = useRef<number>(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      accumulatedRef.current = 0;
      startRef.current = null;
      setSeconds(0);
      return;
    }
    if (!active) {
      if (startRef.current !== null) {
        accumulatedRef.current += Date.now() - startRef.current;
        startRef.current = null;
        setSeconds(Math.floor(accumulatedRef.current / 1000));
      }
      return;
    }
    startRef.current = Date.now();
    const id = setInterval(() => {
      if (startRef.current !== null) {
        const nextSeconds = Math.floor((accumulatedRef.current + (Date.now() - startRef.current)) / 1000);
        setSeconds((prev) => (prev === nextSeconds ? prev : nextSeconds));
      }
    }, 250);
    return () => {
      if (startRef.current !== null) {
        accumulatedRef.current += Date.now() - startRef.current;
        startRef.current = null;
      }
      clearInterval(id);
    };
  }, [open, active]);

  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return <span className={className}>{text}</span>;
}

export interface VoiceDrawerOption {
  code: string;
  label: string;
}

const DEFAULT_LANGS: VoiceDrawerOption[] = [
  { code: "de", label: "DE" },
  { code: "fr", label: "FR" },
  { code: "it", label: "IT" },
  { code: "en", label: "EN" },
];

export interface VoiceDrawerLabels {
  connecting: string;
  listening: string;
  transcribing: string;
  reconnecting: string;
  placeholder: string;
  stopAria: string;
  cancel: string;
  done: string;
  delayTooltip: string;
  /** Template receiving `{label}` when `contextLabel` is set. */
  actionLabel: string;
}

export const voiceDrawerLabelsFor = ({ t }: IntegratedI18n): VoiceDrawerLabels => ({
  connecting: t("voice.connecting"),
  listening: t("voice.listening"),
  transcribing: t("voice.transcribing"),
  reconnecting: t("voice.reconnecting"),
  placeholder: t("voice.placeholder"),
  stopAria: t("voice.stopAria"),
  cancel: t("voice.cancel"),
  done: t("voice.done"),
  delayTooltip: t("voice.delayTooltip"),
  actionLabel: t("voice.actionLabel"),
});

export const defaultVoiceDrawerLabels: VoiceDrawerLabels = /* @__PURE__ */ voiceDrawerLabelsFor(
  /* @__PURE__ */ getI18n("en", false),
);

function localizedDelayOptions({ t }: IntegratedI18n): VoiceDrawerOption[] {
  return [
    { code: "minimal", label: t("voice.delay.minimal") },
    { code: "low", label: t("voice.delay.low") },
    { code: "medium", label: t("voice.delay.medium") },
    { code: "high", label: t("voice.delay.high") },
    { code: "xhigh", label: t("voice.delay.xhigh") },
  ];
}

function OptionTabs({
  options,
  value,
  onChange,
  title,
  mobile,
}: {
  options: VoiceDrawerOption[];
  value?: string;
  onChange?: (v: string) => void;
  title?: string;
  mobile?: boolean;
}) {
  if (!onChange || options.length === 0) return null;
  return (
    <div className={cn("mb-3.5 flex justify-center", mobile ? "gap-1" : "gap-0.5")}>
      {options.map((o) => {
        const active = value === o.code;
        return (
          <button
            key={o.code}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.code)}
            title={title}
            className={cn(
              "cursor-pointer border font-sans tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mobile ? "min-h-10 min-w-12 rounded-[10px] px-3.5 text-sm" : "rounded-[6px] px-2.5 py-[3px] text-[11px]",
              active
                ? "border-foreground/15 bg-background font-bold text-foreground shadow-xs dark:border-border dark:bg-muted forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:font-semibold"
                : "border-transparent bg-transparent font-medium text-muted-foreground hover:text-foreground",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function ContextChip({
  label,
  template,
  mobile,
}: {
  label?: string;
  template: string;
  mobile?: boolean;
}) {
  if (!label) return null;
  return (
    <div
      className={cn(
        "bg-muted text-muted-foreground mb-4 rounded-[20px] font-medium tracking-[0.01em]",
        mobile ? "px-3.5 py-[7px] text-sm" : "px-3 py-[5px] text-xs",
      )}
    >
      {template.replace("{label}", label)}
    </div>
  );
}

function MicStopButton({
  testId,
  onStop,
  ariaLabel,
}: {
  testId: string;
  onStop: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onStop}
      aria-label={ariaLabel}
      className="bg-destructive mb-3 grid h-[68px] w-[68px] cursor-pointer place-items-center rounded-full border-0 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95 motion-reduce:transition-none forced-colors:border-2 forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:text-[ButtonText]"
      style={{
        boxShadow: "0 6px 20px color-mix(in oklch, var(--destructive) 35%, transparent)",
      }}
    >
      <svg
        viewBox="0 0 24 24"
        fill="white"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-7 w-7 forced-colors:fill-[ButtonText] forced-colors:stroke-[ButtonText]"
      >
        <path
          d="M12 1a4 4 0 0 1 4 4v7a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4z"
          className="forced-colors:fill-[ButtonText]"
        />
        <path
          d="M19 10v2a7 7 0 0 1-14 0v-2"
          stroke="white"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
          className="forced-colors:stroke-[ButtonText]"
        />
        <line x1="12" y1="19" x2="12" y2="23" stroke="white" strokeWidth="2" strokeLinecap="round" className="forced-colors:stroke-[ButtonText]" />
        <line x1="8" y1="23" x2="16" y2="23" stroke="white" strokeWidth="2" strokeLinecap="round" className="forced-colors:stroke-[ButtonText]" />
      </svg>
    </button>
  );
}

function StatusLabel({
  connecting,
  transcribing,
  reconnecting,
  labels,
  mobile,
}: {
  connecting?: boolean;
  transcribing?: boolean;
  reconnecting?: boolean;
  labels: VoiceDrawerLabels;
  mobile?: boolean;
}) {
  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "text-foreground font-semibold tracking-[0.02em]",
        mobile ? "text-[17px]" : "text-sm",
      )}
    >
      {connecting
        ? labels.connecting
        : transcribing
          ? labels.transcribing
          : reconnecting
            ? labels.reconnecting
            : labels.listening}
    </span>
  );
}

function ModelLabel({ model, mobile }: { model?: string; mobile?: boolean }) {
  if (!model) return null;
  return (
    <span
      className={cn(
        "text-muted-foreground mb-3.5 tracking-[0.02em] opacity-55",
        mobile ? "text-sm" : "text-[9.5px]",
      )}
    >
      {model}
    </span>
  );
}

function TranscriptBox({
  boxRef,
  displayText,
  placeholder,
  className,
  style,
}: {
  boxRef: RefObject<HTMLDivElement | null>;
  displayText: string | null;
  placeholder: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      ref={boxRef}
      className={cn(
        "bg-foreground/[0.04] border-foreground/10 overflow-y-auto rounded-xl border leading-relaxed",
        displayText ? "text-foreground" : "text-muted-foreground",
        className,
      )}
      style={style}
    >
      {displayText ?? placeholder}
    </div>
  );
}

function ActionRow({
  mobile,
  onDiscard,
  onStop,
  cancelLabel,
  doneLabel,
}: {
  mobile?: boolean;
  onDiscard?: () => void;
  onStop: () => void;
  cancelLabel: string;
  doneLabel: string;
}) {
  return (
    <div
      className="flex items-center justify-between"
      style={{ width: mobile ? "calc(100% - 48px)" : "100%" }}
    >
      {onDiscard ? (
        <button
          type="button"
          data-testid={mobile ? "voice-drawer-cancel-mobile" : undefined}
          onClick={onDiscard}
          className={cn(
            "text-muted-foreground cursor-pointer border-0 bg-transparent font-sans font-medium",
            mobile ? "py-3 text-base" : "text-sm",
          )}
        >
          {cancelLabel}
        </button>
      ) : (
        <span aria-hidden="true" />
      )}

      <button
        type="button"
        onClick={onStop}
        className={cn(
          "bg-primary text-primary-foreground inline-flex cursor-pointer items-center gap-2 border-0 font-sans font-semibold forced-colors:border forced-colors:border-[ButtonText]",
          mobile ? "h-12 rounded-3xl px-6 text-base" : "h-10 rounded-[20px] px-5 text-sm",
        )}
      >
        <span className="bg-primary-foreground block h-2.5 w-2.5 shrink-0 rounded-[3px] forced-colors:border forced-colors:border-[ButtonText] forced-colors:bg-[ButtonText]" />
        {doneLabel}
      </button>
    </div>
  );
}

export interface VoiceDrawerProps {
  open: boolean;
  audioLevelStore: AudioLevelStore;
  transcribing?: boolean;
  connecting?: boolean;
  reconnecting?: boolean;
  transcript?: string;
  partial?: string;
  onStop: () => void;
  /** When provided, renders the Cancel button that discards the active session instead of Done. */
  onDiscard?: () => void;
  contextLabel?: string;
  lang?: string;
  /** Called when a language pill is clicked; applies on reconnect or next recording session. */
  onLangChange?: (lang: string) => void;
  languages?: VoiceDrawerOption[];
  delay?: string;
  /** Called when a delay pill is clicked; applies on reconnect or next recording session. */
  onDelayChange?: (delay: string) => void;
  delays?: VoiceDrawerOption[];
  showDelaySelector?: boolean;
  model?: string;
  labels?: Partial<VoiceDrawerLabels>;
  locale?: string;
}

/**
 * Responsive voice dictation dock: bottom sheet on mobile viewports, floating centered dock
 * from `sm:` upward. Built with Base UI `DialogPrimitive` so incidental dismiss (Escape /
 * backdrop) calls `onStop` (delivering accumulated text) and only Cancel invokes `onDiscard`.
 * Carries `data-slot="voice-drawer-surface"` for full `@bmsuisse/ui/liquid-glass.css` support.
 */
export function VoiceDrawer({
  open,
  audioLevelStore,
  transcribing,
  connecting,
  reconnecting,
  transcript,
  partial,
  onStop,
  onDiscard,
  contextLabel,
  lang,
  onLangChange,
  languages = DEFAULT_LANGS,
  delay,
  onDelayChange,
  delays: delaysProp,
  showDelaySelector,
  model,
  labels: labelOverrides,
  locale,
}: VoiceDrawerProps): ReactElement {
  const i18n = useIntegratedI18n(locale);
  const labels = useMemo<VoiceDrawerLabels>(() => {
    const base = voiceDrawerLabelsFor(i18n);
    if (!labelOverrides) return base;
    const merged = { ...base } as Record<string, string>;
    for (const [key, value] of Object.entries(labelOverrides)) {
      if (value !== undefined) merged[key] = value;
    }
    return merged as unknown as VoiceDrawerLabels;
  }, [i18n, labelOverrides]);

  const delayOptions = useMemo(
    () => delaysProp ?? localizedDelayOptions(i18n),
    [delaysProp, i18n],
  );

  const timerActive = open && !transcribing && !reconnecting && !connecting;
  const levelMuted = !!transcribing || !!reconnecting || !!connecting;
  const showDelayTabs = showDelaySelector ?? (Boolean(onDelayChange) && !model?.includes("· Batch"));
  const displayText = partial ? (transcript ? `${transcript} ${partial}` : partial) : transcript || null;

  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);
  const desktopTranscriptBoxRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (transcriptBoxRef.current) transcriptBoxRef.current.scrollTop = transcriptBoxRef.current.scrollHeight;
    if (desktopTranscriptBoxRef.current) {
      desktopTranscriptBoxRef.current.scrollTop = desktopTranscriptBoxRef.current.scrollHeight;
    }
  }, [displayText]);

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onStop();
      }}
    >
      <DialogPrimitive.Portal keepMounted>
        <DialogPrimitive.Backdrop
          forceRender
          data-testid="voice-drawer-overlay"
          className="fixed inset-0 z-[60] bg-black/30 backdrop-blur-[2px] transition-opacity duration-300 data-[ending-style]:pointer-events-none data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none"
          onClick={onStop}
        />

        <DialogPrimitive.Popup data-slot="voice-drawer-popup" className="contents">
          <DialogPrimitive.Title className="sr-only">
            {contextLabel || labels.listening}
          </DialogPrimitive.Title>

          {/* ── Mobile: bottom sheet ── */}
          <div
            data-slot="voice-drawer-surface"
            data-testid="voice-drawer-mobile"
            className="bg-background text-foreground border-border fixed right-[var(--sar,0px)] bottom-0 left-[var(--sal,0px)] flex flex-col items-center rounded-t-[24px] border-t pt-2.5 shadow-[0_-8px_32px_rgba(0,0,0,0.12)] transition-transform duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:hidden"
            style={{
              zIndex: 70,
              maxHeight: "calc(100dvh - 16px)",
              overflowY: "auto",
              transform: open ? "translateY(0)" : "translateY(110%)",
              paddingBottom: "max(24px, env(safe-area-inset-bottom))",
            }}
          >
            <div className="bg-foreground/20 dark:bg-foreground/25 mt-1 mb-4 h-1 w-9 rounded-full forced-colors:bg-[ButtonText]" />

            <ContextChip label={contextLabel} template={labels.actionLabel} mobile />

            <MicStopButton
              testId="voice-drawer-stop-mobile"
              onStop={onStop}
              ariaLabel={labels.stopAria}
            />

            <StatusLabel
              connecting={connecting}
              transcribing={transcribing}
              reconnecting={reconnecting}
              labels={labels}
              mobile
            />

            <div className={cn("mt-1", model ? "mb-0.5" : "mb-4")}>
              <ElapsedTimer
                open={open}
                active={timerActive}
                className="text-muted-foreground font-mono text-sm tracking-[0.02em]"
              />
            </div>
            <ModelLabel model={model} mobile />

            <div className="mb-4" style={{ width: "calc(100% - 48px)" }}>
              <VoiceBarVisualizer levelStore={audioLevelStore} muted={levelMuted} active={open} />
            </div>

            <TranscriptBox
              boxRef={transcriptBoxRef}
              displayText={displayText}
              placeholder={labels.placeholder}
              className="mb-5 min-h-[52px] max-h-[120px] px-3.5 py-3 text-base"
              style={{ width: "calc(100% - 48px)" }}
            />

            <OptionTabs options={languages} value={lang} onChange={onLangChange} mobile />
            {showDelayTabs ? (
              <OptionTabs
                options={delayOptions}
                value={delay}
                onChange={onDelayChange}
                title={labels.delayTooltip}
                mobile
              />
            ) : null}

            <ActionRow
              mobile
              onDiscard={onDiscard}
              onStop={onStop}
              cancelLabel={labels.cancel}
              doneLabel={labels.done}
            />
          </div>

          {/* ── Desktop: centered floating dock ── */}
          <div
            data-slot="voice-drawer-surface"
            data-testid="voice-drawer-desktop"
            className="bg-background text-foreground border-border fixed hidden flex-col items-center rounded-[24px] border px-7 pt-6 pb-5 shadow-[0_16px_48px_rgba(0,0,0,0.14)] transition-[transform,opacity] duration-[360ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:flex"
            style={{
              zIndex: 70,
              left: "50%",
              bottom: 22,
              width: "min(680px, calc(100% - 48px))",
              maxHeight: "calc(100dvh - 32px)",
              overflowY: "auto",
              transform: open ? "translate(-50%, 0)" : "translate(-50%, calc(100% + 40px))",
              opacity: open ? 1 : 0,
              pointerEvents: open ? "auto" : "none",
            }}
          >
            <ContextChip label={contextLabel} template={labels.actionLabel} />

            <MicStopButton
              testId="voice-drawer-stop"
              onStop={onStop}
              ariaLabel={labels.stopAria}
            />

            <StatusLabel
              connecting={connecting}
              transcribing={transcribing}
              reconnecting={reconnecting}
              labels={labels}
            />
            <ElapsedTimer
              open={open}
              active={timerActive}
              className={cn(
                "text-muted-foreground mt-1 font-mono text-xs",
                model ? "mb-0.5" : "mb-4",
              )}
            />
            <ModelLabel model={model} />

            <div className="mb-4 w-full">
              <VoiceBarVisualizer levelStore={audioLevelStore} muted={levelMuted} active={open} />
            </div>

            <TranscriptBox
              boxRef={desktopTranscriptBoxRef}
              displayText={displayText}
              placeholder={labels.placeholder}
              className="mb-[18px] min-h-[44px] max-h-[80px] w-full px-3.5 py-2.5 text-[13.5px]"
            />

            <OptionTabs options={languages} value={lang} onChange={onLangChange} />
            {showDelayTabs ? (
              <OptionTabs
                options={delayOptions}
                value={delay}
                onChange={onDelayChange}
                title={labels.delayTooltip}
              />
            ) : null}

            <ActionRow
              onDiscard={onDiscard}
              onStop={onStop}
              cancelLabel={labels.cancel}
              doneLabel={labels.done}
            />
          </div>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
