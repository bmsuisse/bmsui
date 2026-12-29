import { act, screen } from "@testing-library/react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { formatRelativeTime, relativeRefreshInterval } from "../../src/patterns/timestamp/formatRelativeTime";
import { Timestamp } from "../../src/patterns/timestamp/Timestamp";
import { renderThemed } from "../utils";

const NOW = new Date("2026-11-10T12:00:00Z");
const at = (s: number) => new Date(NOW.getTime() - s * 1000);

describe("formatRelativeTime", () => {
  it("uses the largest whole unit in the locale's wording", () => {
    expect(formatRelativeTime(at(3), NOW, "de-CH")).toBe("jetzt");
    expect(formatRelativeTime(at(5 * 60), NOW, "de-CH")).toBe("vor 5 Min.");
    expect(formatRelativeTime(at(3 * 3600), NOW, "de-CH", "long")).toBe("vor 3 Stunden");
    expect(formatRelativeTime(at(86400), NOW, "de-CH")).toBe("gestern");
    expect(formatRelativeTime(at(-2 * 86400), NOW, "en-US", "long")).toBe("in 2 days");
    expect(formatRelativeTime(at(-20), NOW, "en-US", "long")).toBe("now");
  });

  it("counts seconds, months and years", () => {
    expect(formatRelativeTime(at(45), NOW, "en-US", "long")).toBe("45 seconds ago");
    expect(formatRelativeTime(at(60 * 86400), NOW, "en-US", "long")).toBe("2 months ago");
    expect(formatRelativeTime(at(-400 * 86400), NOW, "en-US", "long")).toBe("in 1 year");
  });

  it("counts local calendar days, not elapsed 24h blocks, from one day on", () => {
    const monday = new Date(2026, 10, 9, 23, 30);
    expect(formatRelativeTime(monday, new Date(2026, 10, 11, 1, 0), "de-CH", "long")).toBe("vorgestern");
    expect(formatRelativeTime(monday, new Date(2026, 10, 10, 23, 45), "de-CH", "long")).toBe("gestern");
    expect(formatRelativeTime(monday, new Date(2026, 10, 10, 1, 30), "de-CH", "long")).toBe("vor 2 Stunden");
    expect(formatRelativeTime(new Date(2026, 10, 14, 1, 0), new Date(2026, 10, 11, 23, 0), "de-CH", "long")).toBe("in 3 Tagen");
    expect(formatRelativeTime(new Date(2026, 10, 12, 0, 30), new Date(2026, 10, 10, 23, 0), "de-CH", "long")).toBe("übermorgen");
  });

  it("refreshes quickly for seconds, then minutes, hours and at local midnight", () => {
    expect(relativeRefreshInterval(at(30), NOW)).toBe(10_000);
    expect(relativeRefreshInterval(at(10 * 60), NOW)).toBe(30_000);
    expect(relativeRefreshInterval(at(3 * 3600), NOW)).toBe(5 * 60_000);
    const late = new Date(2026, 10, 10, 23, 50);
    expect(relativeRefreshInterval(new Date(2026, 10, 8, 12, 0), late)).toBe(10 * 60_000 + 1_000);
    expect(relativeRefreshInterval(new Date(2026, 10, 8, 12, 0), new Date(2026, 10, 10, 8, 0))).toBe(60 * 60_000);
  });
});

