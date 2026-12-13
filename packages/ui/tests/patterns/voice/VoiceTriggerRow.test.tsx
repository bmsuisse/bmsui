import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BmsLocaleProvider, VoiceTriggerRow } from "../../../src";

describe("VoiceTriggerRow", () => {
  it("renders idle hint, recording, transcribing, and error states", () => {
    const onStart = vi.fn();

    const { rerender } = render(
      <VoiceTriggerRow
        recording={false}
        transcribing={false}
        onStart={onStart}
        buttonProps={{ "data-testid": "trigger-btn" }}
      />,
    );
    expect(screen.getByText("Tap the microphone and dictate.")).toBeInTheDocument();
    const btn = screen.getByTestId("trigger-btn");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(onStart).toHaveBeenCalledTimes(1);

    rerender(<VoiceTriggerRow recording transcribing={false} onStart={onStart} />);
    expect(screen.getByText("Recording…")).toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");

    rerender(<VoiceTriggerRow recording={false} transcribing onStart={onStart} />);
    expect(screen.getAllByText("Transcribing…").length).toBeGreaterThan(0);
    expect(screen.getByRole("button")).toBeDisabled();

    rerender(
      <VoiceTriggerRow
        recording={false}
        transcribing={false}
        error="Mic unavailable"
        onStart={onStart}
      />,
    );
    expect(screen.getByText("Mic unavailable")).toBeInTheDocument();
  });

  it("uses German copy under BmsLocaleProvider", () => {
    render(
      <BmsLocaleProvider locale="de">
        <VoiceTriggerRow recording={false} transcribing={false} onStart={() => {}} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByText("Mikrofon antippen und diktieren.")).toBeInTheDocument();
  });
});
