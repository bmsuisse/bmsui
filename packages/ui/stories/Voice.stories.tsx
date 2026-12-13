import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import {
  Button,
  createAudioLevelStore,
  useVoiceDelayPref,
  useVoiceInput,
  VoiceBarVisualizer,
  VoiceDrawer,
  VoiceMicButton,
  VoiceTriggerRow,
} from "@bmsuisse/ui";

const meta: Meta = {
  title: "Patterns/Voice Kit",
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj;

function SimulatedLevelBar({ active }: { active: boolean }) {
  const [store] = useState(createAudioLevelStore);
  useEffect(() => {
    if (!active) {
      store.set(0);
      return;
    }
    const id = setInterval(() => {
      store.set(0.25 + Math.random() * 0.65);
    }, 90);
    return () => clearInterval(id);
  }, [active, store]);
  return <VoiceBarVisualizer levelStore={store} active={active} />;
}

export const DrawerStates: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [status, setStatus] = useState<"connecting" | "listening" | "transcribing" | "reconnecting">(
      "listening",
    );
    const [lang, setLang] = useState("de");
    const [delay, setDelay] = useVoiceDelayPref("story.voice.delay");
    const [store] = useState(createAudioLevelStore);

    useEffect(() => {
      if (!open || status !== "listening") {
        store.set(0);
        return;
      }
      const id = setInterval(() => store.set(0.3 + Math.random() * 0.6), 90);
      return () => clearInterval(id);
    }, [open, status, store]);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
            {open ? "Close Drawer" : "Open Drawer"}
          </Button>
          {(["connecting", "listening", "transcribing", "reconnecting"] as const).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={status === s ? "default" : "outline"}
              onClick={() => setStatus(s)}
            >
              {s}
            </Button>
          ))}
        </div>

        <VoiceDrawer
          open={open}
          audioLevelStore={store}
          connecting={status === "connecting"}
          transcribing={status === "transcribing"}
          reconnecting={status === "reconnecting"}
          contextLabel="Visit Note"
          model="gpt-realtime-whisper · WebRTC"
          transcript="Visit at Meier AG in Winterthur."
          partial={status === "listening" ? "Follow up on quotation by Friday…" : undefined}
          lang={lang}
          onLangChange={setLang}
          delay={delay}
          onDelayChange={(d) => setDelay(d as typeof delay)}
          onStop={() => setOpen(false)}
          onDiscard={() => setOpen(false)}
        />
      </div>
    );
  },
};

export const TriggerRowAndVisualizer: Story = {
  render: () => {
    const [recording, setRecording] = useState(false);
    const [transcribing, setTranscribing] = useState(false);

    return (
      <div className="max-w-lg space-y-4 rounded-xl border p-4">
        <VoiceTriggerRow
          recording={recording}
          transcribing={transcribing}
          onStart={() => {
            if (recording) {
              setRecording(false);
              setTranscribing(true);
              setTimeout(() => setTranscribing(false), 800);
            } else {
              setRecording(true);
            }
          }}
        />
        <VoiceTriggerRow
          recording={false}
          transcribing={false}
          error="Microphone access denied — please allow it in your browser settings."
          onStart={() => {}}
        />
        <SimulatedLevelBar active={recording} />
      </div>
    );
  },
};

export const MicButtonComposed: Story = {
  render: () => {
    const [text, setText] = useState("");
    return (
      <div className="max-w-md space-y-3 rounded-xl border p-4">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground text-sm">Click mic to dictate via drawer</span>
          <VoiceMicButton
            contextLabel="Task Description"
            onTranscript={(chunk) => setText((prev) => (prev ? `${prev} ${chunk}` : chunk))}
            endpoints={{
              fetchConfig: async () => ({ realtime: false, webrtc: false, batchModel: "whisper-1" }),
              transcribe: async () => ({ text: "Follow up next Tuesday." }),
            }}
          />
        </div>
        <p className="text-foreground min-h-8 text-sm">{text || "Captured segments appear here."}</p>
      </div>
    );
  },
};

export const HookControl: Story = {
  render: () => {
    const [text, setText] = useState("");
    const voice = useVoiceInput({
      onTranscript: (chunk) => setText((prev) => (prev ? `${prev} ${chunk}` : chunk)),
      endpoints: {
        fetchConfig: async () => ({ realtime: false, webrtc: false, batchModel: "whisper-1" }),
        transcribe: async () => ({ text: "Sample transcribed note." }),
      },
    });

    return (
      <div className="max-w-md space-y-3 rounded-xl border p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => void voice.start()} disabled={voice.starting || voice.recording}>
            Start
          </Button>
          <Button size="sm" variant="outline" onClick={() => void voice.stop()} disabled={!voice.recording}>
            Stop
          </Button>
          <Button size="sm" variant="ghost" onClick={voice.discard} disabled={!voice.recording && !voice.finalizing}>
            Discard
          </Button>
          <span className="text-muted-foreground text-xs">
            State: {voice.starting ? "starting" : voice.recording ? "recording" : voice.transcribing ? "transcribing" : "idle"}
          </span>
        </div>
        <p className="text-foreground min-h-8 text-sm">{text || "Hook output appears here."}</p>
      </div>
    );
  },
};
