import { useState } from "react";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Keyboard } from "react-native";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { Combobox } from "../../src/patterns/combobox/Combobox";
import type { ComboboxOption } from "../../src/patterns/combobox/Combobox";
import { renderThemed } from "../utils";

const options: ComboboxOption[] = [
  { value: "bern", label: "Bern" },
  { value: "basel", label: "Basel", disabled: true },
  { value: "zurich", label: "Zürich" },
];

const open = async () => fireEvent.press(screen.getByTestId("cb"));

describe("Combobox trigger", () => {
  it("shows the placeholder, then the selected label", async () => {
    await renderThemed(<Combobox options={options} value={null} onChange={() => {}} testID="cb" accessibilityLabel="City" />);
    expect(screen.getByText("Select…")).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "City" })).toBeTruthy();
    await renderThemed(<Combobox options={options} value="zurich" onChange={() => {}} testID="cb" style={{ margin: 1 }} />);
    expect(screen.getByText("Zürich")).toBeTruthy();
    expect(screen.getByTestId("cb").props.accessibilityValue).toEqual({ text: "Zürich" });
  });

  it("uses a custom placeholder, translated defaults and selectedLabel for unknown values", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} placeholder="City" testID="cb" />);
    expect(screen.getByText("City")).toBeTruthy();
    await renderThemed(<Combobox options={options} value="gone" selectedLabel="Genf" onChange={() => {}} testID="cb" />);
    expect(screen.getByText("Genf")).toBeTruthy();
    await renderThemed(<Combobox options={options} value="gone" onChange={() => {}} testID="cb" />);
    expect(screen.getByText("Select…")).toBeTruthy();
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <Combobox options={options} onChange={() => {}} testID="cb" />
      </BmsLocaleProvider>,
    );
    expect(screen.queryByText("Select…")).toBeNull();
  });

  it("shows the loading message and disables the trigger while loading", async () => {
    await renderThemed(<Combobox options={[]} onChange={() => {}} loading testID="cb" />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(screen.getByTestId("cb")).toBeDisabled();
    await renderThemed(<Combobox options={[]} onChange={() => {}} loading loadingMessage="Lade…" value="x" selectedLabel="X" testID="cb" />);
    expect(screen.getByText("Lade…")).toBeTruthy();
    expect(screen.queryByTestId("cb-clear")).toBeNull();
  });

  it("is disabled", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} disabled testID="cb" />);
    expect(screen.getByTestId("cb")).toBeDisabled();
    expect(screen.queryByTestId("cb-search", { includeHiddenElements: true })).toBeNull();
  });

  it("clears the selection with the x button, unless clearable is off", async () => {
    const onChange = jest.fn();
    await renderThemed(<Combobox options={options} value="bern" onChange={onChange} testID="cb" />);
    await fireEvent.press(screen.getByRole("button", { name: "Clear selection" }));
    expect(onChange).toHaveBeenCalledWith(null);
    await renderThemed(<Combobox options={options} value="bern" onChange={onChange} clearable={false} testID="cb" />);
    expect(screen.queryByTestId("cb-clear")).toBeNull();
    await renderThemed(<Combobox options={options} value="" onChange={onChange} testID="cb" />);
    expect(screen.queryByTestId("cb-clear")).toBeNull();
  });
});

