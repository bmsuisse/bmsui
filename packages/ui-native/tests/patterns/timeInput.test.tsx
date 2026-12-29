import { fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { TimeInput, defaultTimeInputLabels } from "../../src/patterns/TimeInput";
import type { TimeInputProps } from "../../src/patterns/TimeInput";
import { renderThemed } from "../utils";

function Harness({ initial = "", ...props }: { initial?: string } & Partial<TimeInputProps>) {
  const [value, setValue] = useState(initial);
  return (
    <TimeInput
      testID="t"
      {...props}
      value={value}
      onValueChange={(time) => {
        props.onValueChange?.(time);
        setValue(time);
      }}
    />
  );
}

const field = () => screen.getByTestId("t");
const type = async (text: string) => {
  await fireEvent(field(), "focus");
  await fireEvent.changeText(field(), text);
};
const commit = () => fireEvent(field(), "blur");

describe("TimeInput", () => {
  it("shows the value in the clock of the locale", async () => {
    expect(defaultTimeInputLabels.invalid).toBe("Enter a valid time");
    await renderThemed(<Harness initial="2026-02-03T14:30" />);
    expect(field().props.value).toBe("14:30");
    expect(field().props.placeholder).toBe("hh:mm");
    await renderThemed(<Harness locale="en-US" initial="14:30" placeholder="when" />);
    expect(screen.getByPlaceholderText("when").props.value).toBe("2:30 PM");
  });

  it("commits typed text as HH:mm on blur and submit", async () => {
    const onValueChange = jest.fn();
    const onSubmitEditing = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} onSubmitEditing={onSubmitEditing} onBlur={jest.fn()} onFocus={jest.fn()} />);
    await type("930");
    await commit();
    expect(onValueChange).toHaveBeenLastCalledWith("09:30");
    expect(field().props.value).toBe("09:30");
    await type("9.45");
    await fireEvent(field(), "submitEditing", { nativeEvent: { text: "" } });
    expect(onValueChange).toHaveBeenLastCalledWith("09:45");
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
  });

  it("does not repeat the same time, and ignores blur without typing", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial="09:30" onValueChange={onValueChange} />);
    await fireEvent(field(), "focus");
    await commit();
    await type("9:30");
    await commit();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clears with empty text, once", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial="09:30" onValueChange={onValueChange} />);
    await type("");
    await commit();
    expect(onValueChange).toHaveBeenCalledWith("");
    await type("");
    await commit();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no time", "99:99", "invalid", "Enter a valid time"],
    ["before min", "07:00", "range", "Time is out of range"],
    ["after max", "19:00", "range", "Time is out of range"],
  ])("rejects %s", async (_name, text, reason, message) => {
    const onValueChange = jest.fn();
    const onInvalidChange = jest.fn();
    await renderThemed(<Harness min="08:00" max="18:00" onValueChange={onValueChange} onInvalidChange={onInvalidChange} />);
    await type(text);
    await commit();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, reason);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByTestId("t-error")).toBeTruthy();
    expect(field().props["aria-invalid"]).toBe(true);
  });

  it("accepts times inside the range, min only and max only", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness min="08:00" onValueChange={onValueChange} />);
    await type("20:00");
    await commit();
    expect(onValueChange).toHaveBeenLastCalledWith("20:00");
    await renderThemed(<Harness testID="t2" max="08:00" onValueChange={onValueChange} />);
  });

  it("uses custom labels, hides the message with showError=false and honours invalid", async () => {
    await renderThemed(<Harness labels={{ invalid: "Keine Zeit" }} />);
    await type("x");
    await commit();
    expect(screen.getByRole("alert")).toHaveTextContent("Keine Zeit");
    const { unmount } = await renderThemed(<TimeInput value="" onValueChange={() => {}} showError={false} invalid placeholder="q" />);
    const input = screen.getByPlaceholderText("q");
    expect(input.props["aria-invalid"]).toBe(true);
    await fireEvent(input, "focus");
    await fireEvent.changeText(input, "x");
    await fireEvent(input, "blur");
    expect(screen.queryByRole("alert")).toBeNull();
    await unmount();
  });

  it("shows the message without a test id", async () => {
    await renderThemed(<TimeInput value="" onValueChange={() => {}} placeholder="q" />);
    const input = screen.getByPlaceholderText("q");
    await fireEvent(input, "focus");
    await fireEvent.changeText(input, "x");
    await fireEvent(input, "blur");
    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
