import { act, fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { NumberInput, defaultNumberInputLabels } from "../../src/patterns/NumberInput";
import type { NumberInputProps } from "../../src/patterns/NumberInput";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { renderThemed } from "../utils";

const G = new Intl.NumberFormat("de-CH").formatToParts(1234).find((p) => p.type === "group")!.value; // ICU versions differ (' vs ’)

function Harness({ initial = null, ...props }: { initial?: number | null } & Partial<NumberInputProps>) {
  const [value, setValue] = useState<number | null>(initial);
  return <NumberInput testID="n" {...props} value={value} onValueChange={(v) => { props.onValueChange?.(v); setValue(v); }} />;
}

const field = () => screen.getByTestId("n");
const type = async (text: string) => {
  await fireEvent(field(), "focus");
  await fireEvent.changeText(field(), text);
};

describe("NumberInput", () => {
  it("shows the value in the locale and has default labels", async () => {
    expect(defaultNumberInputLabels).toEqual({ increment: "Increase", decrement: "Decrease" });
    await renderThemed(<Harness initial={1234.5} decimals={2} />);
    expect(field().props.value).toBe(`1${G}234.50`);
    expect(field().props.keyboardType).toBe("numbers-and-punctuation");
  });

  it("uses the locale of a provider and a decimal pad for non-negative fields", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="en-US">
        <Harness initial={1234.5} min={0} />
      </BmsLocaleProvider>,
    );
    expect(field().props.value).toBe("1,234.5");
    expect(field().props.keyboardType).toBe("decimal-pad");
  });

  it("commits typed text on blur, clamped and rounded", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} min={0} max={100} decimals={1} />);
    await type("12,34");
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent(field(), "blur");
    expect(onValueChange).toHaveBeenCalledWith(12.3);
    expect(field().props.value).toBe("12.3");
    await type("500");
    await fireEvent(field(), "blur");
    expect(onValueChange).toHaveBeenLastCalledWith(100);
    expect(field().props.value).toBe("100.0");
  });

  it("commits on submit and calls the user's focus, blur and submit handlers", async () => {
    const onValueChange = jest.fn();
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    const onSubmitEditing = jest.fn();
    await renderThemed(<Harness onValueChange={onValueChange} onFocus={onFocus} onBlur={onBlur} onSubmitEditing={onSubmitEditing} />);
    await type("7");
    await fireEvent(field(), "submitEditing", { nativeEvent: { text: "7" } });
    expect(onValueChange).toHaveBeenCalledWith(7);
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
    expect(onFocus).toHaveBeenCalledTimes(1);
    await fireEvent(field(), "blur");
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("does nothing on blur when nothing was typed, and does not repeat an unchanged value", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial={5} onValueChange={onValueChange} />);
    await fireEvent(field(), "focus");
    await fireEvent(field(), "blur");
    await type("5");
    await fireEvent(field(), "blur");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clears with empty text", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<Harness initial={5} onValueChange={onValueChange} />);
    await type("  ");
    await fireEvent(field(), "blur");
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(field().props.value).toBe("");
  });

  it("marks text that is no number invalid, keeps the value and clears the flag on typing", async () => {
    const onValueChange = jest.fn();
    const onInvalidChange = jest.fn();
    await renderThemed(<Harness initial={5} onValueChange={onValueChange} onInvalidChange={onInvalidChange} />);
    await type("abc");
    await fireEvent(field(), "blur");
    expect(onInvalidChange).toHaveBeenLastCalledWith(true);
    expect(field().props["aria-invalid"]).toBe(true);
    expect(field().props.value).toBe("abc");
    expect(onValueChange).not.toHaveBeenCalled();
    await type("6");
    expect(onInvalidChange).toHaveBeenLastCalledWith(false);
    expect(field().props["aria-invalid"]).toBeUndefined();
  });

  it("honours the invalid prop and the accessibility value", async () => {
    await renderThemed(<Harness initial={5} invalid min={1} max={9} />);
    expect(field().props["aria-invalid"]).toBe(true);
    expect(field().props.accessibilityValue).toEqual({ min: 1, max: 9, now: 5, text: "5" });
  });

  it("re-syncs when the parent changes the value, unless the user is typing", async () => {
    const { rerender } = await renderThemed(<NumberInput testID="n" value={1} onValueChange={() => {}} />);
    await rerender(<NumberInput testID="n" value={2} onValueChange={() => {}} />);
    expect(field().props.value).toBe("2");
    await type("9");
    await rerender(<NumberInput testID="n" value={3} onValueChange={() => {}} />);
    expect(field().props.value).toBe("9");
  });

  describe("stepper", () => {
    it("steps without float noise and respects min/max", async () => {
      const onValueChange = jest.fn();
      await renderThemed(<Harness initial={0.1} step={0.2} min={0} max={0.5} stepper onValueChange={onValueChange} />);
      await fireEvent.press(screen.getByRole("button", { name: "Increase" }));
      expect(onValueChange).toHaveBeenLastCalledWith(0.3);
      await fireEvent.press(screen.getByTestId("n-increment"));
      expect(onValueChange).toHaveBeenLastCalledWith(0.5);
      expect(screen.getByRole("button", { name: "Increase" })).toBeDisabled();
      await fireEvent.press(screen.getByRole("button", { name: "Decrease" }));
      expect(onValueChange).toHaveBeenLastCalledWith(0.3);
    });

    it("disables the decrement button at min", async () => {
      await renderThemed(<Harness initial={0} min={0} stepper />);
      expect(screen.getByRole("button", { name: "Decrease" })).toBeDisabled();
    });

    it("starts from min/max (or 0) for an empty field", async () => {
      const onValueChange = jest.fn();
      const { unmount } = await renderThemed(<Harness min={5} stepper onValueChange={onValueChange} />);
      await fireEvent.press(screen.getByRole("button", { name: "Increase" }));
      expect(onValueChange).toHaveBeenLastCalledWith(5);
      await unmount();
      const second = jest.fn();
      const view = await renderThemed(<Harness max={9} stepper onValueChange={second} />);
      await fireEvent.press(screen.getByRole("button", { name: "Decrease" }));
      expect(second).toHaveBeenLastCalledWith(9);
      await view.unmount();
      const third = jest.fn();
      await renderThemed(<Harness stepper onValueChange={third} />);
      await fireEvent.press(screen.getByRole("button", { name: "Increase" }));
      expect(third).toHaveBeenLastCalledWith(0);
      await fireEvent.changeText(field(), "");
      await fireEvent(field(), "blur");
      await fireEvent.press(screen.getByRole("button", { name: "Decrease" }));
      expect(third).toHaveBeenLastCalledWith(0);
    });

    it("steps from the typed text, or the value when the text is no number", async () => {
      const onValueChange = jest.fn();
      await renderThemed(<Harness initial={1} stepper onValueChange={onValueChange} />);
      await type("10");
      await fireEvent.press(screen.getByRole("button", { name: "Increase" }));
      expect(onValueChange).toHaveBeenLastCalledWith(11);
      await type("zzz");
      await fireEvent.press(screen.getByRole("button", { name: "Increase" }));
      expect(onValueChange).toHaveBeenLastCalledWith(12);
    });

    it("is inert when not editable, and uses custom labels without a test id", async () => {
      const onValueChange = jest.fn();
      await renderThemed(
        <NumberInput value={1} onValueChange={onValueChange} stepper editable={false} labels={{ increment: "Mehr", decrement: "Weniger" }} />,
      );
      expect(screen.getByRole("button", { name: "Mehr" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "Weniger" })).toBeDisabled();
      expect(screen.queryByTestId("n-increment")).toBeNull();
    });
  });

  it("merges a style prop", async () => {
    await renderThemed(<NumberInput testID="n" value={1} onValueChange={() => {}} style={{ width: 80 }} />);
    expect(field()).toHaveStyle({ flex: 1, width: 80 });
  });

  it("re-syncs after a commit even when the parent keeps the old value", async () => {
    await renderThemed(<NumberInput testID="n" value={5} onValueChange={() => {}} max={5} />);
    await type("50");
    await fireEvent(field(), "blur");
    await act(async () => {});
    expect(field().props.value).toBe("5");
  });
});

