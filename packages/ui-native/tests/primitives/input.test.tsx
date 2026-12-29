import { fireEvent, screen } from "@testing-library/react-native";
import { Input } from "../../src/primitives/input";
import { renderThemed } from "../utils";

describe("Input", () => {
  it("passes text changes through", async () => {
    const onChangeText = jest.fn();
    await renderThemed(<Input placeholder="Name" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByPlaceholderText("Name"), "Ada");
    expect(onChangeText).toHaveBeenCalledWith("Ada");
  });

  it("keeps focus/blur callbacks and highlights while focused", async () => {
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await renderThemed(<Input placeholder="Name" onFocus={onFocus} onBlur={onBlur} />);
    const input = screen.getByPlaceholderText("Name");
    await fireEvent(input, "focus");
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(input).toHaveStyle({ borderColor: "#2e4a62" });
    await fireEvent(input, "blur");
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(input).toHaveStyle({ borderColor: "#dcdfe4" });
  });

  it("works without focus callbacks", async () => {
    await renderThemed(<Input placeholder="Name" />);
    await fireEvent(screen.getByPlaceholderText("Name"), "focus");
    await fireEvent(screen.getByPlaceholderText("Name"), "blur");
  });

  it("marks invalid and non-editable inputs", async () => {
    await renderThemed(<Input placeholder="A" invalid editable={false} />);
    const input = screen.getByPlaceholderText("A");
    expect(input).toHaveStyle({ borderColor: "#d8151e", opacity: 0.5 });
    expect(input.props["aria-invalid"]).toBe(true);
  });
});
