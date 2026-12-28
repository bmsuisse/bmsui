import { MicrophoneIcon } from "@heroicons/react/24/outline";
import {
  type ReactElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { getI18n, type IntegratedI18n, useIntegratedI18n } from "../../i18n/locale";
import { cn } from "../../lib/utils";
import { LoadingSpinner } from "../loading-spinner/LoadingSpinner";
import { useVoiceDelayPref } from "./useVoiceDelayPref";
import { useVoiceInput } from "./useVoiceInput";
import type { TranscriptionDelay, VoiceEndpoints } from "./voiceConfig";
import {
  VoiceDrawer,
  type VoiceDrawerLabels,
  type VoiceDrawerOption,
  type VoiceDrawerProps,
} from "./VoiceDrawer";

export interface VoiceMicButtonLabels {
  startAria: string;
  stopAria: string;
  drawer?: Partial<VoiceDrawerLabels>;
}

export const voiceMicButtonLabelsFor = ({ t }: IntegratedI18n): VoiceMicButtonLabels => ({
  startAria: t("voice.startAria"),
  stopAria: t("voice.stopAria"),
});

export const defaultVoiceMicButtonLabels: VoiceMicButtonLabels = /* @__PURE__ */ voiceMicButtonLabelsFor(
  /* @__PURE__ */ getI18n("en", false),
);

function MicErrorAlert({ error, anchorEl }: { error: string; anchorEl: HTMLButtonElement | null }) {
  const [pos, setPos] = useState<{ top: number; left: number; placeBelow: boolean } | null>(null);
  useLayoutEffect(() => {
    if (!anchorEl || typeof window === "undefined") {
      setPos(null);
      return;
    }
    let rafId = 0;
    const update = () => {
      const r = anchorEl.getBoundingClientRect();
      const w = 240;
      const left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + r.width / 2 - w / 2));
      const placeBelow = r.top < 72;
      const top = placeBelow
        ? Math.min(window.innerHeight - 12, r.bottom + 6)
        : Math.max(12, r.top - 6);
      setPos((prev) =>
        prev && prev.top === top && prev.left === left && prev.placeBelow === placeBelow
          ? prev
          : { top, left, placeBelow },
      );
    };
    const schedule = () => {
      if (rafId) return;
      if (typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          update();
        });
      } else {
        update();
      }
    };
    update();
    window.addEventListener("resize", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    return () => {
      if (rafId && typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafId);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [anchorEl]);
  if (!pos || typeof document === "undefined") return null;
  return createPortal(
    <div
      role="alert"
      style={{
        top: pos.top,
        left: pos.left,
        transform: pos.placeBelow ? "translateY(0)" : "translateY(-100%)",
      }}
      className="fixed z-[80] w-60 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[10.5px] text-red-700 shadow-md max-md:text-sm dark:border-red-800/40 dark:bg-red-900/20 dark:text-red-300"
    >
      {error}
    </div>,
    document.body,
  );
}

export interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  /** Called on Cancel with all segments recorded during the session for rollback. */
  onDiscard?: (segments: string[]) => void;
  onStart?: () => void;
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  /** Initial BCP-47 / short language code; persisted across sessions via `langStorageKey`. */
  language?: string;
  disableAutoStop?: boolean;
  /** Suppress the floating `VoiceDrawer` overlay when driving an external panel. */
  hideDrawer?: boolean;
  autoStart?: boolean;
  contextLabel?: string;
  endpoints?: VoiceEndpoints;
  langStorageKey?: string;
  delayStorageKey?: string;
  defaultDelay?: TranscriptionDelay;
  labels?: Partial<VoiceMicButtonLabels>;
  locale?: string;
  drawerProps?: Partial<VoiceDrawerProps>;
}

/**
 * Drop-in microphone trigger that orchestrates `useVoiceInput`, `VoiceDrawer`, persisted
 * language/delay preferences, Done-to-Cancel segment rollback, and a viewport-clamped error
 * popover portal.
 */
