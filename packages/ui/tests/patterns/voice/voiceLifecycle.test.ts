import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createAudioLevelStore,
  getVoiceConfig,
  resetVoiceConfigCache,
  useVoiceDelayPref,
  useVoiceInput,
  voiceModelLabel,
} from "../../../src";
import { getI18n } from "../../../src/i18n/locale";
import { startBatch, type BatchDeps } from "../../../src/patterns/voice/voiceInputBatch";
import { stopVoiceInput, type StopDeps } from "../../../src/patterns/voice/voiceInputStop";
import { startWebRTC, type WebRTCDeps } from "../../../src/patterns/voice/voiceInputWebRTC";

function makeRef<T>(value: T): { current: T } {
  return { current: value };
}

class AsyncMockRecorder {
  static instances: AsyncMockRecorder[] = [];
  static isTypeSupported = () => true;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  stopCalled = false;

  constructor(_stream: MediaStream, _opts?: unknown) {
    AsyncMockRecorder.instances.push(this);
  }
  start() {
    this.state = "recording";
  }
  stop() {
    this.state = "inactive";
    this.stopCalled = true;
  }
  emitData(blob: Blob) {
    this.ondataavailable?.({ data: blob });
  }
  emitStop() {
    this.onstop?.();
  }
}

describe("Voice Kit lifecycle & helpers", () => {
  afterEach(() => {
    resetVoiceConfigCache();
  });

  it("createAudioLevelStore deduplicates identical levels and supports unsubscribe", () => {
    const store = createAudioLevelStore();
    const seen: number[] = [];
    const unsub = store.subscribe((v) => seen.push(v));
    store.set(0.4);
    store.set(0.4);
    store.set(0.75);
    unsub();
    store.set(0.9);
    expect(seen).toEqual([0.4, 0.75]);
    expect(store.get()).toBe(0.9);
  });

  it("useVoiceDelayPref falls back to default when stored value is invalid", () => {
    window.localStorage.setItem("bms.voice.delay.test", "invalid-tier");
    const { result } = renderHook(() => useVoiceDelayPref("bms.voice.delay.test"));
    expect(result.current[0]).toBe("high");
    act(() => result.current[1]("xhigh"));
    expect(result.current[0]).toBe("xhigh");
    expect(window.localStorage.getItem("bms.voice.delay.test")).toBe("xhigh");
  });

  it("voiceModelLabel formats deployment + transport and retries config after failed fetch", async () => {
    expect(
      voiceModelLabel({ realtime: true, webrtc: true, webrtcModel: "gpt-realtime-whisper" }, "webrtc"),
    ).toBe("gpt-realtime-whisper · WebRTC");
    expect(voiceModelLabel({ realtime: false, webrtc: false }, "batch")).toBeNull();

    const origFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = (async () => {
      calls += 1;
      if (calls === 1) throw new Error("network down");
      return new Response(JSON.stringify({ realtime: true, webrtc: true, webrtcModel: "m1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch;
    try {
      const first = await getVoiceConfig({ configUrl: "/api/custom/voice/config" });
      expect(first).toEqual({ realtime: false, webrtc: false });
      const second = await getVoiceConfig({ configUrl: "/api/custom/voice/config" });
      expect(second.webrtc).toBe(true);
      expect(calls).toBe(2);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("Done -> Cancel during active WebRTC drain aborts immediately and clears accumulated text", async () => {
    let dcClosed = false;
    let tracksStopped = 0;
    const fakeStream = {
      getTracks: () => [
        {
          stop: () => {
            tracksStopped += 1;
          },
        },
      ],
    } as unknown as MediaStream;
    const fakeDc = {
      readyState: "open",
      send: () => {},
      close: () => {
        dcClosed = true;
      },
      onmessage: () => {},
      onclose: () => {},
      onopen: () => {},
    } as unknown as RTCDataChannel;
    const fakePc = { close: () => {}, onconnectionstatechange: () => {} } as unknown as RTCPeerConnection;

    const transcripts: string[] = [];
    let finalizing = false;
    const discardedRef = makeRef(false);
    const deps: StopDeps = {
      stoppingRef: makeRef(false),
      stopPromiseRef: makeRef(null),
      startTokenRef: makeRef(1),
      rtcActiveRef: makeRef(true),
      rtActiveRef: makeRef(false),
      noActivityTimerRef: makeRef(null),
      rtHeartbeatRef: makeRef(null),
      rtReconnectTimerRef: makeRef(null),
      rtReconnectAttemptsRef: makeRef(0),
      rtcReconnectTimerRef: makeRef(null),
      rtcReconnectAttemptsRef: makeRef(0),
      rtcFinalizeWaiterRef: makeRef(null),
      rtcFinalizeTimerRef: makeRef(null),
      rtcCommitIntervalRef: makeRef(null),
      setStarting: () => {},
      setFinalizing: (v) => {
        finalizing = v;
      },
      setReconnecting: () => {},
      rafRef: makeRef(null),
      silenceTimerRef: makeRef(null),
      rtSilenceTimerRef: makeRef(null),
      rtcDcRef: makeRef(fakeDc),
      rtcPcRef: makeRef(fakePc),
      rtcStreamRef: makeRef(fakeStream),
      rtcAudioCtxRef: makeRef(null),
      discardedRef,
      rtcAccumulatedRef: makeRef("Should be discarded"),
      stableOnTranscript: (t) => transcripts.push(t),
      stableOnPartial: () => {},
      rtcCommitCountRef: makeRef(0),
      rtcFinalizeExpectedCountRef: makeRef(0),
      audioCtxRef: makeRef(null),
      mediaRecorderRef: makeRef(null),
      batchAbortRef: makeRef(null),
      batchCancelRef: makeRef(null),
      setTranscribing: () => {},
      batchStopWaiterRef: makeRef(null),
      rtScriptProcessorRef: makeRef(null),
      rtSourceRef: makeRef(null),
      rtAudioCtxRef: makeRef(null),
      rtStreamRef: makeRef(null),
      rtWsRef: makeRef(null),
      rtAccumulatedRef: makeRef(""),
      rtStopWaiterRef: makeRef(null),
      rtStopTimerRef: makeRef(null),
      setRecording: () => {},
      setAudioLevel: () => {},
    };

    const stopPromise = stopVoiceInput(deps);
    expect(tracksStopped).toBe(1);
    expect(finalizing).toBe(true);
    expect(dcClosed).toBe(false);

    discardedRef.current = true;
    await stopVoiceInput(deps);
    await stopPromise;

    expect(dcClosed).toBe(true);
    expect(finalizing).toBe(false);
    expect(transcripts).toEqual([]);
  });

  it("Cancel A -> Start B drops A's delayed ondataavailable/onstop and only uploads B", async () => {
    AsyncMockRecorder.instances = [];
    const tracksA = { count: 0 };
    const tracksB = { count: 0 };
    let idx = 0;

    const origNav = globalThis.navigator;
    const origRec = globalThis.MediaRecorder;
    const origCtx = globalThis.AudioContext;
    const origRaf = globalThis.requestAnimationFrame;
    const origCancelRaf = globalThis.cancelAnimationFrame;

    const uploads: string[] = [];
    const transcripts: string[] = [];
    const { t } = getI18n("en", false);

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: () => {
            idx += 1;
            const c = idx === 1 ? tracksA : tracksB;
            return Promise.resolve({
              getTracks: () => [{ stop: () => { c.count += 1; } }],
            } as unknown as MediaStream);
          },
        },
      },
    });
    Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: AsyncMockRecorder });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        createMediaStreamSource = () => ({ connect: () => {} });
        createAnalyser = () => ({ fftSize: 256, frequencyBinCount: 64, getByteTimeDomainData: () => {} });
        close = () => Promise.resolve();
      },
    });
    Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: () => 1 });
    Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: () => {} });

    try {
      let token = 1;
      const discardedRef = makeRef(false);
      const batchAbortRef = makeRef<AbortController | null>(null);
      const batchCancelRef = makeRef<(() => void) | null>(null);
      const mediaRecorderRef = makeRef<MediaRecorder | null>(null);
      const audioCtxRef = makeRef<AudioContext | null>(null);
      const silenceTimerRef = makeRef<ReturnType<typeof setTimeout> | null>(null);
      const rafRef = makeRef<number | null>(null);
      const noActivityTimerRef = makeRef<ReturnType<typeof setTimeout> | null>(null);
      const batchStopWaiterRef = makeRef<(() => void) | null>(null);
      const langRef = makeRef<string | undefined>("en");

      const makeBatchDeps = (expected: number): BatchDeps => ({
        mediaRecorderRef,
        audioCtxRef,
        silenceTimerRef,
        rafRef,
        noActivityTimerRef,
        batchStopWaiterRef,
        batchAbortRef,
        batchCancelRef,
        discardedRef,
        setError: () => {},
        setStarting: () => {},
        setTranscribing: () => {},
        setAudioLevel: () => {},
        setRecording: () => {},
        resetNoActivityTimer: () => {},
        onTranscript: (txt) => transcripts.push(txt),
        langRef,
        disableAutoStop: false,
        silenceDurationMs: 2500,
        silenceThreshold: 15,
        endpoints: {
          transcribe: async (_form, opts) => {
            uploads.push(opts.language ?? "");
            return { text: "Fresh B" };
          },
        },
        t,
        stop: () => {},
        isStale: () => token !== expected,
        isUnmounted: () => false,
      });

      const makeStopDeps = (): StopDeps => ({
        stoppingRef: makeRef(false),
        stopPromiseRef: makeRef(null),
        startTokenRef: { current: token },
        rtcActiveRef: makeRef(false),
        rtActiveRef: makeRef(false),
        noActivityTimerRef,
        rtHeartbeatRef: makeRef(null),
        rtReconnectTimerRef: makeRef(null),
        rtReconnectAttemptsRef: makeRef(0),
        rtcReconnectTimerRef: makeRef(null),
        rtcReconnectAttemptsRef: makeRef(0),
        rtcFinalizeWaiterRef: makeRef(null),
        rtcFinalizeTimerRef: makeRef(null),
        rtcCommitIntervalRef: makeRef(null),
        setStarting: () => {},
        setFinalizing: () => {},
        setReconnecting: () => {},
        rafRef,
        silenceTimerRef,
        rtSilenceTimerRef: makeRef(null),
        rtcDcRef: makeRef(null),
        rtcPcRef: makeRef(null),
        rtcStreamRef: makeRef(null),
        rtcAudioCtxRef: makeRef(null),
        discardedRef,
        rtcAccumulatedRef: makeRef(""),
        stableOnTranscript: (txt) => transcripts.push(txt),
        stableOnPartial: () => {},
        rtcCommitCountRef: makeRef(0),
        rtcFinalizeExpectedCountRef: makeRef(0),
        audioCtxRef,
        mediaRecorderRef,
        batchAbortRef,
        batchCancelRef,
        setTranscribing: () => {},
        batchStopWaiterRef,
        rtScriptProcessorRef: makeRef(null),
        rtSourceRef: makeRef(null),
        rtAudioCtxRef: makeRef(null),
        rtStreamRef: makeRef(null),
        rtWsRef: makeRef(null),
        rtAccumulatedRef: makeRef(""),
        rtStopWaiterRef: makeRef(null),
        rtStopTimerRef: makeRef(null),
        setRecording: () => {},
        setAudioLevel: () => {},
      });

      await startBatch(makeBatchDeps(token));
      const recA = AsyncMockRecorder.instances[0]!;
      recA.emitData(new Blob(["secret-a"], { type: "audio/webm" }));

      discardedRef.current = true;
      await stopVoiceInput(makeStopDeps());
      expect(tracksA.count).toBeGreaterThanOrEqual(1);
      expect(recA.stopCalled).toBe(true);

      token = 2;
      discardedRef.current = false;
      await startBatch(makeBatchDeps(token));
      const recB = AsyncMockRecorder.instances[1]!;

      recA.emitData(new Blob(["late-a"], { type: "audio/webm" }));
      recA.emitStop();
      await Promise.resolve();
      expect(uploads).toHaveLength(0);
      expect(transcripts).toEqual([]);

      recB.emitData(new Blob(["fresh-b"], { type: "audio/webm" }));
      const p = stopVoiceInput(makeStopDeps());
      recB.emitStop();
      await p;

      expect(uploads).toEqual(["en"]);
      expect(transcripts).toEqual(["Fresh B"]);
      expect(tracksB.count).toBeGreaterThanOrEqual(1);
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: origRec });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origCtx });
      Object.defineProperty(globalThis, "requestAnimationFrame", { configurable: true, value: origRaf });
      Object.defineProperty(globalThis, "cancelAnimationFrame", { configurable: true, value: origCancelRaf });
    }
  });

  it("delivers overlapping WebRTC completed transcriptions in strict commit order (P1-4)", async () => {
    const origNav = globalThis.navigator;
    const origPc = globalThis.RTCPeerConnection;

    let capturedDc: { onopen?: () => void; onmessage?: (ev: { data: string }) => void; readyState: string; send: () => void; close: () => void } | null = null;

    class MockPc {
      connectionState = "connected";
      onconnectionstatechange: (() => void) | null = null;
      addTrack = () => {};
      createDataChannel = () => {
        capturedDc = { readyState: "open", send: () => {}, close: () => {} };
        return capturedDc as unknown as RTCDataChannel;
      };
      createOffer = async () => ({ type: "offer" as const, sdp: "v=0" });
      setLocalDescription = async () => {};
      setRemoteDescription = async () => {};
      close = () => {};
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => {} }], getAudioTracks: () => [{}] }) } },
    });
    Object.defineProperty(globalThis, "RTCPeerConnection", { configurable: true, value: MockPc });

    try {
      const transcripts: string[] = [];
      const { t } = getI18n("en", false);
      const rtcDeps: WebRTCDeps = {
        rtcStreamRef: makeRef(null),
        rtcPcRef: makeRef(null),
        rtcDcRef: makeRef(null),
        rtcDrainingDcRef: makeRef(null),
        rtcFlushBufferedRef: makeRef(null),
        rtcAudioCtxRef: makeRef(null),
        rtcAccumulatedRef: makeRef(""),
        rtcActiveRef: makeRef(true),
        rtcReconnectAttemptsRef: makeRef(0),
        rtcReconnectTimerRef: makeRef(null),
        rtcFinalizeWaiterRef: makeRef(null),
        rtcCommitCountRef: makeRef(0),
        rtcCompletedCountRef: makeRef(0),
        rtcFinalizeExpectedCountRef: makeRef(0),
        rtcCommitIntervalRef: makeRef(null),
        silenceTimerRef: makeRef(null),
        rafRef: makeRef(null),
        langRef: makeRef("en"),
        delayRef: makeRef("high"),
        setError: () => {},
        setStarting: () => {},
        setReconnecting: () => {},
        setAudioLevel: () => {},
        setRecording: () => {},
        onTranscript: (txt) => transcripts.push(txt),
        onPartial: () => {},
        disableAutoStop: true,
        silenceDurationMs: 10_000,
        silenceThreshold: 15,
        endpoints: {
          fetchConfig: async () => ({ realtime: false, webrtc: true }),
          connectWebRTC: async () => ({ answer_sdp: "v=0" }),
        },
        t,
        resetNoActivityTimer: () => {},
        markProgress: () => {},
        stop: async () => {},
        stopForFallback: async () => {},
        canFallback: () => false,
        isStale: () => false,
        isUnmounted: () => false,
        fallbackToRealtime: async () => {},
      };

      await startWebRTC(rtcDeps);
      expect(capturedDc).not.toBeNull();
      capturedDc!.onmessage?.({
        data: JSON.stringify({ type: "input_audio_buffer.committed", item_id: "item-1" }),
      });
      capturedDc!.onmessage?.({
        data: JSON.stringify({ type: "input_audio_buffer.committed", item_id: "item-2" }),
      });

      // Item 2 completes BEFORE Item 1
      capturedDc!.onmessage?.({
        data: JSON.stringify({
          type: "conversation.item.input_audio_transcription.completed",
          item_id: "item-2",
          transcript: "second chunk",
        }),
      });
      expect(transcripts).toEqual([]);

      // Now Item 1 completes -> both flush in chronological order!
      capturedDc!.onmessage?.({
        data: JSON.stringify({
          type: "conversation.item.input_audio_transcription.completed",
          item_id: "item-1",
          transcript: "first chunk",
        }),
      });
      expect(transcripts).toEqual(["first chunk", "second chunk"]);
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "RTCPeerConnection", { configurable: true, value: origPc });
    }
  });

  it("WebRTC giveUp -> Cancel mid-drain never launches WS fallback, and WS restart isolates streams/callbacks (P1-1, P1-2, P1-3)", async () => {
    const origNav = globalThis.navigator;
    const origPc = globalThis.RTCPeerConnection;
    const origWs = globalThis.WebSocket;
    const origCtx = globalThis.AudioContext;

    const streamTracks: Array<{ stopped: boolean }> = [];
    const createdSockets: Array<{
      url: string;
      readyState: number;
      onopen: (() => void) | null;
      onmessage: ((e: { data: string }) => void) | null;
      onclose: (() => void) | null;
      onerror: (() => void) | null;
      send: (d: unknown) => void;
      close: () => void;
    }> = [];

    class MockPc {
      connectionState = "connected";
      onconnectionstatechange: (() => void) | null = null;
      addTrack = () => {};
      createDataChannel = () => {
        const dc = {
          readyState: "open",
          send: () => {},
          close: () => {},
          onopen: null as (() => void) | null,
          onmessage: null as ((e: { data: string }) => void) | null,
          onclose: null as (() => void) | null,
        };
        (MockPc as unknown as { lastDc?: typeof dc }).lastDc = dc;
        return dc as unknown as RTCDataChannel;
      };
      createOffer = async () => ({ type: "offer" as const, sdp: "v=0" });
      setLocalDescription = async () => {};
      setRemoteDescription = async () => {};
      close = () => {};
    }

    class MockWs {
      static OPEN = 1;
      static CLOSED = 3;
      url: string;
      readyState = 0;
      bufferedAmount = 0;
      binaryType = "arraybuffer";
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        this.url = url;
        createdSockets.push(this);
      }
      send = () => {};
      close = () => {
        this.readyState = 3;
        this.onclose?.();
      };
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => {
            const tracker = { stopped: false };
            streamTracks.push(tracker);
            return {
              getTracks: () => [
                {
                  stop: () => {
                    tracker.stopped = true;
                  },
                },
              ],
              getAudioTracks: () => [{}],
            } as unknown as MediaStream;
          },
        },
      },
    });
    Object.defineProperty(globalThis, "RTCPeerConnection", { configurable: true, value: MockPc });
    Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: MockWs });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        sampleRate = 48_000;
        createMediaStreamSource = () => ({ connect: () => {}, disconnect: () => {} });
        createScriptProcessor = () => ({ connect: () => {}, disconnect: () => {}, onaudioprocess: null });
        createAnalyser = () => ({ fftSize: 256, frequencyBinCount: 64, getByteTimeDomainData: () => {} });
        destination = {};
        close = () => Promise.resolve();
      },
    });

    try {
      const transcripts: string[] = [];
      let webrtcEnabled = true;

      const { result } = renderHook(() =>
        useVoiceInput({
          onTranscript: (txt) => transcripts.push(txt),
          endpoints: {
            fetchConfig: async () => ({ realtime: true, webrtc: webrtcEnabled, wsModel: "ws-1", webrtcModel: "rtc-1" }),
            connectWebRTC: async () => ({ answer_sdp: "v=0" }),
          },
        }),
      );

      // P1-1: Start WebRTC, trigger dc.onclose -> giveUp starts draining, user immediately calls discard()
      await act(async () => {
        await result.current.start();
      });
      const dc = (MockPc as unknown as { lastDc?: { onclose?: (() => void) | null } }).lastDc;
      act(() => {
        dc?.onclose?.();
        result.current.discard();
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(createdSockets).toHaveLength(0);

      // P1-2 & P1-3: Start WS session A -> fail initial connect into reconnecting -> restart B -> detached A cannot leak or pollute B
      webrtcEnabled = false;
      await act(async () => {
        await result.current.start();
      });
      expect(createdSockets).toHaveLength(1);
      const wsA = createdSockets[0]!;
      act(() => {
        wsA.close();
      });
      expect(result.current.reconnecting).toBe(true);
      const savedOnMessageA = wsA.onmessage;

      await act(async () => {
        await result.current.start();
      });
      expect(createdSockets).toHaveLength(2);
      const wsB = createdSockets[1]!;
      expect(streamTracks[streamTracks.length - 2]?.stopped).toBe(true);

      act(() => {
        wsB.readyState = 1;
        wsB.onopen?.();
        // Delayed message from stale socket A arrives during B
        savedOnMessageA?.({ data: JSON.stringify({ type: "completed", text: "stale A text" }) });
        wsB.onmessage?.({ data: JSON.stringify({ type: "completed", text: "clean B text" }) });
      });
      expect(transcripts).toEqual(["clean B text"]);

      await act(async () => {
        await result.current.stop();
      });
      expect(streamTracks.every((t) => t.stopped)).toBe(true);

      // Finalize timeout regression: A partial + B settled before timeout -> both flush in commit order!
      vi.useFakeTimers();
      try {
        transcripts.length = 0;
        webrtcEnabled = true;
        await act(async () => {
          await result.current.start();
        });
        const dcTimeout = (MockPc as unknown as { lastDc?: { onopen?: () => void; onmessage?: (e: { data: string }) => void } }).lastDc;
        act(() => {
          dcTimeout?.onmessage?.({
            data: JSON.stringify({
              type: "conversation.item.input_audio_transcription.delta",
              item_id: "item-a",
              delta: "first partial",
            }),
          });
          dcTimeout?.onmessage?.({
            data: JSON.stringify({
              type: "conversation.item.input_audio_transcription.completed",
              item_id: "item-b",
              transcript: "second settled",
            }),
          });
        });
        // B is still waiting behind unsettled A
        expect(transcripts).toEqual([]);

        let pTimeout!: Promise<void>;
        act(() => {
          pTimeout = result.current.stop();
        });
        await act(async () => {
          await vi.advanceTimersByTimeAsync(3_100);
          await pTimeout;
        });
        expect(transcripts).toEqual(["first partial second settled"]);
      } finally {
        vi.useRealTimers();
      }
      vi.restoreAllMocks();
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "RTCPeerConnection", { configurable: true, value: origPc });
      Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: origWs });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origCtx });
    }
  });

  it("recomputes delay from requested prop across sessions and resets WS liveness timeout to 45s", async () => {
    const origNav = globalThis.navigator;
    const origWs = globalThis.WebSocket;
    const origCtx = globalThis.AudioContext;

    const sockets: Array<{
      url: string;
      readyState: number;
      sent: string[];
      closeCalls: Array<{ code?: number; reason?: string }>;
      onopen: (() => void) | null;
      onmessage: ((e: { data: string }) => void) | null;
      onclose: (() => void) | null;
      onerror: (() => void) | null;
      close: (code?: number, reason?: string) => void;
    }> = [];

    class MockWs {
      static OPEN = 1;
      static CLOSED = 3;
      url: string;
      readyState = 0;
      bufferedAmount = 0;
      binaryType = "arraybuffer";
      sent: string[] = [];
      closeCalls: Array<{ code?: number; reason?: string }> = [];
      onopen: (() => void) | null = null;
      onmessage: ((e: { data: string }) => void) | null = null;
      onclose: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        this.url = url;
        sockets.push(this);
      }
      send = (data: unknown) => {
        if (typeof data === "string") this.sent.push(data);
      };
      close = (code?: number, reason?: string) => {
        this.closeCalls.push({ code, reason });
        this.readyState = 3;
        this.onclose?.();
      };
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () =>
            ({
              getTracks: () => [{ stop: () => {} }],
              getAudioTracks: () => [{}],
            }) as unknown as MediaStream,
        },
      },
    });
    Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: MockWs });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        sampleRate = 48_000;
        createMediaStreamSource = () => ({ connect: () => {}, disconnect: () => {} });
        createScriptProcessor = () => ({ connect: () => {}, disconnect: () => {}, onaudioprocess: null });
        destination = {};
        close = () => Promise.resolve();
      },
    });

    try {
      let currentConfig: {
        realtime: boolean;
        webrtc: boolean;
        transcriptionDelays?: ("low" | "medium" | "high")[];
        defaultTranscriptionDelay?: "low" | "medium" | "high";
      } = {
        realtime: true,
        webrtc: false,
        transcriptionDelays: ["low", "medium"],
        defaultTranscriptionDelay: "low",
      };

      const { result } = renderHook(() =>
        useVoiceInput({
          onTranscript: () => {},
          delay: "high",
          noActivityTimeoutMs: 120_000,
          endpoints: {
            fetchConfig: async () => currentConfig,
          },
        }),
      );

      // Session 1: "high" falls back to "low"
      await act(async () => {
        await result.current.start();
      });
      expect(new URL(sockets[0]!.url, "https://example.com").searchParams.get("delay")).toBe("low");
      expect(result.current.allowedDelays).toEqual(["low", "medium"]);
      act(() => {
        result.current.discard();
      });

      // Session 2: "high" is now allowed even though server default is "medium"
      currentConfig = {
        realtime: true,
        webrtc: false,
        transcriptionDelays: ["high", "medium"],
        defaultTranscriptionDelay: "medium",
      };
      await act(async () => {
        await result.current.start();
      });
      expect(new URL(sockets[1]!.url, "https://example.com").searchParams.get("delay")).toBe("high");
      expect(result.current.allowedDelays).toEqual(["high", "medium"]);
      act(() => {
        result.current.discard();
      });

      // Session 3: restriction removed -> allowedDelays resets to null and WS liveness fires at 45s
      currentConfig = { realtime: true, webrtc: false };
      vi.useFakeTimers();
      try {
        await act(async () => {
          await result.current.start();
        });
        expect(result.current.allowedDelays).toBeNull();
        const ws3 = sockets[2]!;
        expect(new URL(ws3.url, "https://example.com").searchParams.get("delay")).toBe("high");

        act(() => {
          ws3.readyState = 1;
          ws3.onopen?.();
        });

        // Pong at 30s keeps the socket alive past 45s from connect
        await act(async () => {
          await vi.advanceTimersByTimeAsync(30_000);
        });
        expect(ws3.sent.some((s) => s.includes('"ping"'))).toBe(true);
        expect(ws3.closeCalls).toEqual([]);

        act(() => {
          ws3.onmessage?.({ data: JSON.stringify({ type: "pong" }) });
        });
        await act(async () => {
          await vi.advanceTimersByTimeAsync(20_000);
        });
        expect(ws3.closeCalls).toEqual([]);

        // After 25s more (45s total since pong), liveness timer closes ws3 promptly
        await act(async () => {
          await vi.advanceTimersByTimeAsync(25_000);
        });
        expect(ws3.closeCalls).toEqual([{ code: 4000, reason: "heartbeat timeout" }]);

        act(() => {
          result.current.discard();
        });
      } finally {
        vi.useRealTimers();
      }

      // Setter-before-start regression: setDelay() without delay prop preserves requested preference across start()
      const setterHook = renderHook(() =>
        useVoiceInput({
          onTranscript: () => {},
          endpoints: {
            fetchConfig: async () => ({ realtime: true, webrtc: false }),
          },
        }),
      );
      act(() => {
        setterHook.result.current.setDelay("low");
      });
      await act(async () => {
        await setterHook.result.current.start();
      });
      expect(new URL(sockets[3]!.url, "https://example.com").searchParams.get("delay")).toBe("low");
      act(() => {
        setterHook.result.current.discard();
      });
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "WebSocket", { configurable: true, value: origWs });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origCtx });
    }
  });
});
