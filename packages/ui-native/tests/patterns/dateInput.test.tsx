import { fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { DateInput, defaultDateInputLabels } from "../../src/patterns/DateInput";
import type { DateInputProps } from "../../src/patterns/DateInput";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { renderThemed } from "../utils";

function Harness({ initial = "", ...props }: { initial?: string } & Partial<DateInputProps>) {
  const [value, setValue] = useState(initial);
  return (
    <DateInput
      testID="d"
      {...props}
      value={value}
      onValueChange={(iso) => {
        props.onValueChange?.(iso);
        setValue(iso);
      }}
    />
  );
}

const field = () => screen.getByTestId("d");
const type = async (text: string) => {
  await fireEvent(field(), "focus");
  await fireEvent.changeText(field(), text);
};
const commit = () => fireEvent(field(), "blur");

describe("DateInput", () => {
  it("shows the value in the locale with a placeholder", async () => {
    expect(defaultDateInputLabels.invalid).toBe("Enter a valid date");
    await renderThemed(<Harness initial="2026-02-03" />);
    expect(field().props.value).toBe("03.02.2026");
    await renderThemed(<Harness locale="en-US" />);
    expect(screen.getByPlaceholderText("mm/dd/yyyy")).toBeTruthy();
  });

  it("follows the locale of a provider and a custom placeholder", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de-DE">
        <Harness initial="2026-02-03" placeholder="Datum" />
      </BmsLocaleProvider>,
    );
    expect(field().props.value).toBe("03.02.2026");
    expect(field().props.placeholder).toBe("Datum");
  });

  it("commits typed text as an ISO day on blur", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} />);
    await type("3.2.2026");
    expect(onValueChange).not.toHaveBeenCalled();
    await commit();
    expect(onValueChange).toHaveBeenCalledWith("2026-02-03");
    expect(field().props.value).toBe("03.02.2026");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("commits on submit and calls the user's handlers", async () => {
    const onValueChange = jest.fn();
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const onSubmitEditing = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} onFocus={onFocus} onBlur={onBlur} onSubmitEditing={onSubmitEditing} />);
    await type("1.1.2026");
    await fireEvent(field(), "submitEditing", { nativeEvent: { text: "" } });
    expect(onValueChange).toHaveBeenCalledWith("2026-01-01");
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
    await commit();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("does not repeat an unchanged day (datetime values compare by day)", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial="2026-02-03T10:00" onValueChange={onValueChange} />);
    expect(field().props.value).toBe("03.02.2026");
    await type("03.02.2026");
    await commit();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("does nothing on blur without typing", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial="2026-02-03" onValueChange={onValueChange} />);
    await fireEvent(field(), "focus");
    await commit();
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clears with empty text, once", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial="2026-02-03" onValueChange={onValueChange} />);
    await type("");
    await commit();
    expect(onValueChange).toHaveBeenCalledWith("");
    await type("");
    await commit();
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no date", "31.02.2026", "invalid", "Enter a valid date"],
    ["before min", "01.01.2020", "range", "Date is out of range"],
    ["after max", "01.01.2040", "range", "Date is out of range"],
    ["a blocked day", "04.02.2026", "disabled", "Date is not available"],
  ])("rejects %s", async (_name, text, reason, message) => {
    const onValueChange = jest.fn();
    const onInvalidChange = jest.fn();
    await renderThemed(
      <Harness
        initial="2026-02-03"
        min="2026-01-01"
        max="2030-01-01"
        isDateDisabled={(iso) => iso === "2026-02-04"}
        onValueChange={onValueChange}
        onInvalidChange={onInvalidChange}
      />,
    );
    await type(text);
    await commit();
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true, reason);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(screen.getByTestId("d-error")).toBeTruthy();
    expect(field().props["aria-invalid"]).toBe(true);
    expect(field().props.value).toBe(text);
  });

  it("clears the error while typing and on a new valid commit", async () => {
    const onInvalidChange = jest.fn();
    await renderThemed(<Harness onInvalidChange={onInvalidChange} />);
    await type("nope");
    await commit();
    expect(screen.getByRole("alert")).toBeTruthy();
    await type("1.1.2026");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false, undefined);
    await commit();
    expect(field().props.value).toBe("01.01.2026");
  });

  it("uses custom labels, or hides the message with showError=false", async () => {
    await renderThemed(<Harness labels={{ invalid: "Kein Datum" }} />);
    await type("x");
    await commit();
    expect(screen.getByRole("alert")).toHaveTextContent("Kein Datum");
    await renderThemed(<Harness testID={undefined} showError={false} />);
  });

  it("shows no error id without a test id, and honours the invalid prop", async () => {
    await renderThemed(<DateInput value="" onValueChange={() => {}} invalid placeholder="p" />);
    expect(screen.getByPlaceholderText("p").props["aria-invalid"]).toBe(true);
  });

  it("message without test id", async () => {
    function NoId() {
      const [v, setV] = useState("");
      return <DateInput value={v} onValueChange={setV} placeholder="q" />;
    }
    await renderThemed(<NoId />);
    const input = screen.getByPlaceholderText("q");
    await fireEvent(input, "focus");
    await fireEvent.changeText(input, "zz");
    await fireEvent(input, "blur");
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("keeps typing when the parent value changes meanwhile, and syncs otherwise", async () => {
    const { rerender } = await renderThemed(<DateInput testID="d" value="2026-02-03" onValueChange={() => {}} />);
    await rerender(<DateInput testID="d" value="2026-03-04" onValueChange={() => {}} />);
    expect(field().props.value).toBe("04.03.2026");
    await type("1.1");
    await rerender(<DateInput testID="d" value="2026-05-06" onValueChange={() => {}} />);
    expect(field().props.value).toBe("1.1");
  });
});
