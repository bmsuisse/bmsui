import { fireEvent, screen } from "@testing-library/react-native";
import { PhoneInput } from "../../src/patterns/PhoneInput";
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
});