describe("Combobox list", () => {
  it("opens a modal with the options, selects one and closes", async () => {
    const onChange = jest.fn();
    await renderThemed(<Combobox options={options} value="bern" onChange={onChange} placeholder="City" testID="cb" />);
    expect(screen.queryByText("Zürich")).toBeNull();
    await open();
    expect(screen.getByTestId("cb").props.accessibilityState.expanded).toBe(true);
    expect(screen.getByRole("radio", { name: "Bern" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Basel" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("radio", { name: "Zürich" }));
    expect(onChange).toHaveBeenCalledWith("zurich");
    expect(screen.queryByRole("radio", { name: "Zürich" })).toBeNull();
  });

  it("does not select a disabled option", async () => {
    const onChange = jest.fn();
    await renderThemed(<Combobox options={options} onChange={onChange} testID="cb" />);
    await open();
    await fireEvent.press(screen.getByRole("radio", { name: "Basel" }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("closes through the backdrop, the x button and Android back", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" bottomInset={20} />);
    await open();
    await fireEvent.press(screen.getByTestId("cb-backdrop"));
    expect(screen.queryByRole("radio", { name: "Bern" })).toBeNull();
    await open();
    await fireEvent.press(screen.getAllByRole("button", { name: "Close" })[1]!);
    expect(screen.queryByRole("radio", { name: "Bern" })).toBeNull();
    await open();
    await fireEvent(screen.getByRole("radio", { name: "Bern" }), "requestClose");
    expect(screen.queryByRole("radio", { name: "Bern" })).toBeNull();
  });

  it("filters by label while typing and resets the search on reopen", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" searchPlaceholder="Find" />);
    await open();
    expect(screen.getByPlaceholderText("Find")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("cb-search"), " ZÜ ");
    expect(screen.getByRole("radio", { name: "Zürich" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Bern" })).toBeNull();
    await fireEvent.press(screen.getByTestId("cb-backdrop"));
    await open();
    expect(screen.getByRole("radio", { name: "Bern" })).toBeTruthy();
  });

  it("shows the empty message for no matches, custom or default", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" />);
    await open();
    await fireEvent.changeText(screen.getByTestId("cb-search"), "nope");
    expect(screen.getByText("No matches.")).toBeTruthy();
    await renderThemed(<Combobox options={[]} onChange={() => {}} testID="cb" emptyMessage="Nothing here" />);
    await open();
    expect(screen.getByText("Nothing here")).toBeTruthy();
  });

  it("hides the search field when searchable is false and lists options as is", async () => {
    const onSearchChange = jest.fn();
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" searchable={false} onSearchChange={onSearchChange} />);
    await open();
    expect(screen.queryByTestId("cb-search")).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(onSearchChange).not.toHaveBeenCalled();
  });

  it("is server-driven with onSearchChange: no local filtering, called on open and on every keystroke", async () => {
    const onSearchChange = jest.fn();
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" onSearchChange={onSearchChange} />);
    await open();
    expect(onSearchChange).toHaveBeenLastCalledWith("");
    await fireEvent.changeText(screen.getByTestId("cb-search"), "zz");
    expect(onSearchChange).toHaveBeenLastCalledWith("zz");
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("renders group headers once per group with labels, falling back to the key", async () => {
    const grouped: ComboboxOption[] = [
      { value: "a", label: "Anna", group: "sales" },
      { value: "b", label: "Beat", group: "sales" },
      { value: "c", label: "Chiara", group: "ops" },
      { value: "e", label: "Eva", group: "ops", data: { email: "e@x.ch" } },
      { value: "d", label: "Dario" },
    ];
    await renderThemed(<Combobox options={grouped} onChange={() => {}} testID="cb" groupLabels={{ sales: "Sales team" }} />);
    await open();
    expect(screen.getAllByRole("header").map((h) => h.props.children)).toEqual(["Sales team", "ops"]);
    await fireEvent.changeText(screen.getByTestId("cb-search"), "chi");
    expect(screen.getAllByRole("header")).toHaveLength(1);
  });

  it("shows a failed options fetch with Retry instead of the options", async () => {
    const onRetry = jest.fn();
    await renderThemed(<Combobox options={[]} onChange={() => {}} testID="cb" error="Network down" onRetry={onRetry} />);
    await open();
    expect(screen.getByText("Network down")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("No matches.")).toBeNull();
  });

  it("shows an error without Retry, falling back to the title and the unknown message", async () => {
    await renderThemed(<Combobox options={[]} onChange={() => {}} testID="cb" error={{ title: "Broken" }} />);
    await open();
    expect(screen.getByText("Broken")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    await renderThemed(<Combobox options={[]} onChange={() => {}} testID="cb" error={{ details: "x" }} />);
    await open();
    expect(screen.getByText("Unknown error")).toBeTruthy();
  });

  it("works without a testID", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} />);
    await fireEvent.press(screen.getByRole("combobox"));
    expect(screen.getByRole("radio", { name: "Bern" })).toBeTruthy();
    await renderThemed(<Combobox options={options} value="bern" onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Clear selection" })).toBeTruthy();
  });

  it("lifts the list above the keyboard", async () => {
    let show: ((event: { endCoordinates: { height: number } }) => void) | undefined;
    jest.spyOn(Keyboard, "addListener").mockImplementation(((name: string, handler: never) => {
      if (name === "keyboardDidShow") show = handler;
      return { remove: jest.fn() };
    }) as never);
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" bottomInset={20} />);
    await open();
    await act(async () => show?.({ endCoordinates: { height: 300 } }));
    expect(screen.getByTestId("cb-panel")).toHaveStyle({ marginBottom: 300, paddingBottom: 0 });
  });
});

describe("Combobox review fixes", () => {
  afterEach(() => jest.restoreAllMocks());

  it("hides cached options while an error is shown", async () => {
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" error="Network down" />);
    await open();
    expect(screen.getByText("Network down")).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("does not select when it became inactive while open", async () => {
    const onChange = jest.fn();
    const view = await renderThemed(<Combobox options={options} onChange={onChange} testID="cb" />);
    await open();
    await view.rerender(
      <BmsThemeProvider scheme="light">
        <Combobox options={options} onChange={onChange} testID="cb" disabled />
      </BmsThemeProvider>,
    );
    await fireEvent.press(screen.getAllByRole("radio")[0]!);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("opens without animation under reduce motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(<Combobox options={options} onChange={() => {}} testID="cb" />);
    await act(async () => {});
    await open();
    expect(screen.getAllByRole("radio").length).toBeGreaterThan(0);
  });
});

describe("Combobox multiple", () => {
  const grouped: ComboboxOption[] = [
    { value: "bern", label: "Bern", group: "ch" },
    { value: "basel", label: "Basel", group: "ch", disabled: true },
    { value: "zurich", label: "Zürich", group: "ch" },
    { value: "wien", label: "Wien", group: "at" },
  ];
  const Multi = ({ initial = [], ...rest }: { initial?: string[] } & Partial<React.ComponentProps<typeof Combobox>>) => {
    const [value, setValue] = useState<string[]>(initial);
    return (
      <Combobox
        {...(rest as object)}
        multiple
        options={grouped}
        groupLabels={{ ch: "Schweiz" }}
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
        testID="cb"
      />
    );
  };
  const onChange = jest.fn();
  beforeEach(() => onChange.mockClear());

  it("summarises the selection on the trigger: placeholder, label, count", async () => {
    await renderThemed(<Multi />);
    expect(screen.getByText("Select…")).toBeTruthy();
    await renderThemed(<Multi initial={["bern"]} />);
    expect(screen.getByText("Bern")).toBeTruthy();
    await renderThemed(<Multi initial={["bern", "wien"]} />);
    expect(screen.getByText("2 selected")).toBeTruthy();
    await renderThemed(<Combobox multiple options={[]} value={["x"]} selectedLabel="X" onChange={() => {}} testID="cb" />);
    expect(screen.getByText("X")).toBeTruthy();
    await renderThemed(<Combobox multiple options={[]} onChange={() => {}} testID="cb" />);
    expect(screen.getByText("Select…")).toBeTruthy();
  });

  it("toggles options and keeps the list open", async () => {
    await renderThemed(<Multi />);
    await open();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Bern" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "Wien" }));
    expect(onChange).toHaveBeenLastCalledWith(["bern", "wien"]);
    expect(screen.getByRole("checkbox", { name: "Wien", checked: true })).toBeTruthy();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Bern" }));
    expect(onChange).toHaveBeenLastCalledWith(["wien"]);
    expect(screen.getByRole("checkbox", { name: "Zürich" })).toBeTruthy();
  });

  it("selects and clears a whole group through its header (disabled members stay out)", async () => {
    await renderThemed(<Multi initial={["bern"]} />);
    await open();
    const header = () => screen.getByRole("checkbox", { name: "Select all of Schweiz" });
    expect(header().props.accessibilityState.checked).toBe("mixed");
    await fireEvent.press(header());
    expect(onChange).toHaveBeenLastCalledWith(["bern", "zurich"]);
    expect(header().props.accessibilityState.checked).toBe(true);
    await fireEvent.press(header());
    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(header().props.accessibilityState.checked).toBe(false);
  });

  it("clears every value with the x button and disables group rows while inactive", async () => {
    await renderThemed(<Multi initial={["bern", "wien"]} />);
    await fireEvent.press(screen.getByTestId("cb-clear"));
    expect(onChange).toHaveBeenLastCalledWith([]);
    await renderThemed(<Multi disabled />);
    expect(screen.queryByTestId("cb-clear")).toBeNull();
  });

  it("a group with only disabled options has a disabled header", async () => {
    await renderThemed(
      <Combobox multiple options={[{ value: "a", label: "A", group: "g", disabled: true }]} onChange={() => {}} testID="cb" />,
    );
    await open();
    expect(screen.getByRole("checkbox", { name: "Select all of g" }).props.accessibilityState.disabled).toBe(true);
  });
});
