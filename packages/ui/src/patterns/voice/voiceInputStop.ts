import type { MutableRefObject } from "react";

const WEBRTC_FINALIZE_TIMEOUT_MS = 3_000;
const WS_FINALIZE_TIMEOUT_MS = 3_000;

export interface StopDeps {
  stoppingRef: MutableRefObject<boolean>;
  stopPromiseRef: MutableRefObject<Promise<void> | null>;
  startTokenRef: MutableRefObject<number>;
  rtcActiveRef: MutableRefObject<boolean>;
  rtActiveRef: MutableRefObject<boolean>;
  noActivityTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtHeartbeatRef: MutableRefObject<ReturnType<typeof setInterval> | null>;
  rtLivenessTimerRef?: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtReconnectTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtReconnectAttemptsRef: MutableRefObject<number>;
  rtcReconnectTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtcReconnectAttemptsRef: MutableRefObject<number>;
  rtcFinalizeWaiterRef: MutableRefObject<(() => void) | null>;
  rtcFinalizeTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtcCommitIntervalRef: MutableRefObject<ReturnType<typeof setInterval> | null>;
  rtcDrainingDcRef?: MutableRefObject<RTCDataChannel | null>;
  rtcFlushBufferedRef?: MutableRefObject<(() => void) | null>;
  setStarting: (v: boolean) => void;
  setFinalizing: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  rafRef: MutableRefObject<number | null>;
  silenceTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtSilenceTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rtcDcRef: MutableRefObject<RTCDataChannel | null>;
  rtcPcRef: MutableRefObject<RTCPeerConnection | null>;
  rtcStreamRef: MutableRefObject<MediaStream | null>;
  rtcAudioCtxRef: MutableRefObject<AudioContext | null>;
  discardedRef: MutableRefObject<boolean>;
  rtcAccumulatedRef: MutableRefObject<string>;
  stableOnTranscript: (text: string) => void;
  stableOnPartial: (text: string) => void;
  rtcCommitCountRef: MutableRefObject<number>;
  rtcFinalizeExpectedCountRef: MutableRefObject<number>;
  audioCtxRef: MutableRefObject<AudioContext | null>;
  mediaRecorderRef: MutableRefObject<MediaRecorder | null>;
  batchAbortRef: MutableRefObject<AbortController | null>;
  batchCancelRef: MutableRefObject<(() => void) | null>;
  setTranscribing: (v: boolean) => void;
  batchStopWaiterRef: MutableRefObject<(() => void) | null>;
  rtScriptProcessorRef: MutableRefObject<ScriptProcessorNode | null>;
  rtSourceRef: MutableRefObject<MediaStreamAudioSourceNode | null>;
  rtAudioCtxRef: MutableRefObject<AudioContext | null>;
  rtStreamRef: MutableRefObject<MediaStream | null>;
  rtWsRef: MutableRefObject<WebSocket | null>;
  rtDrainingWsRef?: MutableRefObject<WebSocket | null>;
  rtAccumulatedRef: MutableRefObject<string>;
  rtStopWaiterRef: MutableRefObject<(() => void) | null>;
  rtStopTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  setRecording: (v: boolean) => void;
  setAudioLevel: (v: number) => void;
}

/**
 * Stops whichever transport is active. `recording` and the audio level store update
 * synchronously; the returned promise resolves once trailing finalization settles.
 */
