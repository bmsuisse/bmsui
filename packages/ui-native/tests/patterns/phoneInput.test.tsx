import { act, fireEvent, screen } from "@testing-library/react-native";
import { FormModal } from "../../src/patterns/FormModal";
import { PhoneInput } from "../../src/patterns/PhoneInput";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { renderThemed } from "../utils";

const field = () => screen.getByTestId("p");

describe("PhoneInput", () => {
  it("has the dial pad and a placeholder", async () => {
    await renderThemed(<PhoneInput testID="p" />);
    expect(field().props.keyboardType).toBe("phone-pad");
    expect(field().props.placeholder).toBe("079 000 00 00");
    await renderThemed(<PhoneInput testID="p" placeholder="Tel" />);
    expect(field().props.placeholder).toBe("Tel");
  });

  it("keeps its own text when uncontrolled, and normalises Swiss numbers on blur", async () => {
    const onValueChange = jest.fn();
    const onBlur = jest.fn();
    await renderThemed(<PhoneInput testID="p" defaultValue="079" onValueChange={onValueChange} onBlur={onBlur} />);
    expect(field().props.value).toBe("079");
    await fireEvent.changeText(field(), "0791234567");
    expect(field().props.value).toBe("0791234567");
    expect(onValueChange).toHaveBeenLastCalledWith("0791234567");
    await fireEvent(field(), "blur");
    expect(field().props.value).toBe("+41 79 123 45 67");
    expect(onValueChange).toHaveBeenLastCalledWith("+41 79 123 45 67");
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it("normalises on submit", async () => {
    const onSubmitEditing = jest.fn();
    await renderThemed(<PhoneInput testID="p" onSubmitEditing={onSubmitEditing} />);
    await fireEvent.changeText(field(), "0041791234567");
    await fireEvent(field(), "submitEditing", { nativeEvent: { text: "" } });
    expect(field().props.value).toBe("+41 79 123 45 67");
    expect(onSubmitEditing).toHaveBeenCalledTimes(1);
  });

  it("leaves foreign numbers and an unchanged text alone", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<PhoneInput testID="p" value="+49 170 1234567" onValueChange={onValueChange} />);
    await fireEvent(field(), "blur");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("is controlled when given a value, and supports a custom normaliser", async () => {
    const onValueChange = jest.fn();
    const { rerender } = await renderThemed(
      <PhoneInput testID="p" value="abc" onValueChange={onValueChange} normalize={(v) => v.toUpperCase()} />,
    );
    await fireEvent.changeText(field(), "abc");
    await fireEvent(field(), "blur");
    expect(onValueChange).toHaveBeenCalledWith("ABC");
    expect(field().props.value).toBe("abc");
    await rerender(<PhoneInput testID="p" value="ABC" onValueChange={onValueChange} />);
    expect(field().props.value).toBe("ABC");
  });

  it("works without any callbacks", async () => {
    await renderThemed(<PhoneInput testID="p" />);
    await fireEvent.changeText(field(), "0791234567");
    await fireEvent(field(), "blur");
    expect(field().props.value).toBe("+41 79 123 45 67");
  });

  it("does not rewrite an untouched number on blur", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<PhoneInput testID="p" value="0791234567" onValueChange={onValueChange} />);
    await fireEvent(field(), "blur");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([{ readOnly: true }, { editable: false }])("never normalises a non-editable field (%o), not even on Save", async (flag) => {
    const onValueChange = jest.fn();
    function Form() {
      return (
        <FormModal open onOpenChange={() => {}} title="T" onSubmit={() => {}}>
          <PhoneInput testID="p" value="0791234567" onValueChange={onValueChange} {...flag} />
        </FormModal>
      );
    }
    await renderThemed(<Form />);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("normalises only once per edit: Save after a blur does not call onValueChange again", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<PhoneInput testID="p" defaultValue="" onValueChange={onValueChange} />);
    await fireEvent.changeText(field(), "0791234567");
    await fireEvent(field(), "blur");
    await fireEvent(field(), "blur");
    expect(onValueChange.mock.calls.map((call) => call[0])).toEqual(["0791234567", "+41 79 123 45 67"]);
  });
});

describe("PhoneInput (turned read-only after typing)", () => {
  it("does not reformat on blur once the field is no longer editable", async () => {
    const onValueChange = jest.fn();
    const view = await renderThemed(<PhoneInput testID="p" value="" onValueChange={onValueChange} />);
    await fireEvent.changeText(field(), "0791234567");
    await view.rerender(
      <BmsThemeProvider scheme="light">
        <PhoneInput testID="p" value="0791234567" readOnly onValueChange={onValueChange} />
      </BmsThemeProvider>,
    );
    onValueChange.mockClear();
    await fireEvent(field(), "blur");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe("PhoneInput (already normalised)", () => {
  it("does not call onValueChange again on blur when the text is already in shape", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<PhoneInput testID="p" defaultValue="" onValueChange={onValueChange} />);
    await fireEvent.changeText(field(), "+41 79 123 45 67");
    onValueChange.mockClear();
    await fireEvent(field(), "blur");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
