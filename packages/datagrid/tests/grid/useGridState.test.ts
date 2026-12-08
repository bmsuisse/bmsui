import { act, renderHook } from "@testing-library/react";
import { StrictMode, createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGridState } from "../../src/grid/useGridState";
import type { GridState } from "../../src/filter/types";

describe("useGridState (externalState / gridState push)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("seeds initial state from externalState when given from the first render, not from DEFAULT_STATE/initialState", () => {
    const seeded: GridState = { filter: null, sort: [{ field: "name", dir: "desc" }], page: 3, pageSize: 50 };
    const onStateChange = vi.fn();
    const { result } = renderHook(() =>
      useGridState({ mode: "server", data: [], rowCount: 0, onStateChange }, undefined, seeded),
    );
    // If the initial useState ignored externalState, this would be DEFAULT_STATE
    // (sort: [], page: 0, pageSize: 20) on the very first render instead.
    expect(result.current.state).toEqual(seeded);
  });

  it("cancels a pending debounced filter notify when a new externalState is pushed in, so the stale notify can't resurrect the old filter", () => {
    const onStateChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ externalState }: { externalState?: GridState }) =>
        useGridState({ mode: "server", data: [], rowCount: 0, onStateChange }, undefined, externalState),
      { initialProps: { externalState: undefined as GridState | undefined } },
    );

    // Type into a filter -- schedules a debounced onStateChange ~300ms out.
    act(() => {
      result.current.setColumnFilter("name", { field: "name", operator: "contains", value: "ali" });
    });
    expect(onStateChange).not.toHaveBeenCalled();

    // Before the debounce fires, the caller pushes a cleared state in (e.g. a
    // "clear all filters" button wired through gridState).
    const cleared: GridState = { filter: null, sort: [], page: 0, pageSize: 20 };
    rerender({ externalState: cleared });
    expect(result.current.state).toEqual(cleared);

    // Advance well past the 300ms debounce window. If the stale notify had
    // fired, onStateChange would have been called with the OLD ("ali")
    // filter, resurrecting it in a caller that mirrors onStateChange back
    // into the state it feeds as `gridState`.
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onStateChange).not.toHaveBeenCalled();
    expect(result.current.state).toEqual(cleared);
  });
});

describe("useGridState (showPagination default pageSize resolution)", () => {
  it("defaults pageSize to 20 when showPagination is true (unchanged behavior)", () => {
    const { result } = renderHook(() =>
      useGridState({ mode: "client", data: [] }, undefined, undefined, true),
    );
    expect(result.current.state.pageSize).toBe(20);
  });

  it("defaults pageSize to 20 when showPagination is omitted (defaults to true)", () => {
    const { result } = renderHook(() => useGridState({ mode: "client", data: [] }));
    expect(result.current.state.pageSize).toBe(20);
  });

  it("resolves pageSize to an effectively unbounded value when showPagination is false and no explicit pageSize is given", () => {
    const { result } = renderHook(() =>
      useGridState({ mode: "client", data: [] }, undefined, undefined, false),
    );
    expect(result.current.state.pageSize).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("still respects an explicit initialState.pageSize when showPagination is false (deliberate fixed-size chunking)", () => {
    const { result } = renderHook(() =>
      useGridState({ mode: "client", data: [] }, { pageSize: 5 }, undefined, false),
    );
    expect(result.current.state.pageSize).toBe(5);
  });

  it("does not touch pageSize when externalState (controlled gridState) is provided, regardless of showPagination", () => {
    const controlled: GridState = { filter: null, sort: [], page: 0, pageSize: 20 };
    const { result } = renderHook(() =>
      useGridState({ mode: "client", data: [] }, undefined, controlled, false),
    );
    expect(result.current.state).toEqual(controlled);
  });
});

describe("useGridState (StrictMode: no side effects inside state updaters)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const wrapper = ({ children }: { children: ReactNode }) => createElement(StrictMode, null, children);

  function mount() {
    const onStateChange = vi.fn();
    const onGridStateChange = vi.fn();
    const hook = renderHook(
      () => useGridState({ mode: "server", data: [], rowCount: 0, onStateChange }, undefined, undefined, true, onGridStateChange),
      { wrapper },
    );
    return { ...hook, onStateChange, onGridStateChange };
  }

  it("fires onStateChange exactly once for a sort click", () => {
    const { result, onStateChange, onGridStateChange } = mount();
    act(() => result.current.toggleSort("name", false));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(onGridStateChange).toHaveBeenCalledTimes(1);
    expect(onStateChange.mock.calls[0]![0].sort).toEqual([{ field: "name", dir: "asc" }]);
  });

  it("fires exactly once for a page change and a page-size change", () => {
    const { result, onStateChange } = mount();
    act(() => result.current.setPage(2));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(onStateChange.mock.calls[0]![0].page).toBe(2);
    act(() => result.current.setPageSize(50));
    expect(onStateChange).toHaveBeenCalledTimes(2);
    expect(onStateChange.mock.calls[1]![0]).toMatchObject({ page: 0, pageSize: 50 });
  });

  it("fires exactly once (debounced) for a column filter change", () => {
    const { result, onStateChange } = mount();
    act(() => result.current.setColumnFilter("name", { field: "name", operator: "contains", value: "a" }));
    act(() => void vi.advanceTimersByTime(1000));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(onStateChange.mock.calls[0]![0].filter?.filters).toHaveLength(1);
  });

  it("chains several changes made in one batch (each sees the previous one)", () => {
    const { result, onStateChange } = mount();
    act(() => {
      result.current.toggleSort("a", false);
      result.current.toggleSort("b", true);
      result.current.setPage(3);
    });
    expect(result.current.state.sort).toEqual([
      { field: "a", dir: "asc" },
      { field: "b", dir: "asc" },
    ]);
    expect(result.current.state.page).toBe(3);
    expect(onStateChange).toHaveBeenCalledTimes(3);
    expect(onStateChange.mock.calls[2]![0]).toEqual(result.current.state);
  });

  it("builds on a pushed externalState, not on the state it replaced", () => {
    const onStateChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ externalState }: { externalState: GridState }) =>
        useGridState({ mode: "server", data: [], rowCount: 0, onStateChange }, undefined, externalState),
      { wrapper, initialProps: { externalState: { filter: null, sort: [], page: 0, pageSize: 20 } as GridState } },
    );
    rerender({ externalState: { filter: null, sort: [{ field: "x", dir: "desc" }], page: 4, pageSize: 10 } });
    act(() => result.current.setPage(5));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(onStateChange.mock.calls[0]![0]).toEqual({ filter: null, sort: [{ field: "x", dir: "desc" }], page: 5, pageSize: 10 });
  });
});
