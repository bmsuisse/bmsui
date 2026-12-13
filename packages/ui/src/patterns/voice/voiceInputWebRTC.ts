import type { MutableRefObject } from "react";
import type { Translate } from "../../i18n/messages";
import {
  describeMicError,
  getVoiceConfig,
  MAX_RECONNECT,
  RECONNECT_DELAYS,
  type TranscriptionDelay,
  type VoiceEndpoints,
} from "./voiceConfig";

const COMMIT_INTERVAL_MS = 3_000;
const BENIGN_COMMIT_ERROR_SUBSTRINGS = ["buffer too small", "buffer only has"];

export interface WebRTCDeps {
  rtcStreamRef: MutableRefObject<MediaStream | null>;
  rtcPcRef: MutableRefObject<RTCPeerConnection | null>;
  rtcDcRef: MutableRefObject<RTCDataChannel | null>;
  rtcDrainingDcRef: MutableRefObject<RTCDataChannel | null>;
  rtcFlushBufferedRef: MutableRefObject<(() => void) | null>;
  rtcAudioCtxRef: MutableRefObject<AudioContext | null>;
  rtcAccumulatedRef: MutableRefObject<string>;
  rtcActiveRef: MutableRefObject<boolean>;
  rtcReconnectAttemptsRef: MutableRefObject<number>;
  rtcReconnectTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtcFinalizeWaiterRef: MutableRefObject<(() => void) | null>;
  rtcCommitCountRef: MutableRefObject<number>;
  rtcCompletedCountRef: MutableRefObject<number>;
  rtcFinalizeExpectedCountRef: MutableRefObject<number>;
  rtcCommitIntervalRef: MutableRefObject<ReturnType<typeof setInterval> | null>;
  silenceTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rafRef: MutableRefObject<number | null>;
  langRef: MutableRefObject<string | undefined>;
  delayRef: MutableRefObject<TranscriptionDelay | undefined>;
  setError: (e: string | null) => void;
  setStarting: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  setAudioLevel: (v: number) => void;
  setRecording: (v: boolean) => void;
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
  stopForFallback: () => Promise<void>;
  canFallback: () => boolean;
  isStale: () => boolean;
  isUnmounted: () => boolean;
  fallbackToRealtime: (message: string) => Promise<void>;
}

