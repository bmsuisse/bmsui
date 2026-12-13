import { useCallback, useEffect, useRef, useState } from "react";
import { useIntegratedI18n } from "../../i18n/locale";
import { type AudioLevelStore, createAudioLevelStore } from "./audioLevelStore";
import {
  DEFAULT_NO_ACTIVITY_TIMEOUT_MS,
  DEFAULT_SILENCE_DURATION_MS,
  DEFAULT_SILENCE_THRESHOLD,
  getVoiceConfig,
  type TranscriptionDelay,
  type VoiceEndpoints,
  voiceModelLabel,
  type VoiceTransport,
} from "./voiceConfig";
import { startBatch as startBatchTransport } from "./voiceInputBatch";
import { startRealtime as startRealtimeTransport } from "./voiceInputRealtime";
import { stopVoiceInput } from "./voiceInputStop";
import { startWebRTC as startWebRTCTransport } from "./voiceInputWebRTC";

export interface UseVoiceInputOptions {
  /** Called with each finalized segment of speech. */
  onTranscript: (text: string) => void;
  /** Called with live partial text as the user speaks (WebRTC / WebSocket paths). */
  onPartial?: (text: string) => void;
  /** Defaults to `true` when explicit Done/Cancel controls drive stop timing. */
  disableAutoStop?: boolean;
  /** BCP-47 language code (e.g. `"de"`, `"fr"`, `"it"`). Overrides server default. */
  language?: string;
  /** Realtime latency/accuracy tradeoff. Overrides server default. */
  delay?: TranscriptionDelay;
  /** Optional custom voice endpoints/handlers overriding `/api/voice/*`. */
  endpoints?: VoiceEndpoints;
  /** Override silence auto-stop timeout (ms) when `disableAutoStop` is `false`. */
  silenceDurationMs?: number;
  /** Override RMS silence threshold (`0..100`). Defaults to `15`. */
  silenceThreshold?: number;
  /** Override startup/inactivity watchdog timeout (ms) before first transcript progress. Defaults to `13000`. */
  noActivityTimeoutMs?: number;
  /** Explicit locale override for built-in error/status strings. */
  locale?: string;
}

export interface UseVoiceInputResult {
  starting: boolean;
  recording: boolean;
  finalizing: boolean;
  transcribing: boolean;
  reconnecting: boolean;
  error: string | null;
  audioLevelStore: AudioLevelStore;
  modelLabel: string | null;
  transport: VoiceTransport | null;
  allowedDelays: TranscriptionDelay[] | null;
  serverDefaultDelay: TranscriptionDelay | null;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  discard: () => void;
  setLanguage: (lang: string) => void;
  setDelay: (delay: TranscriptionDelay) => void;
}

/**
 * Orchestrates multi-transport voice dictation (`WebRTC` -> `WebSocket` fallback, or initial
 * `Batch MediaRecorder` when realtime transports are disabled), exposing an external
 * `audioLevelStore`, reactive lifecycle states, and exclusive session ownership across teardown.
 */
