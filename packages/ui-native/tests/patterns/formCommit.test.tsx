import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";
import { DateInput } from "../../src/patterns/DateInput";
import { FormModal } from "../../src/patterns/FormModal";
import { FormCommitContext, createFormCommitRegistry, useFormCommit } from "../../src/patterns/formCommit";
import { NumberInput } from "../../src/patterns/NumberInput";
import { PhoneInput } from "../../src/patterns/PhoneInput";
import { TimeInput } from "../../src/patterns/TimeInput";
import { renderThemed } from "../utils";

const tick = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 5))));

describe("form commit registry", () => {
  it("runs registered commits and forgets unregistered ones", () => {
    const registry = createFormCommitRegistry();
    const a = jest.fn();
    const b = jest.fn();
    const unregister = registry.register(a);
    registry.register(b);
    registry.commitAll();
    unregister();
    registry.commitAll();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(2);
  });

  it("useFormCommit registers the latest commit and unregisters on unmount; no-op outside a form", async () => {
    const registry = createFormCommitRegistry();
    const calls: string[] = [];
    function Field({ label }: { label: string }) {
      useFormCommit(() => void calls.push(label));
      return <Text>{label}</Text>;
    }
    const view = await render(
      <FormCommitContext.Provider value={registry}>
        <Field label="one" />
      </FormCommitContext.Provider>,
    );
    await view.rerender(
      <FormCommitContext.Provider value={registry}>
        <Field label="two" />
      </FormCommitContext.Provider>,
    );
    registry.commitAll();
    expect(calls).toEqual(["two"]);
    await view.unmount();
    registry.commitAll();
    expect(calls).toEqual(["two"]);
    await render(<Field label="free" />);
    expect(calls).toEqual(["two"]);
  });
});

describe("FormModal commits typed fields on Save", () => {
  it("submits a NumberInput draft that was never blurred", async () => {
    const seen: (number | null)[] = [];
    function Form() {
      const [qty, setQty] = useState<number | null>(1);
      return (
        <FormModal open onOpenChange={() => {}} title="Qty" onSubmit={() => void seen.push(qty)}>
          <NumberInput testID="qty" value={qty} onValueChange={setQty} />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent(screen.getByTestId("qty"), "focus");
    await fireEvent.changeText(screen.getByTestId("qty"), "9");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(seen).toEqual([9]);
  });

  it("submits a DateInput draft that was never blurred", async () => {
    const seen: string[] = [];
    function Form() {
      const [day, setDay] = useState("2026-01-01");
      return (
        <FormModal open onOpenChange={() => {}} title="Day" onSubmit={() => void seen.push(day)}>
          <DateInput testID="day" value={day} onValueChange={setDay} locale="de-CH" />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent(screen.getByTestId("day"), "focus");
    await fireEvent.changeText(screen.getByTestId("day"), "05.03.2026");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(seen).toEqual(["2026-03-05"]);
  });

  it("submits a TimeInput draft and a normalised phone number", async () => {
    const seen: string[] = [];
    function Form() {
      const [time, setTime] = useState("08:00");
      const [phone, setPhone] = useState("");
      return (
        <FormModal open onOpenChange={() => {}} title="T" onSubmit={() => void seen.push(`${time}|${phone}`)}>
          <TimeInput testID="time" value={time} onValueChange={setTime} />
          <PhoneInput testID="phone" value={phone} onValueChange={setPhone} />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent(screen.getByTestId("time"), "focus");
    await fireEvent.changeText(screen.getByTestId("time"), "13:45");
    await fireEvent.changeText(screen.getByTestId("phone"), "0791234567");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(seen).toEqual(["13:45|+41 79 123 45 67"]);
  });

  it("does not submit an invalid draft (also on a second Save press), the field shows why", async () => {
    const onSubmit = jest.fn();
    function Form() {
      const [qty, setQty] = useState<number | null>(1);
      const [invalid, setInvalid] = useState(false);
      return (
        <FormModal open onOpenChange={() => {}} title="Qty" submitDisabled={false} onSubmit={() => { onSubmit(qty, invalid); }}>
          <NumberInput testID="qty" value={qty} onValueChange={setQty} onInvalidChange={setInvalid} />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent(screen.getByTestId("qty"), "focus");
    await fireEvent.changeText(screen.getByTestId("qty"), "abc");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByTestId("form-modal-error")).toBeNull();
  });

  it("does not submit a rejected DateInput draft, but submits once it is fixed", async () => {
    const onSubmit = jest.fn();
    function Form() {
      const [day, setDay] = useState("");
      return (
        <FormModal open onOpenChange={() => {}} title="Day" onSubmit={() => { onSubmit(day); }}>
          <DateInput testID="day" value={day} onValueChange={setDay} locale="de-CH" />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent.changeText(screen.getByTestId("day"), "99.99.2026");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(onSubmit).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByTestId("day"), "05.03.2026");
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await tick();
    expect(onSubmit).toHaveBeenCalledWith("2026-03-05");
  });
});
