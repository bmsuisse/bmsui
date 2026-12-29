import { act, render } from "@testing-library/react-native";
import { memo } from "react";
import { Text } from "react-native";
import { ResultCard, ResultList } from "../../src/patterns/result-card/ResultCard";
import { MAX_TOASTS, getToasts, resetToasts, toast } from "../../src/patterns/toast/toastStore";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { medianMsAsync, report } from "./measure";

const ROWS = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), title: `Row ${i}` }));

describe("ResultList", () => {
  it("renders a 1000-row list virtualised: only the first window of rows mounts", async () => {
    let rendered = 0;
    const Row = memo(function Row({ title }: { title: string }) {
      rendered++;
      return <ResultCard title={title} />;
    });
    await render(
      <BmsThemeProvider scheme="light">
        <ResultList accessibilityLabel="Hits" data={ROWS} keyExtractor={(row) => row.id} renderItem={({ item }) => <Row title={item.title} />} />
      </BmsThemeProvider>,
    );
    expect(rendered).toBeGreaterThan(0);
    expect(rendered).toBeLessThanOrEqual(30);
  });

  it("mounts within budget", async () => {
    const ms = await medianMsAsync(async () => {
      const { unmount } = await render(
        <BmsThemeProvider scheme="light">
          <ResultList accessibilityLabel="Hits" data={ROWS} keyExtractor={(row) => row.id} renderItem={({ item }) => <ResultCard title={item.title} />} />
        </BmsThemeProvider>,
      );
      await act(async () => unmount());
    });
    report("mount ResultList (1000 rows)", ms);
    expect(ms).toBeLessThan(300);
  });

  it("re-rendering the parent with the same data does not re-render memoised rows", async () => {
    let rendered = 0;
    const Row = memo(function Row({ title }: { title: string }) {
      rendered++;
      return <Text>{title}</Text>;
    });
    const renderItem = ({ item }: { item: { title: string } }) => <Row title={item.title} />;
    const tree = (_n: number) => (
      <ResultList accessibilityLabel="Hits" data={ROWS.slice(0, 20)} extraData={0} keyExtractor={(row) => row.id} renderItem={renderItem} />
    );
    const { rerender } = await render(tree(0));
    const first = rendered;
    for (let i = 1; i <= 10; i++) await rerender(tree(i));
    expect(rendered).toBe(first);
  });
});

describe("toast store", () => {
  it("keeps at most MAX_TOASTS visible when 500 are fired, within budget", async () => {
    resetToasts();
    const start = performance.now();
    await act(async () => {
      for (let i = 0; i < 500; i++) toast(`message ${i}`);
    });
    const ms = performance.now() - start;
    report("fire 500 toasts", ms);
    expect(getToasts().filter((item) => !item.leaving).length).toBeLessThanOrEqual(MAX_TOASTS);
    expect(ms).toBeLessThan(300);
    resetToasts();
  });
});
