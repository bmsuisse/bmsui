import { fireEvent, screen } from "@testing-library/react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { ErrorState, InlineError, defaultErrorStateLabels } from "../../src/patterns/ErrorState";
import { renderThemed } from "../utils";

describe("ErrorState", () => {
  it("renders nothing without an error", async () => {
    await renderThemed(<ErrorState error={undefined} />);
    expect(screen.queryByTestId("error-state")).toBeNull();
  });

  it("shows the default title and the message of a string error", async () => {
    await renderThemed(<ErrorState error="Server down" />);
    expect(screen.getByTestId("error-state")).toHaveProp("accessibilityRole", "alert");
    expect(screen.getByText(defaultErrorStateLabels.title)).toBeTruthy();
    expect(screen.getByText("Server down")).toBeTruthy();
    expect(screen.queryByText("Retry")).toBeNull();
  });

  it("prefers the title of an error info and translates labels", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <ErrorState error={{ title: "Eigener Titel" }} onRetry={() => {}} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByText("Eigener Titel")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Erneut versuchen" })).toBeTruthy();
  });

  it("falls back to the translated unknown error", async () => {
    await renderThemed(<ErrorState error={{} as never} />);
    expect(screen.getByText("Unknown error")).toBeTruthy();
  });

  it("calls onRetry and applies retryProps and labels", async () => {
    const onRetry = jest.fn();
    await renderThemed(
      <ErrorState
        error="x"
        onRetry={onRetry}
        labels={{ retry: "Again" }}
        retryProps={{ testID: "retry", style: { margin: 2 } }}
      />,
    );
    await fireEvent.press(screen.getByTestId("retry"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Again")).toBeTruthy();
  });

  it("retry works without retryProps", async () => {
    const onRetry = jest.fn();
    await renderThemed(<ErrorState error="x" onRetry={onRetry} />);
    await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("toggles technical details of an Error", async () => {
    const error = new Error("Boom");
    error.stack = "Error: Boom\n  at x";
    await renderThemed(<ErrorState error={error} />);
    expect(screen.queryByTestId("error-state-details")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Show details" }));
    expect(screen.getByTestId("error-state-details")).toHaveTextContent(/Error: Boom/);
    await fireEvent.press(screen.getByRole("button", { name: "Show details" }));
    expect(screen.queryByTestId("error-state-details")).toBeNull();
  });

  it("renders the compact variant in both schemes", async () => {
    for (const scheme of ["light", "dark"] as const) {
      const { unmount } = await renderThemed(
        <ErrorState error={{ message: "m" }} variant="compact" style={{ margin: 1 }} testID="e" />,
        scheme,
      );
      expect(screen.getByTestId("e")).toBeTruthy();
      await unmount();
    }
  });

  it("renders a block error without message", async () => {
    await renderThemed(<ErrorState error={{ title: "T" }} />);
    expect(screen.getByText("T")).toBeTruthy();
  });
});

describe("InlineError", () => {
  it("renders nothing without an error", async () => {
    await renderThemed(<InlineError error={null} />);
    expect(screen.queryByTestId("inline-error")).toBeNull();
  });

  it("shows message, else title, else the default title", async () => {
    const { rerender } = await renderThemed(<InlineError error="msg" />);
    expect(screen.getByText("msg")).toBeTruthy();
    await rerender(<InlineError error={{ title: "ttl" }} />);
    expect(screen.getByText("ttl")).toBeTruthy();
    await rerender(<InlineError error={{ details: "d" }} />);
    expect(screen.getByText(defaultErrorStateLabels.title)).toBeTruthy();
  });

  it("truncates to one line unless wrap is set", async () => {
    const { rerender } = await renderThemed(<InlineError error="long" />);
    expect(screen.getByText("long")).toHaveProp("numberOfLines", 1);
    await rerender(<InlineError error="long" wrap />);
    expect(screen.getByText("long").props.numberOfLines).toBeUndefined();
  });

  it("retries with label override, retryProps and style", async () => {
    const onRetry = jest.fn();
    await renderThemed(
      <InlineError error="x" onRetry={onRetry} labels={{ retry: "Go" }} retryProps={{ testID: "r" }} style={{ margin: 1 }} />,
    );
    await fireEvent.press(screen.getByTestId("r"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Go")).toBeTruthy();
  });
});