export function VoiceMicButton({
  onTranscript,
  onDiscard,
  onStart: onStartProp,
  size = "md",
  className,
  disabled,
  language,
  disableAutoStop,
  hideDrawer,
  autoStart,
  contextLabel,
  endpoints,
  langStorageKey = "bms.voice.lang",
  delayStorageKey = "bms.voice.delay",
  defaultDelay = "high",
  labels: labelOverrides,
  locale,
  drawerProps,
}: VoiceMicButtonProps): ReactElement {
  const i18n = useIntegratedI18n(locale);
  const labels = useMemo<VoiceMicButtonLabels>(() => {
    const base = voiceMicButtonLabelsFor(i18n);
    if (!labelOverrides) return base;
    return {
      startAria: labelOverrides.startAria ?? base.startAria,
      stopAria: labelOverrides.stopAria ?? base.stopAria,
      drawer: labelOverrides.drawer,
    };
  }, [i18n, labelOverrides]);

  const [accumulated, setAccumulated] = useState("");
  const [livePartial, setLivePartial] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sessionSegmentsRef = useRef<string[]>([]);
  const sessionGenRef = useRef(0);
  const hasBeenActiveRef = useRef(false);
  const onDiscardRef = useRef(onDiscard);
  onDiscardRef.current = onDiscard;

  const [activeLang, setActiveLang] = useState(() => {
    try {
      return language ?? localStorage.getItem(langStorageKey) ?? "de";
    } catch {
      return language ?? "de";
    }
  });
  const [storedDelay, setStoredDelay] = useVoiceDelayPref(delayStorageKey, defaultDelay);

  const handleTranscript = useCallback(
    (text: string) => {
      sessionSegmentsRef.current.push(text);
      setAccumulated((prev) => (prev ? `${prev} ${text}` : text));
      setLivePartial("");
      onTranscript(text);
    },
    [onTranscript],
  );

  const handlePartial = useCallback((text: string) => setLivePartial(text), []);

  const {
    starting,
    recording,
    finalizing,
    transcribing,
    reconnecting,
    audioLevelStore,
    error,
    modelLabel,
    transport,
    allowedDelays,
    serverDefaultDelay,
    start,
    stop,
    discard,
  } = useVoiceInput({
    onTranscript: handleTranscript,
    onPartial: handlePartial,
    language: activeLang,
    delay: storedDelay,
    disableAutoStop,
    endpoints,
    locale,
  });

  const effectiveDelay =
    allowedDelays && !allowedDelays.includes(storedDelay)
      ? (serverDefaultDelay ?? allowedDelays[0] ?? storedDelay)
      : storedDelay;

  const delayOptions = useMemo<VoiceDrawerOption[] | undefined>(() => {
    const custom = drawerProps?.delays;
    if (custom) {
      return allowedDelays ? custom.filter((opt) => allowedDelays.includes(opt.code as TranscriptionDelay)) : custom;
    }
    if (!allowedDelays) return undefined;
    return allowedDelays.map((code) => ({
      code,
      label: i18n.t(`voice.delay.${code}`),
    }));
  }, [drawerProps?.delays, allowedDelays, i18n]);

  useEffect(() => {
    if (recording || transcribing || finalizing || reconnecting) {
      hasBeenActiveRef.current = true;
    } else if (
      hasBeenActiveRef.current &&
      !starting &&
      !recording &&
      !transcribing &&
      !finalizing &&
      !reconnecting
    ) {
      hasBeenActiveRef.current = false;
      setIsOpen(false);
    }
  }, [starting, recording, transcribing, finalizing, reconnecting]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount-only autoStart
  useEffect(() => {
    if (autoStart && !disabled) {
      sessionGenRef.current += 1;
      hasBeenActiveRef.current = false;
      sessionSegmentsRef.current = [];
      setIsOpen(true);
      void start();
    }
  }, []);

  // Stop active capture safely if caller transitions `disabled` to true mid-session.
  useEffect(() => {
    if (disabled && (starting || recording || reconnecting)) {
      setIsOpen(false);
      void stop();
    }
  }, [disabled, starting, recording, reconnecting, stop]);

  const handleStart = useCallback(async () => {
    if (disabled) return;
    if (recording) {
      setIsOpen(false);
      const gen = sessionGenRef.current;
      await stop();
      if (sessionGenRef.current === gen) sessionSegmentsRef.current = [];
      return;
    }
    if (!starting && !reconnecting) {
      sessionGenRef.current += 1;
      hasBeenActiveRef.current = false;
      sessionSegmentsRef.current = [];
      setAccumulated("");
      setLivePartial("");
      onStartProp?.();
      setIsOpen(true);
    }
    await start();
  }, [disabled, start, stop, onStartProp, recording, starting, reconnecting]);

  useEffect(() => {
    if (error && !starting && !recording && !transcribing && !finalizing) setIsOpen(false);
  }, [error, starting, recording, transcribing, finalizing]);

  const handleStop = useCallback(() => {
    setIsOpen(false);
    const gen = sessionGenRef.current;
    void stop().finally(() => {
      if (sessionGenRef.current === gen) sessionSegmentsRef.current = [];
    });
  }, [stop]);

  const handleDiscard = useCallback(() => {
    setIsOpen(false);
    sessionGenRef.current += 1;
    const cancelled = [...sessionSegmentsRef.current];
    sessionSegmentsRef.current = [];
    discard();
    setAccumulated("");
    setLivePartial("");
    onDiscardRef.current?.(cancelled);
  }, [discard]);

  const dim =
    size === "sm"
      ? "h-6 w-6"
      : size === "lg"
        ? "h-12 w-12 rounded-full shadow-lg"
        : "h-[30px] w-[30px]";
  const icon =
    size === "sm"
      ? "h-3.5 w-3.5 max-md:h-5 max-md:w-5"
      : size === "lg"
        ? "h-5 w-5 max-md:h-6 max-md:w-6"
        : "h-4 w-4 max-md:h-6 max-md:w-6";

  return (
    <>
      <div className="relative inline-flex flex-col items-center">
        <button
          ref={btnRef}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleStart}
          disabled={disabled || transcribing || finalizing}
          aria-label={recording ? labels.stopAria : labels.startAria}
          aria-pressed={recording}
          title={error ?? (recording ? labels.stopAria : labels.startAria)}
          className={cn(
            "focus-visible:ring-primary inline-flex shrink-0 items-center justify-center transition-colors focus-visible:ring-2 focus-visible:outline-none motion-reduce:transition-none",
            size === "lg" ? "" : "rounded-lg",
            dim,
            error
              ? "text-red-500 hover:bg-red-50"
              : recording || transcribing
                ? size === "lg"
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-primary/10 text-primary animate-pulse motion-reduce:animate-none"
                : size === "lg"
                  ? "bg-primary/10 text-primary hover:bg-primary/20"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
            (disabled || transcribing || finalizing) && "cursor-not-allowed opacity-50",
            className,
          )}
        >
          {transcribing ? (
            <LoadingSpinner size="sm" />
          ) : (
            <MicrophoneIcon className={icon} aria-hidden="true" />
          )}
        </button>
        {error ? <MicErrorAlert error={error} anchorEl={btnRef.current} /> : null}
      </div>

      <VoiceDrawer
        {...drawerProps}
        open={
          !hideDrawer && (isOpen || starting || recording || transcribing || finalizing || !!reconnecting)
        }
        audioLevelStore={audioLevelStore}
        transcribing={transcribing || finalizing}
        connecting={starting && !recording}
        reconnecting={reconnecting}
        transcript={accumulated}
        partial={livePartial}
        onStop={handleStop}
        onDiscard={onDiscard ? handleDiscard : undefined}
        contextLabel={contextLabel}
        lang={activeLang}
        model={modelLabel ?? undefined}
        onLangChange={(code) => {
          setActiveLang(code);
          try {
            localStorage.setItem(langStorageKey, code);
          } catch {
            /* ignore storage errors */
          }
        }}
        delay={effectiveDelay}
        onDelayChange={(d) => {
          setStoredDelay(d as TranscriptionDelay);
        }}
        delays={delayOptions}
        showDelaySelector={drawerProps?.showDelaySelector ?? transport !== "batch"}
        labels={labels.drawer}
        locale={locale}
      />
    </>
  );
}