describe("Timestamp", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders relative text, de-CH by default, with the full date in the accessible name", async () => {
    const value = new Date(NOW.getTime() - 5 * 60_000);
    await renderThemed(<Timestamp value={value} testID="ts" />);
    const full = new Intl.DateTimeFormat("de-CH", { dateStyle: "full", timeStyle: "medium" }).format(value);
    expect(screen.getByText("vor 5 Min.")).toBeTruthy();
    expect(screen.getByTestId("ts").props.accessibilityLabel).toBe(`vor 5 Min. (${full})`);
  });

  it("takes the locale from the provider or its own prop", async () => {
    const value = new Date(NOW.getTime() - 2 * 3600_000);
    await renderThemed(
      <BmsLocaleProvider locale="en-US">
        <Timestamp value={value} relativeStyle="long" />
      </BmsLocaleProvider>,
    );
    expect(screen.getByText("2 hours ago")).toBeTruthy();
    await renderThemed(<Timestamp value={value.toISOString()} locale="fr-CH" relativeStyle="long" tooltip={false} testID="fr" />);
    expect(screen.getByText("il y a 2 heures")).toBeTruthy();
    expect(screen.getByTestId("fr").props.accessibilityLabel).toBeUndefined();
  });

  it("refreshes live as time passes, and stops when live is off", async () => {
    const value = new Date(NOW.getTime() - 50_000).toISOString();
    const view = await renderThemed(<Timestamp value={value} locale="en-US" relativeStyle="long" />);
    expect(screen.getByText("50 seconds ago")).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(20_000);
    });
    expect(screen.getByText("1 minute ago")).toBeTruthy();
    await view.rerender(<Timestamp value={value} locale="en-US" relativeStyle="long" live={false} />);
    const before = screen.getByText(/ago/).props.children;
    await act(async () => {
      jest.advanceTimersByTime(10 * 60_000);
    });
    expect(screen.getByText(/ago/).props.children).toBe(before);
  });

  it("schedules one refresh timer while relative and live, and clears it on unmount", async () => {
    const set = jest.spyOn(globalThis, "setTimeout");
    const clear = jest.spyOn(globalThis, "clearTimeout");
    const view = await renderThemed(<Timestamp value={new Date(NOW.getTime() - 5_000)} />);
    const index = set.mock.calls.findIndex((call) => call[1] === 10_000);
    expect(index).toBeGreaterThanOrEqual(0);
    const handle = set.mock.results[index]!.value;
    await view.unmount();
    expect(clear).toHaveBeenCalledWith(handle);
    set.mockRestore();
    clear.mockRestore();
  });

  it("schedules no refresh timer for absolute formats, live={false} or invalid values", async () => {
    const set = jest.spyOn(globalThis, "setTimeout");
    await renderThemed(<Timestamp value={NOW} format="date" />);
    await renderThemed(<Timestamp value={new Date(NOW.getTime() - 5_000)} live={false} />);
    await renderThemed(<Timestamp value="nope" />);
    expect(set.mock.calls.some((call) => call[1] === 10_000)).toBe(false);
    set.mockRestore();
  });

  it("formats absolute values without an accessible-name override by default", async () => {
    const value = Date.UTC(2026, 2, 3, 8, 7);
    const expected = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("de-CH", o).format(value);
    await renderThemed(<Timestamp value={value} format="date" testID="ts" />);
    expect(screen.getByText(expected({ day: "2-digit", month: "2-digit", year: "numeric" }))).toBeTruthy();
    expect(screen.getByTestId("ts").props.accessibilityLabel).toBeUndefined();
    await renderThemed(<Timestamp value={value} format="time" />);
    expect(screen.getByText(expected({ hour: "2-digit", minute: "2-digit" }))).toBeTruthy();
    await renderThemed(<Timestamp value={value} format="datetime" tooltip testID="dt" animated />);
    expect(screen.getByTestId("dt").props.accessibilityLabel).toContain("2026");
  });

  it("lets an explicit accessibilityLabel and style through", async () => {
    await renderThemed(<Timestamp value={NOW} accessibilityLabel="Edited" style={{ margin: 1 }} testID="ts" />);
    expect(screen.getByTestId("ts").props.accessibilityLabel).toBe("Edited");
    expect(screen.getByTestId("ts")).toHaveStyle({ margin: 1 });
  });

  it("shows the invalid label for an unparseable value", async () => {
    await renderThemed(<Timestamp value="not a date" invalidLabel="unbekannt" testID="ts" accessibilityLabel="x" />);
    expect(screen.getByText("unbekannt")).toBeTruthy();
    await renderThemed(<Timestamp value={Number.NaN} style={{ margin: 1 }} />);
    expect(screen.getByText("—")).toBeTruthy();
  });
});

describe("Timestamp reference time", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("restarts from the current time when the value changes while not live", async () => {
    const themed = (value: Date) => (
      <BmsThemeProvider scheme="light">
        <Timestamp value={value} live={false} />
      </BmsThemeProvider>
    );
    const view = await renderThemed(<Timestamp value={new Date(NOW.getTime() - 5 * 60_000)} live={false} />);
    expect(screen.getByText("vor 5 Min.")).toBeTruthy();
    jest.setSystemTime(new Date(NOW.getTime() + 3600_000));
    await view.rerender(themed(new Date(NOW.getTime() + 3600_000 - 2 * 60_000)));
    expect(screen.getByText("vor 2 Min.")).toBeTruthy();
  });
});