export function useVoiceInput({
  onTranscript,
  onPartial,
  disableAutoStop = true,
  language,
  delay,
  endpoints,
  silenceDurationMs: silenceDurationMsProp,
  silenceThreshold = DEFAULT_SILENCE_THRESHOLD,
  noActivityTimeoutMs = DEFAULT_NO_ACTIVITY_TIMEOUT_MS,
  locale,
}: UseVoiceInputOptions): UseVoiceInputResult {
  const { t } = useIntegratedI18n(locale);
  const tRef = useRef(t);
  tRef.current = t;
  const endpointsRef = useRef(endpoints);
  endpointsRef.current = endpoints;

  const [starting, setStarting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioLevelStore] = useState(createAudioLevelStore);
  const setAudioLevel = audioLevelStore.set;
  const [modelLabel, setModelLabel] = useState<string | null>(null);
  const [transport, setTransport] = useState<VoiceTransport | null>(null);
  const [allowedDelays, setAllowedDelays] = useState<TranscriptionDelay[] | null>(null);
  const [serverDefaultDelay, setServerDefaultDelay] = useState<TranscriptionDelay | null>(null);

  const startingRef = useRef(false);
  const unmountedRef = useRef(false);
  const setStartingSynced = useCallback((v: boolean) => {
    startingRef.current = v;
    if (!unmountedRef.current) setStarting(v);
  }, []);

  const langRef = useRef(language);
  useEffect(() => {
    langRef.current = language;
  }, [language]);
  const delayRef = useRef(delay);
  const requestedDelayRef = useRef(delay);
  const prevDelayPropRef = useRef(delay);
  useEffect(() => {
    if (prevDelayPropRef.current === delay) return;
    prevDelayPropRef.current = delay;
    requestedDelayRef.current = delay;
    delayRef.current = delay;
  }, [delay]);

  const discardedRef = useRef(false);
  // Bumped on every start(), discard(), and unmount — gates cross-session callbacks & WebRTC fallback.
  const sessionGenRef = useRef(0);
  // Distinguishes user-initiated stop() from internal fallback stop() so Done prevents WebRTC -> WS fallback.
  const userStoppedRef = useRef(false);

  const onTranscriptRef = useRef(onTranscript);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);
  const onPartialRef = useRef(onPartial);
  useEffect(() => {
    onPartialRef.current = onPartial;
  }, [onPartial]);

  const makeSessionCallbacks = (expectedGen: number) => ({
    emitTranscript: (text: string) => {
      if (!unmountedRef.current && !discardedRef.current && sessionGenRef.current === expectedGen) {
        onTranscriptRef.current(text);
      }
    },
    emitPartial: (text: string) => {
      if (!unmountedRef.current && !discardedRef.current && sessionGenRef.current === expectedGen) {
        onPartialRef.current?.(text);
      }
    },
  });

  const activeSessionCallbacksRef = useRef(makeSessionCallbacks(0));
  const stableOnTranscript = useCallback((text: string) => {
    activeSessionCallbacksRef.current.emitTranscript(text);
  }, []);
  const stableOnPartial = useCallback((text: string) => {
    activeSessionCallbacksRef.current.emitPartial(text);
  }, []);

  // Batch path refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);
  const batchStopWaiterRef = useRef<(() => void) | null>(null);
  const batchCancelRef = useRef<(() => void) | null>(null);

  // WebRTC path refs
  const rtcPcRef = useRef<RTCPeerConnection | null>(null);
  const rtcDcRef = useRef<RTCDataChannel | null>(null);
  const rtcDrainingDcRef = useRef<RTCDataChannel | null>(null);
  const rtcFlushBufferedRef = useRef<(() => void) | null>(null);
  const rtcStreamRef = useRef<MediaStream | null>(null);
  const rtcAudioCtxRef = useRef<AudioContext | null>(null);
  const rtcAccumulatedRef = useRef<string>("");
  const rtcActiveRef = useRef(false);
  const rtcReconnectAttemptsRef = useRef(0);
  const rtcReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtcFinalizeWaiterRef = useRef<(() => void) | null>(null);
  const rtcFinalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtcCommitCountRef = useRef(0);
  const rtcCompletedCountRef = useRef(0);
  const rtcFinalizeExpectedCountRef = useRef(0);
  const rtcCommitIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const noActivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasReceivedProgressRef = useRef(false);
  const stopRef = useRef<() => Promise<void>>(async () => {});
  const stoppingRef = useRef(false);
  const stopPromiseRef = useRef<Promise<void> | null>(null);
  const startTokenRef = useRef(0);

  const resetNoActivityTimer = useCallback(() => {
    if (stoppingRef.current) return;
    if (noActivityTimerRef.current) {
      clearTimeout(noActivityTimerRef.current);
      noActivityTimerRef.current = null;
    }
    if (hasReceivedProgressRef.current) return;
    noActivityTimerRef.current = setTimeout(() => {
      void stopRef.current();
    }, noActivityTimeoutMs);
  }, [noActivityTimeoutMs]);

  // Realtime WS path refs
  const rtWsRef = useRef<WebSocket | null>(null);
  const rtDrainingWsRef = useRef<WebSocket | null>(null);
  const rtScriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const rtAudioCtxRef = useRef<AudioContext | null>(null);
  const rtSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rtStreamRef = useRef<MediaStream | null>(null);
  const rtAccumulatedRef = useRef<string>("");
  const rtActiveRef = useRef(false);
  const rtHeartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rtLivenessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtReconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtReconnectAttemptsRef = useRef(0);
  const rtSilenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rtStopWaiterRef = useRef<(() => void) | null>(null);
  const rtStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runStop = (markUserStopped: boolean): Promise<void> => {
    if (markUserStopped) userStoppedRef.current = true;
    return stopVoiceInput({
      stoppingRef,
      stopPromiseRef,
      startTokenRef,
      rtcActiveRef,
      rtActiveRef,
      noActivityTimerRef,
      rtHeartbeatRef,
      rtLivenessTimerRef,
      rtReconnectTimerRef,
      rtReconnectAttemptsRef,
      rtcReconnectTimerRef,
      rtcReconnectAttemptsRef,
      rtcFinalizeWaiterRef,
      rtcFinalizeTimerRef,
      rtcCommitIntervalRef,
      rtcDrainingDcRef,
      rtcFlushBufferedRef,
      setStarting: setStartingSynced,
      setFinalizing: (v) => {
        if (!unmountedRef.current) setFinalizing(v);
      },
      setReconnecting: (v) => {
        if (!unmountedRef.current) setReconnecting(v);
      },
      rafRef,
      silenceTimerRef,
      rtSilenceTimerRef,
      rtcDcRef,
      rtcPcRef,
      rtcStreamRef,
      rtcAudioCtxRef,
      discardedRef,
      rtcAccumulatedRef,
      stableOnTranscript,
      stableOnPartial,
      rtcCommitCountRef,
      rtcFinalizeExpectedCountRef,
      audioCtxRef,
      mediaRecorderRef,
      batchAbortRef,
      batchCancelRef,
      setTranscribing: (v) => {
        if (!unmountedRef.current) setTranscribing(v);
      },
      batchStopWaiterRef,
      rtScriptProcessorRef,
      rtSourceRef,
      rtAudioCtxRef,
      rtStreamRef,
      rtWsRef,
      rtDrainingWsRef,
      rtAccumulatedRef,
      rtStopWaiterRef,
      rtStopTimerRef,
      setRecording: (v) => {
        if (!unmountedRef.current) setRecording(v);
      },
      setAudioLevel,
    });
  };

  const stop = (): Promise<void> => runStop(true);
  const stopForFallback = (): Promise<void> => runStop(false);

  stopRef.current = stop;

  // Synchronously abort and release every prior session's resources/waiters when starting a
  // replacement session (e.g. while reconnecting, finalizing, or right after discard).
  const disposePriorSession = () => {
    const prevDiscarded = discardedRef.current;
    discardedRef.current = true;
    void stopVoiceInput({
      stoppingRef,
      stopPromiseRef,
      startTokenRef,
      rtcActiveRef,
      rtActiveRef,
      noActivityTimerRef,
      rtHeartbeatRef,
      rtLivenessTimerRef,
      rtReconnectTimerRef,
      rtReconnectAttemptsRef,
      rtcReconnectTimerRef,
      rtcReconnectAttemptsRef,
      rtcFinalizeWaiterRef,
      rtcFinalizeTimerRef,
      rtcCommitIntervalRef,
      rtcDrainingDcRef,
      rtcFlushBufferedRef,
      setStarting: () => {},
      setFinalizing: (v) => {
        if (!unmountedRef.current) setFinalizing(v);
      },
      setReconnecting: (v) => {
        if (!unmountedRef.current) setReconnecting(v);
      },
      rafRef,
      silenceTimerRef,
      rtSilenceTimerRef,
      rtcDcRef,
      rtcPcRef,
      rtcStreamRef,
      rtcAudioCtxRef,
      discardedRef,
      rtcAccumulatedRef,
      stableOnTranscript,
      stableOnPartial,
      rtcCommitCountRef,
      rtcFinalizeExpectedCountRef,
      audioCtxRef,
      mediaRecorderRef,
      batchAbortRef,
      batchCancelRef,
      setTranscribing: (v) => {
        if (!unmountedRef.current) setTranscribing(v);
      },
      batchStopWaiterRef,
      rtScriptProcessorRef,
      rtSourceRef,
      rtAudioCtxRef,
      rtStreamRef,
      rtWsRef,
      rtDrainingWsRef,
      rtAccumulatedRef,
      rtStopWaiterRef,
      rtStopTimerRef,
      setRecording: (v) => {
        if (!unmountedRef.current) setRecording(v);
      },
      setAudioLevel,
    });
    discardedRef.current = prevDiscarded;
    stoppingRef.current = false;
    stopPromiseRef.current = null;
  };

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      sessionGenRef.current += 1;
      discardedRef.current = true;
      batchAbortRef.current?.abort();
      void runStop(true);
    };
  }, []);

  const start = async () => {
    if (recording) {
      void stop();
      return;
    }
    if (startingRef.current) return;

    // Dispose any prior reconnecting / finalizing / active transport before starting fresh.
    if (
      stoppingRef.current ||
      rtcActiveRef.current ||
      rtActiveRef.current ||
      rtcStreamRef.current ||
      rtStreamRef.current ||
      rtcReconnectTimerRef.current ||
      rtReconnectTimerRef.current ||
      batchCancelRef.current
    ) {
      disposePriorSession();
    }

    const myToken = ++startTokenRef.current;
    const myGen = ++sessionGenRef.current;
    activeSessionCallbacksRef.current = makeSessionCallbacks(myGen);
    userStoppedRef.current = false;
    discardedRef.current = false;
    stoppingRef.current = false;
    stopPromiseRef.current = null;
    setStartingSynced(true);
    setFinalizing(false);
    setError(null);
    hasReceivedProgressRef.current = false;
    rtcCommitCountRef.current = 0;
    rtcCompletedCountRef.current = 0;
    rtcFinalizeExpectedCountRef.current = 0;

    const config = await getVoiceConfig(endpointsRef.current);
    if (startTokenRef.current !== myToken || sessionGenRef.current !== myGen || unmountedRef.current) return;

    delayRef.current = requestedDelayRef.current;
    if (Array.isArray(config.transcriptionDelays) && config.transcriptionDelays.length > 0) {
      setAllowedDelays(config.transcriptionDelays);
      const fallbackDelay =
        config.defaultTranscriptionDelay && config.transcriptionDelays.includes(config.defaultTranscriptionDelay)
          ? config.defaultTranscriptionDelay
          : config.transcriptionDelays[0]!;
      setServerDefaultDelay(fallbackDelay);
      if (delayRef.current && !config.transcriptionDelays.includes(delayRef.current)) {
        delayRef.current = fallbackDelay;
      }
    } else {
      setAllowedDelays(null);
      setServerDefaultDelay(config.defaultTranscriptionDelay ?? null);
    }
    const effectiveSilenceMs =
      silenceDurationMsProp ??
      (config.silenceMs && config.silenceMs > 0 ? config.silenceMs : DEFAULT_SILENCE_DURATION_MS);

    if (config.webrtc) {
      setTransport("webrtc");
      setModelLabel(voiceModelLabel(config, "webrtc"));
      await startWebRTC(myToken, myGen, effectiveSilenceMs);
    } else if (config.realtime) {
      setTransport("websocket");
      setModelLabel(voiceModelLabel(config, "websocket"));
      await startRealtime(myToken, myGen, effectiveSilenceMs);
    } else {
      setTransport("batch");
      setModelLabel(voiceModelLabel(config, "batch"));
      await startBatch(myToken, myGen, effectiveSilenceMs);
    }
  };

  const startWebRTC = (expectedToken: number, expectedGen: number, effectiveSilenceMs: number) => {
    const callbacks = makeSessionCallbacks(expectedGen);
    return startWebRTCTransport({
      rtcStreamRef,
      rtcPcRef,
      rtcDcRef,
      rtcDrainingDcRef,
      rtcFlushBufferedRef,
      rtcAudioCtxRef,
      rtcAccumulatedRef,
      rtcActiveRef,
      rtcReconnectAttemptsRef,
      rtcReconnectTimerRef,
      rtcFinalizeWaiterRef,
      rtcCommitCountRef,
      rtcCompletedCountRef,
      rtcFinalizeExpectedCountRef,
      rtcCommitIntervalRef,
      silenceTimerRef,
      rafRef,
      langRef,
      delayRef,
      setError: (e) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setError(e);
      },
      setStarting: setStartingSynced,
      setReconnecting: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setReconnecting(v);
      },
      setAudioLevel,
      setRecording: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setRecording(v);
      },
      onTranscript: callbacks.emitTranscript,
      onPartial: callbacks.emitPartial,
      disableAutoStop,
      silenceDurationMs: effectiveSilenceMs,
      silenceThreshold,
      endpoints: endpointsRef.current,
      t: (k, p) => tRef.current(k, p),
      resetNoActivityTimer,
      markProgress: () => {
        hasReceivedProgressRef.current = true;
      },
      stop,
      stopForFallback,
      canFallback: () =>
        !unmountedRef.current &&
        !discardedRef.current &&
        !userStoppedRef.current &&
        sessionGenRef.current === expectedGen,
      isStale: () => startTokenRef.current !== expectedToken || sessionGenRef.current !== expectedGen,
      isUnmounted: () => unmountedRef.current,
      fallbackToRealtime: async (message) => {
        if (
          unmountedRef.current ||
          discardedRef.current ||
          userStoppedRef.current ||
          sessionGenRef.current !== expectedGen
        ) {
          return;
        }
        const config = await getVoiceConfig(endpointsRef.current);
        if (
          unmountedRef.current ||
          discardedRef.current ||
          userStoppedRef.current ||
          sessionGenRef.current !== expectedGen
        ) {
          return;
        }
        if (config.realtime) {
          const fallbackToken = ++startTokenRef.current;
          stoppingRef.current = false;
          discardedRef.current = false;
          setStartingSynced(true);
          setTransport("websocket");
          setModelLabel(voiceModelLabel(config, "websocket"));
          const wsSilenceMs =
            silenceDurationMsProp ??
            (config.silenceMs && config.silenceMs > 0 ? config.silenceMs : DEFAULT_SILENCE_DURATION_MS);
          await startRealtime(fallbackToken, expectedGen, wsSilenceMs);
        } else {
          setError(message);
        }
      },
    });
  };

  const startRealtime = (expectedToken: number, expectedGen: number, effectiveSilenceMs: number) => {
    const callbacks = makeSessionCallbacks(expectedGen);
    return startRealtimeTransport({
      rtWsRef,
      rtDrainingWsRef,
      rtScriptProcessorRef,
      rtAudioCtxRef,
      rtSourceRef,
      rtStreamRef,
      rtAccumulatedRef,
      rtActiveRef,
      rtHeartbeatRef,
      rtLivenessTimerRef,
      rtReconnectTimerRef,
      rtReconnectAttemptsRef,
      rtSilenceTimerRef,
      rtStopWaiterRef,
      langRef,
      delayRef,
      setError: (e) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setError(e);
      },
      setStarting: setStartingSynced,
      setReconnecting: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setReconnecting(v);
      },
      setRecording: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setRecording(v);
      },
      setAudioLevel,
      onTranscript: callbacks.emitTranscript,
      onPartial: callbacks.emitPartial,
      disableAutoStop,
      silenceDurationMs: effectiveSilenceMs,
      silenceThreshold,
      endpoints: endpointsRef.current,
      t: (k, p) => tRef.current(k, p),
      resetNoActivityTimer,
      markProgress: () => {
        hasReceivedProgressRef.current = true;
      },
      stop,
      isStale: () => startTokenRef.current !== expectedToken || sessionGenRef.current !== expectedGen,
      isUnmounted: () => unmountedRef.current,
    });
  };

  const startBatch = (expectedToken: number, expectedGen: number, effectiveSilenceMs: number) => {
    const callbacks = makeSessionCallbacks(expectedGen);
    return startBatchTransport({
      mediaRecorderRef,
      audioCtxRef,
      silenceTimerRef,
      rafRef,
      noActivityTimerRef,
      batchStopWaiterRef,
      batchAbortRef,
      batchCancelRef,
      discardedRef,
      setError: (e) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setError(e);
      },
      setStarting: setStartingSynced,
      setTranscribing: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setTranscribing(v);
      },
      setAudioLevel,
      setRecording: (v) => {
        if (!unmountedRef.current && sessionGenRef.current === expectedGen) setRecording(v);
      },
      resetNoActivityTimer,
      onTranscript: callbacks.emitTranscript,
      langRef,
      disableAutoStop,
      silenceDurationMs: effectiveSilenceMs,
      silenceThreshold,
      endpoints: endpointsRef.current,
      t: (k, p) => tRef.current(k, p),
      stop,
      isStale: () => startTokenRef.current !== expectedToken || sessionGenRef.current !== expectedGen,
      isUnmounted: () => unmountedRef.current,
    });
  };

  const discard = () => {
    sessionGenRef.current += 1;
    discardedRef.current = true;
    batchAbortRef.current?.abort();
    setStartingSynced(false);
    setFinalizing(false);
    setTranscribing(false);
    void runStop(true);
  };

  const setLanguage = (lang: string) => {
    langRef.current = lang;
  };

  const setDelay = (d: TranscriptionDelay) => {
    requestedDelayRef.current = d;
    delayRef.current = d;
  };

  return {
    starting,
    recording,
    finalizing,
    transcribing,
    reconnecting,
    error,
    audioLevelStore,
    modelLabel,
    transport,
    allowedDelays,
    serverDefaultDelay,
    start,
    stop,
    discard,
    setLanguage,
    setDelay,
  };
}