export function stopVoiceInput(deps: StopDeps): Promise<void> {
  const {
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
    setStarting,
    setFinalizing,
    setReconnecting,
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
    setTranscribing,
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
    setRecording,
    setAudioLevel,
  } = deps;

  if (stoppingRef.current && stopPromiseRef.current) {
    if (!discardedRef.current) return stopPromiseRef.current;
    if (rtcFinalizeTimerRef.current) {
      clearTimeout(rtcFinalizeTimerRef.current);
      rtcFinalizeTimerRef.current = null;
    }
    if (rtcDrainingDcRef) rtcDrainingDcRef.current = null;
    if (rtcFinalizeWaiterRef.current) {
      const w = rtcFinalizeWaiterRef.current;
      rtcFinalizeWaiterRef.current = null;
      w();
    }
    if (rtStopTimerRef.current) {
      clearTimeout(rtStopTimerRef.current);
      rtStopTimerRef.current = null;
    }
    if (rtDrainingWsRef) rtDrainingWsRef.current = null;
    if (rtStopWaiterRef.current) {
      const w = rtStopWaiterRef.current;
      rtStopWaiterRef.current = null;
      w();
    }
    if (batchCancelRef.current) {
      batchCancelRef.current();
      batchCancelRef.current = null;
    }
    if (batchAbortRef.current) {
      batchAbortRef.current.abort();
      batchAbortRef.current = null;
    }
    if (batchStopWaiterRef.current) {
      const w = batchStopWaiterRef.current;
      batchStopWaiterRef.current = null;
      w();
    }
    rtcAccumulatedRef.current = "";
    rtAccumulatedRef.current = "";
    setTranscribing(false);
    setFinalizing(false);
    return Promise.resolve();
  }

  const stopToken = ++startTokenRef.current;
  stoppingRef.current = true;
  rtcActiveRef.current = false;
  rtActiveRef.current = false;
  setStarting(false);

  if (noActivityTimerRef.current) {
    clearTimeout(noActivityTimerRef.current);
    noActivityTimerRef.current = null;
  }
  if (rtHeartbeatRef.current) {
    clearInterval(rtHeartbeatRef.current);
    rtHeartbeatRef.current = null;
  }
  if (rtLivenessTimerRef?.current) {
    clearTimeout(rtLivenessTimerRef.current);
    rtLivenessTimerRef.current = null;
  }
  if (rtReconnectTimerRef.current) {
    clearTimeout(rtReconnectTimerRef.current);
    rtReconnectTimerRef.current = null;
  }
  rtReconnectAttemptsRef.current = 0;
  if (rtcReconnectTimerRef.current) {
    clearTimeout(rtcReconnectTimerRef.current);
    rtcReconnectTimerRef.current = null;
  }
  rtcReconnectAttemptsRef.current = 0;
  if (rtcFinalizeTimerRef.current) {
    clearTimeout(rtcFinalizeTimerRef.current);
    rtcFinalizeTimerRef.current = null;
  }
  if (rtcDrainingDcRef) rtcDrainingDcRef.current = null;
  if (rtcFinalizeWaiterRef.current) {
    const prevWaiter = rtcFinalizeWaiterRef.current;
    rtcFinalizeWaiterRef.current = null;
    prevWaiter();
  }
  if (rtStopTimerRef.current) {
    clearTimeout(rtStopTimerRef.current);
    rtStopTimerRef.current = null;
  }
  if (rtDrainingWsRef) rtDrainingWsRef.current = null;
  if (rtStopWaiterRef.current) {
    const prevWsWaiter = rtStopWaiterRef.current;
    rtStopWaiterRef.current = null;
    prevWsWaiter();
  }
  if (rtcCommitIntervalRef.current) {
    clearInterval(rtcCommitIntervalRef.current);
    rtcCommitIntervalRef.current = null;
  }
  setReconnecting(false);

  if (rafRef.current) {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }
  if (silenceTimerRef.current) {
    clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
  }
  if (rtSilenceTimerRef.current) {
    clearTimeout(rtSilenceTimerRef.current);
    rtSilenceTimerRef.current = null;
  }

  const waiters: Promise<void>[] = [];

  // ── WebRTC path ──
  const dc = rtcDcRef.current;
  const pc = rtcPcRef.current;
  const rtcStream = rtcStreamRef.current;
  const rtcAudioCtx = rtcAudioCtxRef.current;
  rtcDcRef.current = null;
  rtcPcRef.current = null;
  rtcStreamRef.current = null;
  rtcAudioCtxRef.current = null;

  for (const track of rtcStream?.getTracks() ?? []) track.stop();
  rtcAudioCtx?.close().catch(() => undefined);

  const flushAndCloseWebRTC = () => {
    if (dc && rtcDrainingDcRef?.current === dc) {
      rtcDrainingDcRef.current = null;
    }
    if (dc) {
      dc.onmessage = null;
      dc.onclose = null;
      dc.onopen = null;
    }
    if (pc) {
      pc.onconnectionstatechange = null;
    }
    try {
      dc?.close();
    } catch {
      /* ignore close errors */
    }
    try {
      pc?.close();
    } catch {
      /* ignore close errors */
    }
    const flushBuffered = rtcFlushBufferedRef?.current;
    if (rtcFlushBufferedRef) rtcFlushBufferedRef.current = null;
    if (!discardedRef.current) {
      if (flushBuffered) {
        flushBuffered();
      } else if (rtcAccumulatedRef.current.trim()) {
        stableOnTranscript(rtcAccumulatedRef.current.trim());
        stableOnPartial("");
      }
    }
    rtcAccumulatedRef.current = "";
  };

  if (dc || pc) {
    if (discardedRef.current || dc?.readyState !== "open") {
      flushAndCloseWebRTC();
    } else {
      try {
        dc.send(JSON.stringify({ type: "input_audio_buffer.commit" }));
        rtcCommitCountRef.current += 1;
        rtcFinalizeExpectedCountRef.current = rtcCommitCountRef.current;
      } catch {
        /* channel closing */
      }
      if (rtcDrainingDcRef) rtcDrainingDcRef.current = dc;
      waiters.push(
        new Promise((resolve) => {
          let settled = false;
          const finalize = () => {
            if (settled) return;
            settled = true;
            if (rtcFinalizeTimerRef.current === timerId) {
              clearTimeout(timerId);
              rtcFinalizeTimerRef.current = null;
            }
            if (rtcFinalizeWaiterRef.current === finalize) {
              rtcFinalizeWaiterRef.current = null;
            }
            flushAndCloseWebRTC();
            resolve();
          };
          rtcFinalizeWaiterRef.current = finalize;
          const timerId = setTimeout(finalize, WEBRTC_FINALIZE_TIMEOUT_MS);
          rtcFinalizeTimerRef.current = timerId;
        }),
      );
    }
  } else if (rtcAccumulatedRef.current.trim() || discardedRef.current) {
    flushAndCloseWebRTC();
  }

  if (audioCtxRef.current) {
    audioCtxRef.current.close().catch(() => undefined);
    audioCtxRef.current = null;
  }

  // ── Batch path ──
  if (discardedRef.current) {
    batchCancelRef.current?.();
    batchCancelRef.current = null;
    if (batchAbortRef.current) {
      batchAbortRef.current.abort();
      batchAbortRef.current = null;
    }
  }
  if (mediaRecorderRef.current?.state === "recording") {
    if (discardedRef.current) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        /* ignore stop errors */
      }
      if (batchStopWaiterRef.current) {
        const w = batchStopWaiterRef.current;
        batchStopWaiterRef.current = null;
        w();
      }
      setTranscribing(false);
    } else {
      setTranscribing(true);
      waiters.push(
        new Promise((resolve) => {
          batchStopWaiterRef.current = resolve;
        }),
      );
      mediaRecorderRef.current.stop();
    }
  } else if (discardedRef.current && batchStopWaiterRef.current) {
    const w = batchStopWaiterRef.current;
    batchStopWaiterRef.current = null;
    w();
    setTranscribing(false);
  }
  mediaRecorderRef.current = null;

  // ── WebSocket realtime path ──
  if (rtScriptProcessorRef.current) {
    rtScriptProcessorRef.current.onaudioprocess = null;
    try {
      rtScriptProcessorRef.current.disconnect();
    } catch {
      /* ignore disconnect errors */
    }
    rtScriptProcessorRef.current = null;
  }
  if (rtSourceRef.current) {
    try {
      rtSourceRef.current.disconnect();
    } catch {
      /* ignore disconnect errors */
    }
    rtSourceRef.current = null;
  }
  if (rtAudioCtxRef.current) {
    rtAudioCtxRef.current.close().catch(() => undefined);
    rtAudioCtxRef.current = null;
  }
  if (rtStreamRef.current) {
    for (const track of rtStreamRef.current.getTracks()) track.stop();
    rtStreamRef.current = null;
  }

  const ws = rtWsRef.current;
  if (ws) {
    rtWsRef.current = null;
    const detachAndCloseWs = () => {
      if (rtDrainingWsRef?.current === ws) {
        rtDrainingWsRef.current = null;
      }
      ws.onmessage = null;
      ws.onclose = null;
      ws.onerror = null;
      ws.onopen = null;
      try {
        ws.close();
      } catch {
        /* ignore close errors */
      }
    };
    if (discardedRef.current || ws.readyState !== WebSocket.OPEN) {
      detachAndCloseWs();
      if (!discardedRef.current && rtAccumulatedRef.current.trim()) {
        stableOnTranscript(rtAccumulatedRef.current.trim());
        stableOnPartial("");
      }
      rtAccumulatedRef.current = "";
    } else {
      try {
        ws.send(JSON.stringify({ type: "stop" }));
      } catch {
        /* socket closing */
      }
      if (rtDrainingWsRef) rtDrainingWsRef.current = ws;
      waiters.push(
        new Promise((resolve) => {
          let settled = false;
          const finalize = () => {
            if (settled) return;
            settled = true;
            if (rtStopTimerRef.current === timerId) {
              clearTimeout(timerId);
              rtStopTimerRef.current = null;
            }
            if (rtStopWaiterRef.current === finalize) {
              rtStopWaiterRef.current = null;
            }
            detachAndCloseWs();
            if (!discardedRef.current && rtAccumulatedRef.current.trim()) {
              stableOnTranscript(rtAccumulatedRef.current.trim());
              stableOnPartial("");
            }
            rtAccumulatedRef.current = "";
            resolve();
          };
          rtStopWaiterRef.current = finalize;
          const timerId = setTimeout(finalize, WS_FINALIZE_TIMEOUT_MS);
          rtStopTimerRef.current = timerId;
        }),
      );
    }
  } else if (rtAccumulatedRef.current.trim() || discardedRef.current) {
    if (!discardedRef.current) {
      stableOnTranscript(rtAccumulatedRef.current.trim());
      stableOnPartial("");
    }
    rtAccumulatedRef.current = "";
  }

  setRecording(false);
  setAudioLevel(0);
  const isFinalizing = waiters.length > 0;
  if (isFinalizing) setFinalizing(true);

  const p = (waiters.length ? Promise.all(waiters).then(() => undefined) : Promise.resolve()).finally(() => {
    if (startTokenRef.current === stopToken) {
      stoppingRef.current = false;
      stopPromiseRef.current = null;
      if (isFinalizing) setFinalizing(false);
    }
  });
  stopPromiseRef.current = p;
  return p;
}
