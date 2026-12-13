import { useLocalStorageState } from "../../hooks/useLocalStorageState";
import { type TranscriptionDelay, VALID_TRANSCRIPTION_DELAYS } from "./voiceConfig";

const VALID_DELAYS = /* @__PURE__ */ new Set<TranscriptionDelay>(VALID_TRANSCRIPTION_DELAYS);

/**
 * Persists the dictation-delay tier (`"minimal" | "low" | "medium" | "high" | "xhigh"`)
 * in `localStorage` under `storageKey` (`"bms.voice.delay"` by default), falling back to
 * `defaultDelay` (`"high"`) on missing or invalid stored values.
 */
export function useVoiceDelayPref(
  storageKey = "bms.voice.delay",
  defaultDelay: TranscriptionDelay = "high",
) {
  return useLocalStorageState<TranscriptionDelay>(storageKey, defaultDelay, {
    serialize: (v) => v,
    deserialize: (raw) =>
      VALID_DELAYS.has(raw as TranscriptionDelay) ? (raw as TranscriptionDelay) : defaultDelay,
  });
}
