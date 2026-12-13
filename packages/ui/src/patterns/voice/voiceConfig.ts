import type { Translate } from "../../i18n/messages";

export type VoiceTransport = "webrtc" | "websocket" | "batch";

export type TranscriptionDelay = "minimal" | "low" | "medium" | "high" | "xhigh";

export const VALID_TRANSCRIPTION_DELAYS: readonly TranscriptionDelay[] = [
  "minimal",
  "low",
  "medium",
  "high",
  "xhigh",
];

/** Configuration payload returned by `/api/voice/config` (or `endpoints.fetchConfig`). */
export interface VoiceConfig {
  realtime: boolean;
  webrtc: boolean;
  wsModel?: string;
  webrtcModel?: string;
  batchModel?: string;
  silenceMs?: number;
  transcriptionDelays?: TranscriptionDelay[];
  defaultTranscriptionDelay?: TranscriptionDelay;
  defaultLanguage?: string;
}

/** Optional backend endpoint URLs or custom transport handlers for `useVoiceInput` / `VoiceMicButton`. */
export interface VoiceEndpoints {
  /** GET endpoint returning `VoiceConfig`. Defaults to `"/api/voice/config"`. */
  configUrl?: string;
  /** POST endpoint receiving multipart `FormData` (`audio`) + optional `?language=`. Defaults to `"/api/voice/transcribe"`. */
  transcribeUrl?: string;
  /** WebSocket endpoint (relative `/api/voice/realtime/ws` or full `ws://`/`wss://` URL). Defaults to `"/api/voice/realtime/ws"`. */
  realtimeWsUrl?: string;
  /** POST endpoint accepting `{ offer_sdp, language, delay }` and returning `{ answer_sdp }`. Defaults to `"/api/voice/webrtc/connect"`. */
  webrtcConnectUrl?: string;
  /** Custom fetcher overriding `configUrl`. */
  fetchConfig?: () => Promise<VoiceConfig>;
  /** Custom batch uploader overriding `transcribeUrl`. */
  transcribe?: (form: FormData, opts: { language?: string; signal: AbortSignal }) => Promise<{ text?: unknown }>;
  /** Custom WebRTC SDP exchanger overriding `webrtcConnectUrl`. */
  connectWebRTC?: (body: { offer_sdp: string; language?: string; delay?: TranscriptionDelay }) => Promise<{ answer_sdp: string }>;
}

export const DEFAULT_SILENCE_DURATION_MS = 10_000;
export const DEFAULT_SILENCE_THRESHOLD = 15;
export const DEFAULT_NO_ACTIVITY_TIMEOUT_MS = 13_000;

export const MAX_RECONNECT = 3;
export const RECONNECT_DELAYS = [1_000, 3_000, 8_000];

const TRANSPORT_LABEL: Record<VoiceTransport, string> = {
  webrtc: "WebRTC",
  websocket: "WebSocket",
  batch: "Batch",
};

/** Combined `"model · transport"` badge label sourced from server deployment names. */
export function voiceModelLabel(config: VoiceConfig, transport: VoiceTransport): string | null {
  const model =
    transport === "webrtc"
      ? config.webrtcModel
      : transport === "batch"
        ? config.batchModel
        : config.wsModel;
  if (!model) return null;
  return `${model} · ${TRANSPORT_LABEL[transport]}`;
}

// Per-configUrl promise cache. A failed fetch removes its entry so subsequent attempts retry
// rather than permanently downgrading every future session to batch.
const _configCache = /* @__PURE__ */ new Map<string, Promise<VoiceConfig>>();

/** Clears the cached voice configuration (primarily useful in tests or after server config changes). */
export function resetVoiceConfigCache(): void {
  _configCache.clear();
}

/** Fetches the active voice configuration, caching successful URL-based lookups per `configUrl`. */
export function getVoiceConfig(endpoints?: VoiceEndpoints): Promise<VoiceConfig> {
  if (endpoints?.fetchConfig) {
    return endpoints.fetchConfig().catch(() => ({ realtime: false, webrtc: false }));
  }
  const url = endpoints?.configUrl ?? "/api/voice/config";
  let pending = _configCache.get(url);
  if (!pending) {
    pending = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Voice config HTTP ${res.status}`);
        return res.json() as Promise<VoiceConfig>;
      })
      .catch(() => {
        _configCache.delete(url);
        return { realtime: false, webrtc: false };
      });
    _configCache.set(url, pending);
  }
  return pending;
}

/** Maps a `getUserMedia` or audio-setup error to a translated user-facing message. */
export function describeMicError(error: unknown, t: Translate): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") return t("voice.micDenied");
  if (error instanceof DOMException && error.name === "NotFoundError") return t("voice.noMicrophone");
  return t("voice.micStartFailed");
}
