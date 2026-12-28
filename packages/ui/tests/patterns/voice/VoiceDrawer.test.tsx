import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BmsLocaleProvider, createAudioLevelStore, LANGUAGES, VoiceDrawer } from "../../../src";

describe("VoiceDrawer", () => {
  it("renders status labels across connecting, transcribing, reconnecting, and listening", () => {
    const store = createAudioLevelStore();
    const onStop = vi.fn();

    const { rerender } = render(
      <VoiceDrawer open audioLevelStore={store} connecting onStop={onStop} />,
    );
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Connecting…");

    rerender(<VoiceDrawer open audioLevelStore={store} transcribing onStop={onStop} />);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Transcribing…");

    rerender(<VoiceDrawer open audioLevelStore={store} reconnecting onStop={onStop} />);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Reconnecting…");

    rerender(<VoiceDrawer open audioLevelStore={store} onStop={onStop} />);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent("Listening…");
  });

  it("carries data-slot='voice-drawer-surface' on mobile and desktop surfaces for liquid-glass skinning", () => {
    const store = createAudioLevelStore();
    render(<VoiceDrawer open audioLevelStore={store} onStop={() => {}} />);

    const mobile = screen.getByTestId("voice-drawer-mobile");
    const desktop = screen.getByTestId("voice-drawer-desktop");
    expect(mobile).toHaveAttribute("data-slot", "voice-drawer-surface");
    expect(desktop).toHaveAttribute("data-slot", "voice-drawer-surface");
    expect(mobile.className).toContain("bg-background");
    expect(desktop.className).toContain("bg-background");
    expect(mobile.className).not.toContain("bg-card");
    expect(desktop.className).not.toContain("bg-card");
  });

  it("invokes onStop for Done, stop button, and backdrop; only Cancel invokes onDiscard", () => {
    const store = createAudioLevelStore();
    const onStop = vi.fn();
    const onDiscard = vi.fn();

    render(
      <VoiceDrawer
        open
        audioLevelStore={store}
        transcript="Existing speech"
        partial="trailing words"
        contextLabel="Visit Note"
        onStop={onStop}
        onDiscard={onDiscard}
      />,
    );

    expect(screen.getAllByText("Existing speech trailing words").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Action: Visit Note").length).toBeGreaterThan(0);

    const stopBtn = screen.getByTestId("voice-drawer-stop");
    expect(stopBtn.className).toContain("focus-visible:outline-none");
    expect(stopBtn.className).toContain("focus-visible:ring-2");
    fireEvent.click(stopBtn);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();

    onStop.mockClear();
    fireEvent.click(screen.getByTestId("voice-drawer-overlay"));
    expect(onStop).toHaveBeenCalled();
    expect(onDiscard).not.toHaveBeenCalled();

    onStop.mockClear();
    fireEvent.click(screen.getAllByRole("button", { name: "Done" })[0]!);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onDiscard).not.toHaveBeenCalled();

    fireEvent.click(screen.getAllByRole("button", { name: "Cancel" })[0]!);
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("hides Cancel when onDiscard is omitted so Cancel never silently submits", () => {
    const store = createAudioLevelStore();
    render(<VoiceDrawer open audioLevelStore={store} onStop={() => {}} />);
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
  });

  it("renders language & delay pills with aria-pressed and hides delay tabs in Batch mode", () => {
    const store = createAudioLevelStore();
    const onLangChange = vi.fn();
    const onDelayChange = vi.fn();

    const { rerender } = render(
      <VoiceDrawer
        open
        audioLevelStore={store}
        lang="fr"
        onLangChange={onLangChange}
        delay="high"
        onDelayChange={onDelayChange}
        model="gpt-realtime-whisper · WebRTC"
        onStop={() => {}}
      />,
    );

    const frBtn = screen.getAllByRole("button", { name: "FR" })[0]!;
    expect(frBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getAllByRole("button", { name: "DE" })[0]!);
    expect(onLangChange).toHaveBeenCalledWith("de");

    expect(screen.getAllByRole("button", { name: "High" })[0]).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getAllByRole("button", { name: "Low" })[0]!);
    expect(onDelayChange).toHaveBeenCalledWith("low");

    rerender(
      <VoiceDrawer
        open
        audioLevelStore={store}
        lang="fr"
        onLangChange={onLangChange}
        delay="high"
        onDelayChange={onDelayChange}
        model="whisper-1 · Batch"
        onStop={() => {}}
      />,
    );
    expect(screen.queryByRole("button", { name: "High" })).toBeNull();
  });

  it("translates built-in texts across all 6 BmsLocaleProvider languages", () => {
    const store = createAudioLevelStore();
    const expectedListening: Record<(typeof LANGUAGES)[number], string> = {
      de: "Zuhören…",
      fr: "Écoute…",
      it: "In ascolto…",
      en: "Listening…",
      nl: "Luisteren…",
      es: "Escuchando…",
    };

    for (const lang of LANGUAGES) {
      const { unmount } = render(
        <BmsLocaleProvider locale={lang}>
          <VoiceDrawer open audioLevelStore={store} onStop={() => {}} />
        </BmsLocaleProvider>,
      );
      expect(screen.getAllByRole("status")[0]).toHaveTextContent(expectedListening[lang]);
      unmount();
    }
  });

  it("animates waveform bars with scaleY and applies forced-colors styles", () => {
    const store = createAudioLevelStore();
    render(
      <VoiceDrawer
        open
        audioLevelStore={store}
        lang="de"
        onLangChange={() => {}}
        onStop={() => {}}
      />,
    );
    const desktop = screen.getByTestId("voice-drawer-desktop");
    const stopBtn = screen.getByTestId("voice-drawer-stop");
    expect(stopBtn.className).toContain("forced-colors:border-[ButtonText]");
    const bar = desktop.querySelector(".origin-center") as HTMLElement | null;
    expect(bar).not.toBeNull();
    expect(bar!.style.transform).toContain("scaleY(");
    expect(bar!.className).toContain("forced-colors:bg-[Highlight]");
    const activeTab = screen.getAllByRole("button", { name: "DE" })[0]!;
    expect(activeTab.className).toContain("forced-colors:border-[Highlight]");
  });
});
