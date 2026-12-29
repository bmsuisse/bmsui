import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Profiler, memo, useState } from "react";
import { AccessibilityInfo, FlatList, Keyboard, Pressable, Text, View } from "react-native";
import { useKeyboardOffset } from "../../src/hooks/useKeyboardOffset";
import { useReducedMotion } from "../../src/hooks/useReducedMotion";
import { DialogPanel } from "../../src/primitives/dialog";
import { SheetPanel } from "../../src/primitives/sheet";
import { Skeleton } from "../../src/primitives/skeleton";
import { ResultCard, ResultList } from "../../src/patterns/result-card/ResultCard";
import { SearchBar } from "../../src/patterns/SearchBar";
import { Toaster } from "../../src/patterns/toast/Toaster";
import { resetToasts, toast } from "../../src/patterns/toast/toastStore";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { report } from "./measure";

// Memory and responsiveness, as far as jest can see them: what stays mounted, what leaks, how many commits a keystroke costs.
// Device RAM/frame rate need a profiler on a real phone; these tests guard the JS side that decides them.

function forceGc(): void {
  // jest's sandbox hides `gc`; v8 flags + a fresh vm context bring it back.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("v8").setFlagsFromString("--expose-gc");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require("vm").runInNewContext("gc")();
}

const themed = (node: React.ReactNode) => <BmsThemeProvider scheme="light">{node}</BmsThemeProvider>;

describe("what stays mounted", () => {
  it("closed Dialog and Sheet mount none of their children", async () => {
    let rendered = 0;
    const Heavy = () => {
      rendered++;
      return <Text>heavy</Text>;
    };
    await render(
      themed(
        <>
          <DialogPanel open={false} onOpenChange={() => {}} title="d">
            <Heavy />
          </DialogPanel>
          <SheetPanel open={false} onOpenChange={() => {}} title="s">
            <Heavy />
          </SheetPanel>
        </>,
      ),
    );
    expect(rendered).toBe(0);
  });

  it("a 1000-row ResultList mounts one window of rows, not the list", async () => {
    let mounted = 0;
    const Row = memo(function Row({ title }: { title: string }) {
      mounted++;
      return <ResultCard title={title} />;
    });
    const rows = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), title: `Row ${i}` }));
    await render(
      themed(<ResultList accessibilityLabel="Hits" data={rows} keyExtractor={(row) => row.id} renderItem={({ item }) => <Row title={item.title} />} />),
    );
    expect(mounted).toBeLessThanOrEqual(20);
  });
});

describe("leaks", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    resetToasts();
  });

  it("releases every Keyboard and AccessibilityInfo subscription on unmount", async () => {
    const remove = jest.fn();
    const keyboard = jest.spyOn(Keyboard, "addListener").mockReturnValue({ remove } as never);
    const a11y = jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove } as never);
    function Probe() {
      useKeyboardOffset();
      useReducedMotion();
      return null;
    }
    const cycle = async () => {
      const { unmount } = await render(<Probe />);
      await act(async () => unmount());
    };
    await cycle(); // RN may subscribe once on first use; measure steady state
    const adds = () => keyboard.mock.calls.length + a11y.mock.calls.length;
    const addsBefore = adds();
    const removesBefore = remove.mock.calls.length;
    for (let i = 0; i < 25; i++) await cycle();
    expect(adds() - addsBefore).toBe(25 * 3);
    expect(remove.mock.calls.length - removesBefore).toBe(25 * 3);
  });

  it("leaves no timers behind after Toaster and Skeleton unmount (beyond what plain RN leaves)", async () => {
    const settle = async (node: React.ReactElement, fire?: () => void) => {
      jest.useFakeTimers();
      const { unmount } = await render(node);
      if (fire) await act(async () => fire());
      await act(async () => unmount());
      resetToasts();
      await act(async () => {
        jest.advanceTimersByTime(10_000);
      });
      const left = jest.getTimerCount();
      jest.useRealTimers();
      return left;
    };
    const baseline = await settle(<Text>x</Text>);
    expect(await settle(themed(<><Toaster /><Skeleton /></>), () => toast("hello"))).toBeLessThanOrEqual(baseline);
  });

  it("retains no more heap per mount/unmount cycle than hand-written RN rows (x1.6)", async () => {
    // jest's RN mocks retain some memory per tree whatever the components are, so compare against the same tree
    // written with plain RN primitives instead of using an absolute budget.
    const rows = Array.from({ length: 100 }, (_, i) => ({ id: String(i), title: `Row ${i}` }));
    const ours = () =>
      themed(
        <>
          <ResultList accessibilityLabel="Hits" data={rows} keyExtractor={(row) => row.id} renderItem={({ item }) => <ResultCard title={item.title} />} />
          <Toaster />
        </>,
      );
    const plain = () => (
      <FlatList
        data={rows}
        keyExtractor={(row) => row.id}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => ({ flexDirection: "row", gap: 12, padding: 12, borderWidth: 1, borderRadius: 10, opacity: pressed ? 0.5 : 1 })}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={2} style={{ fontSize: 14 }}>{item.title}</Text>
            </View>
          </Pressable>
        )}
      />
    );
    const growth = async (make: () => React.ReactElement) => {
      const cycle = async () => {
        const { unmount } = await render(make());
        await act(async () => unmount());
      };
      for (let i = 0; i < 30; i++) await cycle();
      forceGc();
      const before = process.memoryUsage().heapUsed;
      for (let i = 0; i < 150; i++) await cycle();
      forceGc();
      return (process.memoryUsage().heapUsed - before) / 1024 / 1024;
    };
    const baseline = await growth(plain);
    const mine = await growth(ours);
    report(`heap growth, 150 cycles: ours ${mine.toFixed(1)} MB vs plain RN ${baseline.toFixed(1)} MB (ratio)`, mine / baseline);
    expect(mine).toBeLessThan(baseline * 1.6);
  });
});

describe("keystroke cost", () => {
  it("typing 60 characters commits the SearchBar once per key and leaves siblings alone", async () => {
    let siblingRenders = 0;
    const Sibling = memo(function Sibling() {
      siblingRenders++;
      return <Text>sibling</Text>;
    });
    let commits = 0;
    function Screen() {
      const [value, setValue] = useState("");
      return themed(
        <>
          <Profiler id="search" onRender={() => commits++}>
            <SearchBar value={value} onChange={setValue} accessibilityLabel="Search" placeholder="Search" />
          </Profiler>
          <Sibling />
        </>,
      );
    }
    await render(<Screen />);
    const input = screen.getByPlaceholderText("Search");
    const baseline = commits;
    const start = performance.now();
    for (let i = 1; i <= 60; i++) await fireEvent.changeText(input, "x".repeat(i));
    const ms = performance.now() - start;
    report("60 keystrokes in SearchBar", ms);
    expect(commits - baseline).toBeLessThanOrEqual(60);
    expect(siblingRenders).toBe(1);
    expect(ms).toBeLessThan(1_000);
  });
});
