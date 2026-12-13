import type { MutableRefObject } from "react";
import type { Translate } from "../../i18n/messages";
import {
  describeMicError,
  MAX_RECONNECT,
  RECONNECT_DELAYS,
  type TranscriptionDelay,
  type VoiceEndpoints,
} from "./voiceConfig";

const MAX_WS_BUFFERED_BYTES = 512 * 1024;
const HEARTBEAT_INTERVAL_MS = 30_000;
const HEARTBEAT_LIVENESS_TIMEOUT_MS = 45_000;

export interface RealtimeDeps {
  rtWsRef: MutableRefObject<WebSocket | null>;
  rtDrainingWsRef: MutableRefObject<WebSocket | null>;
  rtScriptProcessorRef: MutableRefObject<ScriptProcessorNode | null>;
  rtAudioCtxRef: MutableRefObject<AudioContext | null>;
  rtSourceRef: MutableRefObject<MediaStreamAudioSourceNode | null>;
  rtStreamRef: MutableRefObject<MediaStream | null>;
  rtAccumulatedRef: MutableRefObject<string>;
  rtActiveRef: MutableRefObject<boolean>;
  rtHeartbeatRef: MutableRefObject<ReturnType<typeof setInterval> | null>;
  rtLivenessTimerRef?: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtReconnectTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtReconnectAttemptsRef: MutableRefObject<number>;
  rtSilenceTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtStopWaiterRef: MutableRefObject<(() => void) | null>;
  langRef: MutableRefObject<string | undefined>;
  delayRef: MutableRefObject<TranscriptionDelay | undefined>;
  setError: (e: string | null) => void;
  setStarting: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  setRecording: (v: boolean) => void;
  setAudioLevel: (v: number) => void;
  onTranscript: (text: string) => void;
  onPartial?: (text: string) => void;
  disableAutoStop: boolean | undefined;
  silenceDurationMs: number;
  silenceThreshold: number;
  endpoints?: VoiceEndpoints;
  t: Translate;
  resetNoActivityTimer: () => void;
  markProgress: () => void;
  stop: () => Promise<void>;
  isStale: () => boolean;
  isUnmounted: () => boolean;
}

