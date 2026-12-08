import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMediaQuery } from "../../src/lib/useMediaQuery";

describe("useMediaQuery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns the initial match state", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
      media: "(min-width: 1024px)",
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList);

    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(true);
  });

  it("returns false when the query doesn't match", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: false,
      media: "(min-width: 1024px)",
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList);

    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(false);
  });

  function mockMatchMedia(matches: boolean): { fire: (next: boolean) => void } {
    const listeners = new Set<(e: MediaQueryListEvent) => void>();
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          get matches() {
            return matches;
          },
          media: query,
          addEventListener: (_: string, l: (e: MediaQueryListEvent) => void) => listeners.add(l),
          removeEventListener: (_: string, l: (e: MediaQueryListEvent) => void) => listeners.delete(l),
        }) as unknown as MediaQueryList,
    );
    return {
      fire: (next) => {
        matches = next;
        listeners.forEach((l) => l({ matches: next } as MediaQueryListEvent));
      },
    };
  }

  it("updates when the query changes", () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(result.current).toBe(false);
    act(() => media.fire(true));
    expect(result.current).toBe(true);
  });

  it("is false when matchMedia is missing", () => {
    const original = window.matchMedia;
    Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: undefined });
    try {
      expect(renderHook(() => useMediaQuery("(min-width: 1024px)")).result.current).toBe(false);
    } finally {
      Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: original });
    }
  });

  it("server-renders false even where the client matches, and hydrates without a mismatch", async () => {
    mockMatchMedia(true);
    function Probe(): React.ReactElement {
      return <p>{useMediaQuery("(min-width: 1024px)") ? "desktop" : "mobile"}</p>;
    }
    const html = renderToString(<Probe />);
    expect(html).toContain("mobile");

    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      root = hydrateRoot(container, <StrictMode><Probe /></StrictMode>);
    });
    expect(errors).not.toHaveBeenCalled();
    expect(container.textContent).toBe("desktop");
    act(() => root.unmount());
    container.remove();
  });
});
