import type { MutableRefObject } from "react";
import type { Translate } from "../../i18n/messages";
import { describeMicError, type VoiceEndpoints } from "./voiceConfig";

const MAX_BATCH_BYTES = 24 * 1024 * 1024; // under Azure Whisper's 25 MB upload limit

export interface BatchDeps {
  mediaRecorderRef: MutableRefObject<MediaRecorder | null>;
  audioCtxRef: MutableRefObject<AudioContext | null>;
  silenceTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  rafRef: MutableRefObject<number | null>;
  noActivityTimerRef: MutableRefObject<ReturnType<typeof setTimeout> | null>;
  batchStopWaiterRef: MutableRefObject<(() => void) | null>;
  batchAbortRef: MutableRefObject<AbortController | null>;
  batchCancelRef: MutableRefObject<(() => void) | null>;
  discardedRef: MutableRefObject<boolean>;
  setError: (e: string | null) => void;
  setStarting: (v: boolean) => void;
  setTranscribing: (v: boolean) => void;
  setAudioLevel: (v: number) => void;
  setRecording: (v: boolean) => void;
  resetNoActivityTimer: () => void;
  onTranscript: (text: string) => void;
  langRef: MutableRefObject<string | undefined>;
  disableAutoStop: boolean | undefined;
  silenceDurationMs: number;
  silenceThreshold: number;
  endpoints?: VoiceEndpoints;
  t: Translate;
  stop: () => void;
  isStale: () => boolean;
  isUnmounted: () => boolean;
}

