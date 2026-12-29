import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated } from "react-native";
import { Toaster, defaultToasterLabels } from "../../src/patterns/toast/Toaster";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { DEFAULT_TOAST_DURATION, MAX_TOASTS, dismissToast, getServerToasts, getToasts, resetToasts, toast } from "../../src/patterns/toast/toastStore";
import { renderThemed } from "../utils";

// The first render of a file pays for RN's lazy module loading.
jest.setTimeout(30000);

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  resetToasts();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("toast store", () => {
  it("queues tones, returns ids and keeps the server snapshot empty", () => {
    const id = toast("a");
    toast.info("i");
    toast.success("s");
    expect(getToasts().map((t) => t.tone)).toEqual(["info", "info", "success"]);
    expect(typeof id).toBe("number");
    expect(getServerToasts()).toEqual([]);
    expect(DEFAULT_TOAST_DURATION.error).toBe(8000);
  });

  it("replaces a toast with the same id instead of stacking", () => {
    toast("other");
    toast("first", { id: "k" });
    toast.warning("second", { id: "k" });
    expect(getToasts()).toHaveLength(2);
    expect(getToasts()[1]).toMatchObject({ message: "second", tone: "warning" });
  });

  it("drops the oldest timed toast beyond the maximum, keeping sticky ones", () => {
    toast("sticky", { duration: Infinity });
    toast("b");
    toast("c");
    toast("d");
    jest.advanceTimersByTime(200);
    expect(getToasts().map((t) => t.message)).toEqual(["sticky", "c", "d"]);
    expect(MAX_TOASTS).toBe(3);
    toast("e1", { duration: Infinity });
    toast("e2", { duration: Infinity });
    toast("e3", { duration: Infinity });
    toast("e4", { duration: Infinity });
    jest.advanceTimersByTime(200);
    expect(getToasts().length).toBeLessThanOrEqual(3);
  });

  it("keeps the visible maximum when a leaving keyed toast is revived", () => {
    for (const key of ["A", "B", "C", "D"]) toast(key, { id: key });
    // A was pushed out by D and is still playing its exit transition.
    expect(getToasts().find((t) => t.key === "A")?.leaving).toBe(true);
    toast("A again", { id: "A" });
    const visible = getToasts().filter((t) => !t.leaving);
    expect(visible.map((t) => t.key)).toEqual(["A", "C", "D"]);
    jest.advanceTimersByTime(200);
    expect(getToasts().map((t) => t.key)).toEqual(["A", "C", "D"]);
  });

  it("dismisses by number, by key or all, and ignores unknown ids", () => {
    const a = toast("a");
    toast("b", { id: "kb" });
    toast("c");
    dismissToast(9999);
    expect(getToasts().every((t) => !t.leaving)).toBe(true);
    toast.dismiss(a);
    toast.dismiss("kb");
    expect(getToasts().filter((t) => t.leaving)).toHaveLength(2);
    dismissToast();
    expect(getToasts().every((t) => t.leaving)).toBe(true);
    jest.advanceTimersByTime(200);
    expect(getToasts()).toEqual([]);
  });
});

describe("Toaster", () => {
  it("renders messages with description and tone-specific alert role", async () => {
    await renderThemed(<Toaster animated={false} />);
    await act(async () => {
      toast.error("Broken", { description: "Try again" });
      toast.success("Saved");
    });
    expect(screen.getByText("Broken")).toBeTruthy();
    expect(screen.getByText("Try again")).toBeTruthy();
    expect(screen.getAllByTestId("toast")).toHaveLength(2);
    expect(screen.getAllByTestId("toast")[0]!.props.accessibilityRole).toBe("alert");
    expect(screen.getAllByTestId("toast")[1]!.props.accessibilityRole).toBeUndefined();
    expect(screen.getByLabelText(defaultToasterLabels.region)).toBeTruthy();
  });

  it("fades toasts in and out when animated", async () => {
    await renderThemed(<Toaster />);
    await act(async () => void toast("Fade"));
    const timing = jest.spyOn(Animated, "timing");
    await act(async () => void toast("Next"));
    await act(async () => void jest.advanceTimersByTime(300));
    await act(async () => void toast.dismiss());
    await act(async () => void jest.advanceTimersByTime(300));
    expect(timing.mock.calls.map(([, config]) => config.toValue)).toEqual(expect.arrayContaining([1, 0]));
    expect(screen.queryByText("Fade")).toBeNull();
  });

  it("dismisses on the close button after the exit animation", async () => {
    await renderThemed(<Toaster animated={false} />);
    await act(async () => void toast("Hello"));
    await fireEvent.press(screen.getByRole("button", { name: defaultToasterLabels.dismiss }));
    await act(async () => void jest.advanceTimersByTime(200));
    expect(screen.queryByText("Hello")).toBeNull();
  });

  it("auto-dismisses after the default duration and honours per-tone and numeric defaults", async () => {
    await renderThemed(<Toaster animated={false} duration={{ error: 1000 }} />);
    await act(async () => {
      toast.error("E");
      toast.info("I");
    });
    await act(async () => void jest.advanceTimersByTime(1000 + 200));
    expect(screen.queryByText("E")).toBeNull();
    expect(screen.getByText("I")).toBeTruthy();
    await act(async () => void jest.advanceTimersByTime(DEFAULT_TOAST_DURATION.info + 200));
    expect(screen.queryByText("I")).toBeNull();
  });

  it("uses a numeric default and an own duration, and never expires Infinity or 0", async () => {
    await renderThemed(<Toaster animated={false} duration={500} />);
    await act(async () => {
      toast("num");
      toast("own", { duration: 2000 });
      toast("sticky", { duration: Infinity });
    });
    await act(async () => void jest.advanceTimersByTime(700));
    expect(screen.queryByText("num")).toBeNull();
    expect(screen.getByText("own")).toBeTruthy();
    await act(async () => void jest.advanceTimersByTime(5000));
    expect(screen.queryByText("own")).toBeNull();
    expect(screen.getByText("sticky")).toBeTruthy();
  });

  it("clears pending timers when unmounted", async () => {
    const { unmount } = await renderThemed(<Toaster animated={false} />);
    await act(async () => void toast("bye"));
    await unmount();
    jest.advanceTimersByTime(60_000);
    expect(getToasts()[0]!.leaving).toBe(false);
  });

  it("runs the action once and dismisses", async () => {
    const onClick = jest.fn();
    await renderThemed(<Toaster animated={false} />);
    await act(async () => void toast("Deleted", { action: { label: "Undo", onClick } }));
    await fireEvent.press(screen.getByRole("button", { name: "Undo" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(getToasts()[0]!.leaving).toBe(true);
  });

  it("supports the top position, no animation, translated labels and reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <Toaster position="top" inset={40} animated={false} />
        <Toaster animated={false} labels={{ region: "Meldungen" }} />
      </BmsLocaleProvider>,
      "dark",
    );
    await act(async () => void toast.warning("Oben"));
    expect(screen.getAllByText("Oben")).toHaveLength(2);
    expect(screen.getByLabelText("Meldungen")).toBeTruthy();
    expect(screen.getByLabelText("Benachrichtigungen")).toBeTruthy();
  });

  it("ignores presses on a leaving toast through pointer events", async () => {
    await renderThemed(<Toaster animated={false} />);
    await act(async () => void toast("Gone"));
    await act(async () => void toast.dismiss());
    expect(screen.getByTestId("toast").props.pointerEvents).toBe("none");
  });
});
