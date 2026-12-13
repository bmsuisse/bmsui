import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetVoiceConfigCache, VoiceMicButton } from "../../../src";

describe("VoiceMicButton", () => {
  afterEach(() => {
    resetVoiceConfigCache();
    vi.restoreAllMocks();
  });

  it("dictates in batch mode via custom endpoints and delivers transcript on Done", async () => {
    let tracksStopped = 0;
    const origNav = globalThis.navigator;
    const origMediaRecorder = globalThis.MediaRecorder;
    const origAudioCtx = globalThis.AudioContext;

    class MockRecorder {
      static isTypeSupported = () => true;
      state: "inactive" | "recording" = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = "recording";
        this.ondataavailable?.({ data: new Blob(["abc"], { type: "audio/webm" }) });
      }
      stop() {
        this.state = "inactive";
        this.onstop?.();
      }
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () =>
            ({
              getTracks: () => [
                {
                  stop: () => {
                    tracksStopped += 1;
                  },
                },
              ],
            }) as unknown as MediaStream,
        },
      },
    });
    Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: MockRecorder });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        createMediaStreamSource = () => ({ connect: () => {} });
        createAnalyser = () => ({ fftSize: 256, frequencyBinCount: 64, getByteTimeDomainData: () => {} });
        close = () => Promise.resolve();
      },
    });

    try {
      const onTranscript = vi.fn();
      const transcribe = vi.fn(async () => ({ text: "Customer meeting Friday" }));

      render(
        <VoiceMicButton
          onTranscript={onTranscript}
          endpoints={{
            fetchConfig: async () => ({ realtime: false, webrtc: false, batchModel: "whisper-1" }),
            transcribe,
          }}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
      });

      await waitFor(() => expect(screen.getByTestId("voice-drawer-stop")).toBeVisible());

      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-drawer-stop"));
      });

      await waitFor(() => expect(onTranscript).toHaveBeenCalledWith("Customer meeting Friday"));
      expect(tracksStopped).toBeGreaterThanOrEqual(1);
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "MediaRecorder", {
        configurable: true,
        value: origMediaRecorder,
      });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origAudioCtx });
    }
  });

  it("shows portaled role='alert' error when microphone permission is denied", async () => {
    const origNav = globalThis.navigator;
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => {
            throw new DOMException("Permission denied", "NotAllowedError");
          },
        },
      },
    });

    try {
      render(
        <VoiceMicButton
          onTranscript={() => {}}
          endpoints={{
            fetchConfig: async () => ({ realtime: false, webrtc: false }),
          }}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
      });

      await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Microphone access denied — please allow it in your browser settings.",
      );
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
    }
  });

  it("does not acquire microphone when autoStart and disabled are both set (hideDrawer)", async () => {
    const origNav = globalThis.navigator;
    const getUserMedia = vi.fn(async () => ({ getTracks: () => [] }) as unknown as MediaStream);
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { mediaDevices: { getUserMedia } },
    });

    try {
      render(
        <VoiceMicButton
          autoStart
          disabled
          hideDrawer
          onTranscript={() => {}}
          endpoints={{ fetchConfig: async () => ({ realtime: false, webrtc: false }) }}
        />,
      );
      await act(async () => {
        await Promise.resolve();
      });
      expect(getUserMedia).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
    }
  });

  it("stops active capture when disabled transitions to true mid-session", async () => {
    let tracksStopped = 0;
    const origNav = globalThis.navigator;
    const origRec = globalThis.MediaRecorder;
    const origCtx = globalThis.AudioContext;

    class MockRecorder {
      static isTypeSupported = () => true;
      state: "inactive" | "recording" = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.onstop?.();
      }
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () =>
            ({
              getTracks: () => [
                {
                  stop: () => {
                    tracksStopped += 1;
                  },
                },
              ],
            }) as unknown as MediaStream,
        },
      },
    });
    Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: MockRecorder });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        createMediaStreamSource = () => ({ connect: () => {} });
        createAnalyser = () => ({ fftSize: 256, frequencyBinCount: 64, getByteTimeDomainData: () => {} });
        close = () => Promise.resolve();
      },
    });

    try {
      const { rerender } = render(
        <VoiceMicButton
          onTranscript={() => {}}
          endpoints={{
            fetchConfig: async () => ({ realtime: false, webrtc: false }),
            transcribe: async () => ({ text: "" }),
          }}
        />,
      );

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
      });
      await waitFor(() => expect(screen.getByTestId("voice-drawer-stop")).toBeVisible());

      await act(async () => {
        rerender(
          <VoiceMicButton
            disabled
            onTranscript={() => {}}
            endpoints={{
              fetchConfig: async () => ({ realtime: false, webrtc: false }),
              transcribe: async () => ({ text: "" }),
            }}
          />,
        );
      });
      await waitFor(() => expect(tracksStopped).toBeGreaterThanOrEqual(1));
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: origRec });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origCtx });
    }
  });

  it("hides Cancel unless onDiscard is provided, and forwards cancelled segments when present", async () => {
    const origNav = globalThis.navigator;
    const origRec = globalThis.MediaRecorder;
    const origCtx = globalThis.AudioContext;

    class MockRecorder {
      static isTypeSupported = () => true;
      state: "inactive" | "recording" = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.onstop?.();
      }
    }

    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        mediaDevices: {
          getUserMedia: async () => ({ getTracks: () => [{ stop: () => {} }] }) as unknown as MediaStream,
        },
      },
    });
    Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: MockRecorder });
    Object.defineProperty(globalThis, "AudioContext", {
      configurable: true,
      value: class {
        createMediaStreamSource = () => ({ connect: () => {} });
        createAnalyser = () => ({ fftSize: 256, frequencyBinCount: 64, getByteTimeDomainData: () => {} });
        close = () => Promise.resolve();
      },
    });

    try {
      const endpoints = {
        fetchConfig: async () => ({ realtime: false, webrtc: false }),
        transcribe: async () => ({ text: "" }),
      };

      const { rerender } = render(<VoiceMicButton onTranscript={() => {}} endpoints={endpoints} />);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
      });
      await waitFor(() => expect(screen.getByTestId("voice-drawer-stop")).toBeVisible());
      expect(screen.queryAllByRole("button", { name: "Cancel" })).toHaveLength(0);

      await act(async () => {
        fireEvent.click(screen.getByTestId("voice-drawer-stop"));
      });
      await waitFor(() => expect(screen.getByTestId("voice-drawer-stop")).not.toBeVisible());

      const onDiscard = vi.fn();
      rerender(<VoiceMicButton onTranscript={() => {}} onDiscard={onDiscard} endpoints={endpoints} />);
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
      });
      const cancelButtons = await waitFor(() => {
        const btns = screen.getAllByRole("button", { name: "Cancel" });
        expect(btns.length).toBeGreaterThan(0);
        return btns;
      });

      await act(async () => {
        fireEvent.click(cancelButtons[0]!);
      });
      expect(onDiscard).toHaveBeenCalledWith([]);
    } finally {
      Object.defineProperty(globalThis, "navigator", { configurable: true, value: origNav });
      Object.defineProperty(globalThis, "MediaRecorder", { configurable: true, value: origRec });
      Object.defineProperty(globalThis, "AudioContext", { configurable: true, value: origCtx });
    }
  });
});
