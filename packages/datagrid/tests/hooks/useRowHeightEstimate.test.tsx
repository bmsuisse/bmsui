import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useRowHeightEstimate } from "../../src/hooks/useRowMeasure";

function rowOfHeight(height: number, index: number): Element {
  const el = document.createElement("tr");
  el.setAttribute("data-index", String(index));
  el.getBoundingClientRect = () => ({ height }) as DOMRect;
  return el;
}

describe("useRowHeightEstimate", () => {
  it("falls back to 40 until enough rows were measured, then uses their median", () => {
    const { result } = renderHook(() => useRowHeightEstimate(undefined));
    expect(result.current.estimateSize()).toBe(40);
    [36.5, 37, 37, 90, 37].forEach((h, i) => result.current.seedFromRow(rowOfHeight(h, i)));
    // index 0 is skipped (border-collapse measures it shorter), the 90px outlier doesn't win
    expect(result.current.estimateSize()).toBe(40);
    result.current.seedFromRow(rowOfHeight(37, 5));
    expect(result.current.estimateSize()).toBe(37);
  });

  it("keeps the first estimate once it is known", () => {
    const { result } = renderHook(() => useRowHeightEstimate(undefined));
    for (let i = 1; i <= 5; i++) result.current.seedFromRow(rowOfHeight(30, i));
    result.current.seedFromRow(rowOfHeight(80, 6));
    expect(result.current.estimateSize()).toBe(30);
  });

  it("an explicit estimatedRowHeight always wins", () => {
    const { result } = renderHook(() => useRowHeightEstimate(50));
    for (let i = 1; i <= 5; i++) result.current.seedFromRow(rowOfHeight(30, i));
    expect(result.current.estimateSize()).toBe(50);
  });
});
