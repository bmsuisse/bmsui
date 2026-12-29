import { fireEvent, screen } from "@testing-library/react-native";
import { createRef } from "react";
import type { ComponentRef } from "react";
import { Text as RNText, TextInput } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { SearchBar } from "../../src/patterns/SearchBar";
import { renderThemed } from "../utils";

describe("SearchBar", () => {
  it("reports typing and has a search keyboard", async () => {
    const onChange = jest.fn();
    await renderThemed(<SearchBar testID="s" value="" onChange={onChange} placeholder="Search" />);
    const input = screen.getByTestId("s");
    await fireEvent.changeText(input, "abc");
    expect(onChange).toHaveBeenCalledWith("abc");
    expect(input.props.returnKeyType).toBe("search");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("clears through onChange(\"\") by default and through onClear when given", async () => {
    const onChange = jest.fn();
    const { rerender } = await renderThemed(<SearchBar testID="s" value="abc" onChange={onChange} />);
    await fireEvent.press(screen.getByRole("button", { name: "Clear search" }));
    expect(onChange).toHaveBeenCalledWith("");
    const onClear = jest.fn();
    await rerender(<SearchBar testID="s" value="abc" onChange={onChange} onClear={onClear} />);
    await fireEvent.press(screen.getByTestId("s-clear"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("hides the clear button with onClear=false and takes a custom label or the locale's", async () => {
    await renderThemed(<SearchBar value="abc" onChange={() => {}} onClear={false} />);
    expect(screen.queryByRole("button")).toBeNull();
    await renderThemed(<SearchBar value="abc" onChange={() => {}} clearLabel="Leeren" />);
    expect(screen.getByRole("button", { name: "Leeren" })).toBeTruthy();
    await renderThemed(
      <BmsLocaleProvider locale="de-CH">
        <SearchBar value="abc" onChange={() => {}} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByRole("button")).toBeTruthy();
  });

  it("shows a spinner while loading", async () => {
    await renderThemed(<SearchBar testID="s" value="" onChange={() => {}} loading />);
    expect(screen.getByTestId("s-loading")).toBeTruthy();
    await renderThemed(<SearchBar value="" onChange={() => {}} loading />);
  });

  it("renders actions", async () => {
    await renderThemed(<SearchBar value="" onChange={() => {}} actions={<RNText>cam</RNText>} />);
    expect(screen.getByText("cam")).toBeTruthy();
  });

  it("shows an error with retry, preferring message, then title, then the unknown text", async () => {
    const onRetry = jest.fn();
    const { rerender } = await renderThemed(<SearchBar testID="s" value="" onChange={() => {}} error="Offline" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Offline");
    expect(screen.getByTestId("s").props["aria-invalid"]).toBe(true);
    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    await rerender(<SearchBar value="" onChange={() => {}} error={{ title: "Down" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Down");
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    await rerender(<SearchBar value="" onChange={() => {}} error={{ details: "stack" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Unknown error");
  });

  it("forwards the ref and merges style", async () => {
    const ref = createRef<ComponentRef<typeof TextInput>>();
    await renderThemed(<SearchBar ref={ref} testID="s" value="" onChange={() => {}} style={{ width: 120 }} />);
    expect(ref.current).toBeTruthy();
    expect(screen.getByTestId("s")).toHaveStyle({ width: 120, flex: 1 });
  });
});

describe("SearchBar read-only", () => {
  it.each([{ readOnly: true }, { editable: false }])("hides the clear button for %o", async (extra) => {
    await renderThemed(<SearchBar testID="s" value="abc" onChange={() => {}} {...extra} />);
    expect(screen.queryByTestId("s-clear")).toBeNull();
  });

  it("keeps the clear button when readOnly={false} overrides editable={false}", async () => {
    await renderThemed(<SearchBar testID="s" value="abc" onChange={() => {}} editable={false} readOnly={false} />);
    expect(screen.getByTestId("s-clear")).toBeTruthy();
  });
});