/** Starts batch record-then-upload dictation using `MediaRecorder`. */
export async function startBatch(deps: BatchDeps): Promise<void> {
  const {
    mediaRecorderRef,
    audioCtxRef,
    silenceTimerRef,
    rafRef,
    noActivityTimerRef,
    batchStopWaiterRef,
    batchAbortRef,
    batchCancelRef,
    discardedRef,
    setError,
    setStarting,
    setTranscribing,
    setAudioLevel,
    setRecording,
    resetNoActivityTimer,
    onTranscript,
    langRef,
    disableAutoStop,
    silenceDurationMs,
    silenceThreshold,
    endpoints,
    t,
    stop,
    isStale,
    isUnmounted,
  } = deps;
  let stream: MediaStream | null = null;
  let ctx: AudioContext | null = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (isStale() || isUnmounted()) {
      for (const tr of stream.getTracks()) tr.stop();
      return;
    }
    const candidates = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/mpeg"];
    const mimeType = candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? "";
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    let totalBytes = 0;

    const capturedStream = stream;
    let recorderCancelled = false;
    const cancelRecorder = () => {
      if (recorderCancelled) return;
      recorderCancelled = true;
      chunks.length = 0;
      recorder.ondataavailable = null;
      recorder.onstop = null;
      for (const tr of capturedStream.getTracks()) tr.stop();
    };
    batchCancelRef.current = cancelRecorder;

    recorder.ondataavailable = (e) => {
      if (recorderCancelled) return;
      if (e.data.size > 0) {
        chunks.push(e.data);
        totalBytes += e.data.size;
        if (totalBytes >= MAX_BATCH_BYTES) stop();
      }
    };

    recorder.onstop = async () => {
      for (const tr of capturedStream.getTracks()) tr.stop();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (noActivityTimerRef.current) {
        clearTimeout(noActivityTimerRef.current);
        noActivityTimerRef.current = null;
      }
      if (audioCtxRef.current === ctx) {
        audioCtxRef.current = null;
      }
      ctx?.close().catch(() => undefined);
      if (mediaRecorderRef.current === recorder) {
        mediaRecorderRef.current = null;
      }
      if (!isUnmounted()) {
        setRecording(false);
        setAudioLevel(0);
      }
      if (recorderCancelled) {
        if (batchCancelRef.current === cancelRecorder) {
          batchCancelRef.current = null;
        }
        return;
      }
      if (chunks.length === 0 || discardedRef.current || isUnmounted()) {
        if (batchCancelRef.current === cancelRecorder) {
          batchCancelRef.current = null;
        }
        if (!isUnmounted()) setTranscribing(false);
        batchStopWaiterRef.current?.();
        batchStopWaiterRef.current = null;
        return;
      }
      if (batchAbortRef.current) batchAbortRef.current.abort();
      const abortController = new AbortController();
      batchAbortRef.current = abortController;
      setTranscribing(true);
      const isCancelled = () =>
        recorderCancelled || abortController.signal.aborted || discardedRef.current || isUnmounted();
      try {
        const effectiveMime = mimeType || recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: effectiveMime });
        const ext = effectiveMime.includes("ogg")
          ? "ogg"
          : effectiveMime.includes("mp4")
            ? "mp4"
            : effectiveMime.includes("mpeg")
              ? "mp3"
              : "webm";
        const form = new FormData();
        form.append("audio", blob, `audio.${ext}`);
        const rawLang = langRef.current;
        const lang = rawLang ? rawLang.split("-")[0] : undefined;

        let payload: { text?: unknown };
        if (endpoints?.transcribe) {
          payload = await endpoints.transcribe(form, { language: lang, signal: abortController.signal });
          if (isCancelled()) return;
        } else {
          const base = endpoints?.transcribeUrl ?? "/api/voice/transcribe";
          const url = lang
            ? `${base}${base.includes("?") ? "&" : "?"}language=${encodeURIComponent(lang)}`
            : base;
          const res = await fetch(url, {
            method: "POST",
            body: form,
            signal: abortController.signal,
          });
          if (isCancelled()) return;
          if (!res.ok) {
            await res.text().catch(() => "");
            if (isCancelled()) return;
            setError(t("voice.transcriptionFailed", { status: res.status }));
            return;
          }
          payload = (await res.json()) as { text?: unknown };
          if (isCancelled()) return;
        }

        if (typeof payload?.text === "string") {
          const trimmed = payload.text.trim();
          if (trimmed) onTranscript(trimmed);
        } else {
          setError(t("voice.transcriptionFailed", { status: 502 }));
        }
      } catch (e) {
        if ((e as Error).name !== "AbortError" && !recorderCancelled && !discardedRef.current && !isUnmounted()) {
          setError(t("voice.networkError", { detail: (e as Error).message }));
        }
      } finally {
        if (batchCancelRef.current === cancelRecorder) {
          batchCancelRef.current = null;
        }
        if (batchAbortRef.current === abortController) {
          batchAbortRef.current = null;
          if (!isUnmounted()) setTranscribing(false);
          batchStopWaiterRef.current?.();
          batchStopWaiterRef.current = null;
        }
      }
    };

    ctx = new AudioContext();
    audioCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const buf = new Uint8Array(analyser.frequencyBinCount);

    let hasSpokeOnce = false;

    resetNoActivityTimer();
    recorder.start(100);

    const tick = () => {
      analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) {
        const n = (v - 128) / 128;
        sum += n * n;
      }
      const rms = Math.sqrt(sum / buf.length) * 100;
      setAudioLevel(Math.min(1, rms / 40));

      if (rms > silenceThreshold) {
        if (!hasSpokeOnce && noActivityTimerRef.current) {
          clearTimeout(noActivityTimerRef.current);
          noActivityTimerRef.current = null;
        }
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

    if (isStale() || isUnmounted()) {
      cancelRecorder();
      if (batchCancelRef.current === cancelRecorder) {
        batchCancelRef.current = null;
      }
      ctx.close().catch(() => undefined);
      if (audioCtxRef.current === ctx) audioCtxRef.current = null;
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
    mediaRecorderRef.current = recorder;
    setStarting(false);
    setRecording(true);
  } catch (e) {
    if (ctx) {
      ctx.close().catch(() => undefined);
      if (audioCtxRef.current === ctx) audioCtxRef.current = null;
    }
    if (stream) {
      for (const tr of stream.getTracks()) tr.stop();
    }
    if (!isStale() && !isUnmounted()) {
      setStarting(false);
      setError(describeMicError(e, t));
    }
  }
}
