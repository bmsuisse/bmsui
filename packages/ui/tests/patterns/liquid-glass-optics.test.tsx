import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "../../src/primitives/card";
import { LiquidGlassOptics } from "../../src/patterns/liquid-glass/LiquidGlassOptics";
import { createRefractionMap } from "../../src/patterns/liquid-glass/refractionMap";

describe("LiquidGlassOptics", () => {
  afterEach(() => {
    document.documentElement.classList.remove("liquid-glass");
    delete document.documentElement.dataset.glassRefract;
    document.documentElement.style.removeProperty("--glass-refract-url");
  });

  it("sets pointer spotlight coordinates on hovered glass surfaces and cleans up on unmount", () => {
    document.documentElement.classList.add("liquid-glass");
    const { container, unmount } = render(
      <>
        <LiquidGlassOptics refraction={false} pointerLight />
        <Card data-testid="card">Hello</Card>
      </>,
    );
    const card = container.querySelector<HTMLElement>('[data-slot="card"]')!;
    card.getBoundingClientRect = () =>
      ({ left: 100, top: 50, width: 200, height: 100, right: 300, bottom: 150, x: 100, y: 50, toJSON: () => {} }) as DOMRect;

    fireEvent.pointerMove(card, { clientX: 140, clientY: 80, pointerType: "mouse" });
    expect(card.style.getPropertyValue("--glass-px")).toBe("40px");
    expect(card.style.getPropertyValue("--glass-py")).toBe("30px");

    unmount();
    expect(card.style.getPropertyValue("--glass-px")).toBe("");
    expect(card.style.getPropertyValue("--glass-py")).toBe("");
  });

  it("ignores elements opted out via data-glass=off", () => {
    document.documentElement.classList.add("liquid-glass");
    const { container } = render(
      <>
        <LiquidGlassOptics refraction={false} pointerLight />
        <Card data-glass="off">Opaque</Card>
      </>,
    );
    const card = container.querySelector<HTMLElement>('[data-slot="card"]')!;
    fireEvent.pointerMove(card, { clientX: 20, clientY: 20, pointerType: "mouse" });
    expect(card.style.getPropertyValue("--glass-px")).toBe("");
  });

  it("does not enable SVG refraction when backdrop-filter url() is unsupported (jsdom / non-Chromium)", () => {
    const { container } = render(<LiquidGlassOptics refraction pointerLight={false} />);
    expect(container.querySelector("svg")).toBeNull();
    expect(document.documentElement.dataset.glassRefract).toBeUndefined();
  });

  it("createRefractionMap degrades cleanly without Canvas 2D context", () => {
    // jsdom returns null from getContext('2d'), so createRefractionMap returns null rather than throwing.
    const result = createRefractionMap(64, 12, 0.025, 8);
    expect(result === null || (typeof result.href === "string" && result.scale >= 1)).toBe(true);
  });
});