function buildRealtimeWsUrl(
  baseUrl: string,
  lang: string | undefined,
  delay: TranscriptionDelay | undefined,
): string {
  const params = new URLSearchParams();
  if (lang) params.set("language", lang);
  if (delay) params.set("delay", delay);
  const qs = params.toString();
  if (baseUrl.startsWith("ws://") || baseUrl.startsWith("wss://")) {
    if (!qs) return baseUrl;
    return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${qs}`;
  }
  const wsProto = location.protocol === "https:" ? "wss:" : "ws:";
  const normalized = baseUrl.startsWith("/") ? baseUrl : `/${baseUrl}`;
  return `${wsProto}//${location.host}${normalized}${qs ? `${normalized.includes("?") ? "&" : "?"}${qs}` : ""}`;
}

/** Starts WebSocket streaming realtime dictation (`PCM16 @ 24kHz`). */
export async function startRealtime(deps: RealtimeDeps): Promise<void> {
  const {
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
    setError,
    setStarting,
    setReconnecting,
    setRecording,
    setAudioLevel,
    onTranscript,
    onPartial,
    disableAutoStop,
    silenceDurationMs,
    silenceThreshold,
    endpoints,
    t,
    resetNoActivityTimer,
    markProgress,
    stop,
    isStale,
    isUnmounted,
  } = deps;

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    if (!isStale() && !isUnmounted()) {
      setStarting(false);
      setError(describeMicError(e, t));
    }
    return;
  }
  if (isStale() || isUnmounted()) {
    for (const tr of stream.getTracks()) tr.stop();
    return;
  }
  rtStreamRef.current = stream;
  rtAccumulatedRef.current = "";
  rtActiveRef.current = true;
  resetNoActivityTimer();

  const partials = new Map<string, string>();
  const syncPartialText = () => {
    const joined = [...partials.values()].join("");
    rtAccumulatedRef.current = joined;
    onPartial?.(joined);
  };

  const connectWs = () => {
    if (isStale() || !rtActiveRef.current || isUnmounted()) return;
    const lang = langRef.current ? langRef.current.split("-")[0] : undefined;
    const wsUrl = buildRealtimeWsUrl(
      endpoints?.realtimeWsUrl ?? "/api/voice/realtime/ws",
      lang,
      delayRef.current,
    );
    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";
    rtWsRef.current = ws;

    let localLivenessTimer: ReturnType<typeof setTimeout> | null = null;
    const clearHeartbeatTimers = () => {
      if (rtHeartbeatRef.current) {
        clearInterval(rtHeartbeatRef.current);
        rtHeartbeatRef.current = null;
      }
      const livenessTimer = rtLivenessTimerRef ? rtLivenessTimerRef.current : localLivenessTimer;
      if (livenessTimer) {
        clearTimeout(livenessTimer);
      }
      if (rtLivenessTimerRef) {
        rtLivenessTimerRef.current = null;
      } else {
        localLivenessTimer = null;
      }
    };
    const resetLivenessTimer = () => {
      if (rtWsRef.current !== ws) return;
      const prevTimer = rtLivenessTimerRef ? rtLivenessTimerRef.current : localLivenessTimer;
      if (prevTimer) clearTimeout(prevTimer);
      const nextTimer = setTimeout(() => {
        if (rtWsRef.current !== ws || ws.readyState !== WebSocket.OPEN) return;
        try {
          ws.close(4000, "heartbeat timeout");
        } catch {
          /* ignore close errors */
        }
      }, HEARTBEAT_LIVENESS_TIMEOUT_MS);
      if (rtLivenessTimerRef) {
        rtLivenessTimerRef.current = nextTimer;
      } else {
        localLivenessTimer = nextTimer;
      }
    };
    const markHealthy = () => {
      resetLivenessTimer();
      if (rtWsRef.current === ws && rtActiveRef.current && !isStale()) {
        rtReconnectAttemptsRef.current = 0;
      }
    };

    ws.onopen = () => {
      if (isStale() || rtWsRef.current !== ws || isUnmounted()) {
        ws.close();
        return;
      }
      setStarting(false);
      setReconnecting(false);
      setError(null);
      resetNoActivityTimer();
      if (rtActiveRef.current) setRecording(true);
      if (rtAccumulatedRef.current) onPartial?.(rtAccumulatedRef.current);
      clearHeartbeatTimers();
      resetLivenessTimer();
      rtHeartbeatRef.current = setInterval(() => {
        if (rtWsRef.current !== ws || ws.readyState !== WebSocket.OPEN) return;
        try {
          ws.send(JSON.stringify({ type: "ping" }));
        } catch {
          /* ignore closed send */
        }
      }, HEARTBEAT_INTERVAL_MS);
    };

    ws.onmessage = (ev) => {
      if (isUnmounted()) return;
      if (rtWsRef.current !== ws && rtDrainingWsRef.current !== ws) return;
      try {
        const event = JSON.parse(ev.data as string) as {
          type: string;
          item_id?: string;
          text?: string;
          message?: string;
        };
        if (event.type === "ready" || event.type === "pong") {
          markHealthy();
        } else if (event.type === "delta" && event.text) {
          markHealthy();
          markProgress();
          resetNoActivityTimer();
          const key = event.item_id ?? "__default__";
          partials.set(key, (partials.get(key) ?? "") + event.text);
          syncPartialText();
        } else if (event.type === "completed") {
          markHealthy();
          markProgress();
          resetNoActivityTimer();
          const key = event.item_id ?? "__default__";
          partials.delete(key);
          if (event.text) onTranscript(event.text);
          syncPartialText();
        } else if (event.type === "error") {
          resetLivenessTimer();
          if (event.item_id) {
            partials.delete(event.item_id);
            syncPartialText();
          }
          setError(t("voice.azureError", { detail: event.message ?? t("voice.unknownError") }));
        } else if (event.type === "closed") {
          if (rtActiveRef.current && rtWsRef.current === ws) {
            ws.onclose = null;
            ws.onmessage = null;
            ws.onerror = null;
            rtWsRef.current = null;
            clearHeartbeatTimers();
            try {
              ws.close();
            } catch {
              /* ignore close errors */
            }
            void stop();
          } else {
            try {
              ws.close();
            } catch {
              /* ignore close errors */
            }
            if (rtDrainingWsRef.current === ws) {
              rtStopWaiterRef.current?.();
              rtStopWaiterRef.current = null;
            }
          }
        }
      } catch {
        /* ignore malformed frame */
      }
    };

    ws.onerror = () => {
      // onclose fires after onerror — reconnect logic lives there
    };

    ws.onclose = () => {
      const isCurrent = rtWsRef.current === ws;
      if (isCurrent) {
        rtWsRef.current = null;
        clearHeartbeatTimers();
      } else if (!rtActiveRef.current && rtDrainingWsRef.current === ws && rtStopWaiterRef.current) {
        rtStopWaiterRef.current();
        rtStopWaiterRef.current = null;
        return;
      } else {
        return;
      }

      if (!rtActiveRef.current || isStale() || isUnmounted()) {
        if (rtDrainingWsRef.current === ws) {
          rtStopWaiterRef.current?.();
          rtStopWaiterRef.current = null;
        }
        return;
      }

      if (rtAccumulatedRef.current.trim()) {
        onTranscript(rtAccumulatedRef.current.trim());
        partials.clear();
        syncPartialText();
      }

      const attempt = rtReconnectAttemptsRef.current;
      if (attempt < MAX_RECONNECT) {
        rtReconnectAttemptsRef.current += 1;
        setStarting(false);
        setReconnecting(true);
        setError(null);
        const retryDelay = RECONNECT_DELAYS[attempt] ?? 8_000;
        rtReconnectTimerRef.current = setTimeout(connectWs, retryDelay);
      } else {
        setReconnecting(false);
        setError(t("voice.connectionLost"));
        void stop();
      }
    };
  };

  let audioCtx: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let processor: ScriptProcessorNode | null = null;
  try {
    connectWs();

    audioCtx = new AudioContext();
    rtAudioCtxRef.current = audioCtx;
    source = audioCtx.createMediaStreamSource(stream);
    rtSourceRef.current = source;

    processor = audioCtx.createScriptProcessor(4096, 1, 1);
    rtScriptProcessorRef.current = processor;

    const nativeSampleRate = audioCtx.sampleRate;
    const targetSampleRate = 24000;

    let hasSpokeOnce = false;

    processor.onaudioprocess = (evt) => {
      if (isStale() || !rtActiveRef.current || isUnmounted()) return;
      const inputData = evt.inputBuffer.getChannelData(0);

      let sum = 0;
      for (const v of inputData) {
        sum += v * v;
      }
      const rms = Math.sqrt(sum / inputData.length) * 100;
      setAudioLevel(Math.min(1, rms / 40));

      if (rms > silenceThreshold) {
        hasSpokeOnce = true;
        if (rtSilenceTimerRef.current) {
          clearTimeout(rtSilenceTimerRef.current);
          rtSilenceTimerRef.current = null;
        }
      } else if (hasSpokeOnce && !rtSilenceTimerRef.current && !disableAutoStop) {
        rtSilenceTimerRef.current = setTimeout(() => {
          void stop();
        }, silenceDurationMs);
      }

      const ratio = nativeSampleRate / targetSampleRate;
      const outLength = Math.floor(inputData.length / ratio);
      const pcm16 = new Int16Array(outLength);

      for (let i = 0; i < outLength; i++) {
        const pos = i * ratio;
        const lo = Math.floor(pos);
        const hi = Math.min(lo + 1, inputData.length - 1);
        const frac = pos - lo;
        const s0 = inputData[lo] ?? 0;
        const s1 = inputData[hi] ?? 0;
        const sample = Math.max(-1, Math.min(1, s0 * (1 - frac) + s1 * frac));
        pcm16[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      }

      const activeWs = rtWsRef.current;
      if (activeWs?.readyState === WebSocket.OPEN && activeWs.bufferedAmount <= MAX_WS_BUFFERED_BYTES) {
        try {
          activeWs.send(pcm16.buffer.slice(0));
        } catch {
          /* non-fatal: chunk dropped */
        }
      }
    };

    source.connect(processor);
    processor.connect(audioCtx.destination);
  } catch (e) {
    try {
      processor?.disconnect();
    } catch {
      /* ignore disconnect errors */
    }
    try {
      source?.disconnect();
    } catch {
      /* ignore disconnect errors */
    }
    audioCtx?.close().catch(() => undefined);
    for (const tr of stream.getTracks()) tr.stop();
    if (!isStale()) {
      rtActiveRef.current = false;
      const ws = rtWsRef.current;
      rtWsRef.current = null;
      if (ws) {
        ws.onclose = null;
        try {
          ws.close();
        } catch {
          /* ignore close errors */
        }
      }
      rtStreamRef.current = null;
      rtAudioCtxRef.current = null;
      rtSourceRef.current = null;
      rtScriptProcessorRef.current = null;
      if (!isUnmounted()) {
        setStarting(false);
        setError(describeMicError(e, t));
      }
    }
  }
}