/** Starts WebRTC data-channel dictation with bounded reconnect & WebSocket fallback. */
export async function startWebRTC(deps: WebRTCDeps): Promise<void> {
  const {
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
    setError,
    setStarting,
    setReconnecting,
    setAudioLevel,
    setRecording,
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
    stopForFallback,
    canFallback,
    isStale,
    isUnmounted,
    fallbackToRealtime,
  } = deps;

  const partials = new Map<string, string>();
  // Preserve chronological order even when overlapping Azure periodic commits finish out-of-order.
  const itemOrder: string[] = [];
  const trackedIds = new Set<string>();
  const settledItems = new Map<string, string | null>();
  let anonSeq = 0;

  const syncPartialText = () => {
    const joined = [...partials.values()].join("");
    rtcAccumulatedRef.current = joined;
    onPartial?.(joined);
  };

  const ensureTracked = (id: string) => {
    if (trackedIds.has(id)) return;
    trackedIds.add(id);
    itemOrder.push(id);
  };

  const flushOrdered = () => {
    while (itemOrder.length > 0) {
      const head = itemOrder[0]!;
      if (!settledItems.has(head)) break;
      itemOrder.shift();
      const text = settledItems.get(head);
      settledItems.delete(head);
      if (text) onTranscript(text);
    }
  };

  const flushAnySettled = () => {
    const parts: string[] = [];
    for (const id of itemOrder) {
      if (settledItems.has(id)) {
        const text = settledItems.get(id)?.trim();
        settledItems.delete(id);
        partials.delete(id);
        if (text) parts.push(text);
      } else {
        const partial = partials.get(id)?.trim();
        partials.delete(id);
        if (partial) parts.push(partial);
      }
    }
    for (const [id, partial] of partials) {
      if (settledItems.has(id)) continue;
      const trimmed = partial.trim();
      if (trimmed) parts.push(trimmed);
    }
    itemOrder.length = 0;
    trackedIds.clear();
    settledItems.clear();
    partials.clear();
    rtcAccumulatedRef.current = "";
    onPartial?.("");
    if (parts.length > 0) {
      onTranscript(parts.join(" "));
    }
  };
  rtcFlushBufferedRef.current = flushAnySettled;

  const noteCommitAcknowledged = () => {
    rtcCompletedCountRef.current += 1;
    if (rtcFinalizeWaiterRef.current && rtcCompletedCountRef.current >= rtcFinalizeExpectedCountRef.current) {
      const f = rtcFinalizeWaiterRef.current;
      rtcFinalizeWaiterRef.current = null;
      flushAnySettled();
      f();
    }
  };

  const teardownFailedAttempt = (pcToClose: RTCPeerConnection | null, dcToClose: RTCDataChannel | null) => {
    try {
      dcToClose?.close();
    } catch {
      /* ignore close errors */
    }
    try {
      pcToClose?.close();
    } catch {
      /* ignore close errors */
    }
    if (rtcPcRef.current === pcToClose) rtcPcRef.current = null;
    if (rtcDcRef.current === dcToClose) rtcDcRef.current = null;
    if (rtcCommitIntervalRef.current) {
      clearInterval(rtcCommitIntervalRef.current);
      rtcCommitIntervalRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (rtcAudioCtxRef.current) {
      rtcAudioCtxRef.current.close().catch(() => undefined);
      rtcAudioCtxRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setAudioLevel(0);
  };

  const giveUp = (message: string) => {
    if (!canFallback() || isStale() || isUnmounted()) return;
    setStarting(false);
    setReconnecting(false);
    flushAnySettled();
    void stopForFallback().then(() => {
      if (!canFallback() || isUnmounted()) return;
      return fallbackToRealtime(message);
    });
  };

  const handleConnectFailure = (pcToClose: RTCPeerConnection | null, dcToClose: RTCDataChannel | null) => {
    if (!rtcActiveRef.current || rtcPcRef.current !== pcToClose || isStale() || isUnmounted()) return;
    const attempt = rtcReconnectAttemptsRef.current;
    if (attempt >= MAX_RECONNECT) {
      giveUp(t("voice.connectionLost"));
      return;
    }
    teardownFailedAttempt(pcToClose, dcToClose);
    flushAnySettled();
    if (rtcAccumulatedRef.current.trim()) {
      onTranscript(rtcAccumulatedRef.current.trim());
      partials.clear();
      syncPartialText();
    }
    rtcCommitCountRef.current = 0;
    rtcCompletedCountRef.current = 0;
    rtcFinalizeExpectedCountRef.current = 0;
    rtcReconnectAttemptsRef.current = attempt + 1;
    setStarting(false);
    setReconnecting(true);
    setError(null);
    const delayMs = RECONNECT_DELAYS[attempt] ?? 8_000;
    rtcReconnectTimerRef.current = setTimeout(() => {
      void connect(true);
    }, delayMs);
  };

  const connect = async (isReconnect: boolean): Promise<void> => {
    if (isStale() || isUnmounted()) return;
    let stream = rtcStreamRef.current;
    if (!stream) {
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
      rtcStreamRef.current = stream;
      resetNoActivityTimer();
    }
    if (!isReconnect && !rtcFinalizeWaiterRef.current) {
      partials.clear();
      itemOrder.length = 0;
      trackedIds.clear();
      settledItems.clear();
      rtcAccumulatedRef.current = "";
    }
    rtcActiveRef.current = true;

    let pc: RTCPeerConnection;
    let dc: RTCDataChannel;
    try {
      pc = new RTCPeerConnection();
      rtcPcRef.current = pc;

      for (const track of stream.getAudioTracks()) {
        pc.addTrack(track, stream);
      }

      pc.onconnectionstatechange = () => {
        if (rtcPcRef.current !== pc || !rtcActiveRef.current || isStale() || isUnmounted()) return;
        if (pc.connectionState === "connected") {
          rtcReconnectAttemptsRef.current = 0;
          setReconnecting(false);
          return;
        }
        if (pc.connectionState !== "failed") return;
        handleConnectFailure(pc, rtcDcRef.current);
      };

      dc = pc.createDataChannel("realtime-channel");
      rtcDcRef.current = dc;
    } catch (e) {
      teardownFailedAttempt(rtcPcRef.current, rtcDcRef.current);
      if (!isStale()) {
        giveUp(t("voice.webrtcFailed", { message: (e as Error).message }));
      }
      return;
    }

    dc.onopen = async () => {
      if (isStale() || rtcDcRef.current !== dc || isUnmounted()) return;
      resetNoActivityTimer();
      const lang = langRef.current ? langRef.current.split("-")[0] : undefined;
      const { webrtcModel, defaultTranscriptionDelay, defaultLanguage } = await getVoiceConfig(endpoints);
      if (isStale() || rtcDcRef.current !== dc || isUnmounted()) return;
      const sessionUpdate = {
        type: "session.update",
        session: {
          type: "transcription",
          audio: {
            input: {
              transcription: {
                model: webrtcModel ?? "gpt-realtime-whisper",
                language: lang ?? defaultLanguage ?? "de",
                delay: delayRef.current ?? defaultTranscriptionDelay ?? "high",
              },
              turn_detection: null,
            },
          },
        },
      };
      try {
        dc.send(JSON.stringify(sessionUpdate));
      } catch {
        /* ignore initial config send error */
      }
      setStarting(false);
      setRecording(true);
      if (rtcCommitIntervalRef.current) clearInterval(rtcCommitIntervalRef.current);
      rtcCommitIntervalRef.current = setInterval(() => {
        if (dc.readyState !== "open" || rtcDcRef.current !== dc) return;
        try {
          dc.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
          rtcCommitCountRef.current += 1;
        } catch {
          /* ignore periodic commit send error */
        }
      }, COMMIT_INTERVAL_MS);
    };

    dc.onmessage = (ev) => {
      if (isUnmounted()) return;
      if (rtcDcRef.current !== dc && rtcDrainingDcRef.current !== dc) return;
      try {
        const msg = JSON.parse(ev.data as string) as {
          type: string;
          item_id?: string;
          delta?: string;
          transcript?: string;
          error?: { message?: string };
        };
        if (msg.type === "input_audio_buffer.committed" && msg.item_id) {
          ensureTracked(msg.item_id);
        } else if (msg.type === "conversation.item.input_audio_transcription.delta" && msg.delta) {
          markProgress();
          resetNoActivityTimer();
          if (msg.item_id) ensureTracked(msg.item_id);
          const key = msg.item_id ?? "__default__";
          partials.set(key, (partials.get(key) ?? "") + msg.delta);
          syncPartialText();
        } else if (msg.type === "conversation.item.input_audio_transcription.completed") {
          markProgress();
          resetNoActivityTimer();
          const key = msg.item_id ?? "__default__";
          partials.delete(key);
          syncPartialText();
          if (msg.item_id) {
            ensureTracked(msg.item_id);
            settledItems.set(msg.item_id, msg.transcript ?? null);
            flushOrdered();
          } else if (itemOrder.length === 0) {
            if (msg.transcript) onTranscript(msg.transcript);
          } else {
            const synthId = `__anon_${++anonSeq}`;
            ensureTracked(synthId);
            settledItems.set(synthId, msg.transcript ?? null);
            flushOrdered();
          }
          noteCommitAcknowledged();
        } else if (msg.type === "conversation.item.input_audio_transcription.failed") {
          const detail = msg.error?.message ?? t("voice.unknownError");
          partials.delete(msg.item_id ?? "__default__");
          syncPartialText();
          if (msg.item_id) {
            ensureTracked(msg.item_id);
            settledItems.set(msg.item_id, null);
            flushOrdered();
          }
          setError(t("voice.azureError", { detail }));
          noteCommitAcknowledged();
        } else if (msg.type === "error") {
          const detail = msg.error?.message ?? t("voice.unknownError");
          if (BENIGN_COMMIT_ERROR_SUBSTRINGS.some((s) => detail.includes(s))) {
            noteCommitAcknowledged();
            return;
          }
          setError(t("voice.azureError", { detail }));
          if (rtcFinalizeWaiterRef.current) noteCommitAcknowledged();
        }
      } catch {
        /* ignore malformed event */
      }
    };

    dc.onclose = () => {
      if (!rtcActiveRef.current || rtcDcRef.current !== dc || isStale() || isUnmounted()) return;
      giveUp(t("voice.connectionLost"));
    };

    let offer: RTCSessionDescriptionInit;
    try {
      offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
    } catch (e) {
      if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale()) return;
      if (isReconnect) handleConnectFailure(pc, dc);
      else giveUp(t("voice.webrtcFailed", { message: (e as Error).message }));
      return;
    }

    let answerSdp: string;
    try {
      const lang = langRef.current ? langRef.current.split("-")[0] : undefined;
      const body = { offer_sdp: offer.sdp ?? "", language: lang, delay: delayRef.current };
      if (endpoints?.connectWebRTC) {
        const data = await endpoints.connectWebRTC(body);
        answerSdp = data.answer_sdp;
      } else {
        const res = await fetch(endpoints?.webrtcConnectUrl ?? "/api/voice/webrtc/connect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          throw new Error(`${res.status}: ${detail.slice(0, 120)}`);
        }
        const data = (await res.json()) as { answer_sdp: string };
        answerSdp = data.answer_sdp;
      }
    } catch (e) {
      if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale()) return;
      if (isReconnect) handleConnectFailure(pc, dc);
      else giveUp(t("voice.webrtcFailed", { message: (e as Error).message }));
      return;
    }

    if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale()) return;

    try {
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
    } catch (e) {
      if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale()) return;
      if (isReconnect) handleConnectFailure(pc, dc);
      else giveUp(t("voice.webrtcFailed", { message: (e as Error).message }));
      return;
    }
    if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale()) return;

    try {
      const audioCtx = new AudioContext();
      rtcAudioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);

      let hasSpokeOnce = false;

      const tick = () => {
        if (!rtcActiveRef.current || rtcPcRef.current !== pc || isStale() || isUnmounted()) return;
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) {
          const n = (v - 128) / 128;
          sum += n * n;
        }
        const rms = Math.sqrt(sum / buf.length) * 100;
        setAudioLevel(Math.min(1, rms / 40));

        if (rms > silenceThreshold) {
          hasSpokeOnce = true;
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
        } else if (hasSpokeOnce && !silenceTimerRef.current && !disableAutoStop) {
          silenceTimerRef.current = setTimeout(stop, silenceDurationMs);
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Visualizer setup failure is non-fatal for WebRTC RTP audio
    }
  };

  await connect(false);
}
