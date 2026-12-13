// Microphone level (0..1) arrives ~60x/s. Holding it in React state re-renders every
// component that calls useVoiceInput on each frame, so it lives outside React and only
// VoiceBarVisualizer subscribes.

/** Lightweight pub/sub container holding the normalized 0..1 microphone RMS level. */
export interface AudioLevelStore {
  get: () => number;
  set: (value: number) => void;
  /** Returns an unsubscribe function. Listeners are not invoked when `value === get()`. */
  subscribe: (listener: (value: number) => void) => () => void;
}

/** Creates an external store for high-frequency microphone level updates. */
export function createAudioLevelStore(): AudioLevelStore {
  let level = 0;
  const listeners = new Set<(value: number) => void>();
  return {
    get: () => level,
    set: (value) => {
      if (value === level) return;
      level = value;
      for (const listener of listeners) listener(value);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