describe("NumberInput draft stepping and read-only", () => {
  it("enables the stepper by the typed draft before blur", async () => {
    await renderThemed(<Harness initial={10} max={10} stepper />);
    expect(screen.getByTestId("n-increment")).toBeDisabled();
    await type("5");
    expect(screen.getByTestId("n-increment")).toBeEnabled();
    await fireEvent.changeText(field(), "10");
    expect(screen.getByTestId("n-increment")).toBeDisabled();
  });

  it("disables the stepper at min by the draft", async () => {
    await renderThemed(<Harness initial={5} min={0} stepper />);
    await type("0");
    expect(screen.getByTestId("n-decrement")).toBeDisabled();
  });

  it("falls back to the committed value while the draft is not a number", async () => {
    await renderThemed(<Harness initial={10} max={10} stepper />);
    await type("abc");
    expect(screen.getByTestId("n-increment")).toBeDisabled();
  });

  it.each([{ readOnly: true }, { editable: false }])("blocks the stepper buttons for %o", async (extra) => {
    await renderThemed(<Harness initial={5} stepper {...extra} />);
    expect(screen.getByTestId("n-increment")).toBeDisabled();
    expect(screen.getByTestId("n-decrement")).toBeDisabled();
  });

  it("lets readOnly={false} override editable={false}", async () => {
    await renderThemed(<Harness initial={5} stepper editable={false} readOnly={false} />);
    expect(screen.getByTestId("n-increment")).toBeEnabled();
  });
});
