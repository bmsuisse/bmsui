import { type ReactElement, useEffect, useId, useState } from "react";
import { createRefractionMap, type RefractionMap } from "./refractionMap";

export interface LiquidGlassOpticsProps {
  /**
   * Enable Chromium live SVG edge refraction (`backdrop-filter: url(#...)`).
   * Automatically skipped in non-Chromium browsers (where SVG backdrop URLs
   * would disable `backdrop-filter`) and under reduced-transparency / high-contrast
   * preferences. @default true
   */
  refraction?: boolean;
  /**
   * Refraction bend strength along the outer rim (0–0.06). Higher values bend
   * shapes behind the edge more strongly while keeping the interior flat. @default 0.028
   */
  refractionStrength?: number;
  /**
   * Enable a subtle pointer-tracking specular spotlight on hovered glass
   * surfaces (`--glass-px` / `--glass-py`). Automatically disabled for coarse
   * touch pointers and under `prefers-reduced-motion: reduce`. @default true
   */
  pointerLight?: boolean;
}

const POINTER_SURFACE_SELECTOR = [
  '[data-slot="card"]',
  '[data-slot="approval-card"]',
  '[data-slot="tool-call-card"]',
  '[data-slot="prompt-input"]',
  '[data-slot="install-prompt"]',
  '[data-slot="dialog-content"]',
  '[data-slot="popover-content"]',
  '[data-slot="button"]',
  '[data-glass="tinted"]',
].join(",");

/**
 * Only Chromium engines reliably composite SVG `url(#...)` inside CSS
 * `backdrop-filter`; Safari and Firefox drop the entire `backdrop-filter`
 * declaration when `url(#...)` is present.
 */
function supportsBackdropSvgFilter(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return false;
  if (!CSS.supports("backdrop-filter", "url(#x) blur(1px)")) return false;
  const ua = navigator.userAgent;
  // Exclude Safari (WebKit without Chrome/Chromium/Edg/OPR) and Firefox.
  const isChromium = /(?:Chrome|Chromium|Edg|OPR|Brave)\//.test(ua) && !/Firefox\//.test(ua);
  return isChromium;
}

function matchesMedia(query: string): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query).matches
    : false;
}

/**
 * Optional runtime enhancer for `@bmsuisse/ui/liquid-glass.css`. Mount once
 * near the root of an app (like `<Toaster />`) to add:
 *
 * 1. **Live edge refraction** (Chromium): mounts one shared SVG
 *    `<feDisplacementMap>` filter that bends the live page behind the outer
 *    bezel of glass surfaces while keeping interior text undistorted.
 * 2. **Pointer specular sheen**: one passive delegated pointer listener that
 *    sets `--glass-px` / `--glass-py` on hovered glass surfaces with zero React
 *    re-renders.
 *
 * The CSS theme remains fully functional without this component.
 */
export function LiquidGlassOptics({
  refraction = true,
  refractionStrength = 0.028,
  pointerLight = true,
}: LiquidGlassOpticsProps): ReactElement | null {
  const rawId = useId();
  const filterId = `bms-glass-refract-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [map, setMap] = useState<RefractionMap | null>(null);

  const clampedStrength = Math.min(0.06, Math.max(0, refractionStrength));

  useEffect(() => {
    if (!refraction || clampedStrength <= 0 || !supportsBackdropSvgFilter()) {
      setMap(null);
      return undefined;
    }
    if (
      matchesMedia("(prefers-reduced-transparency: reduce)") ||
      matchesMedia("(prefers-contrast: more)") ||
      matchesMedia("(forced-colors: active)")
    ) {
      setMap(null);
      return undefined;
    }
    const generated = createRefractionMap(256, 36, clampedStrength, 8);
    if (!generated) return undefined;
    setMap(generated);

    const root = document.documentElement;
    root.style.setProperty("--glass-refract-url", `url(#${filterId})`);
    root.dataset.glassRefract = "on";
    return () => {
      root.style.removeProperty("--glass-refract-url");
      delete root.dataset.glassRefract;
    };
  }, [refraction, clampedStrength, filterId]);

  useEffect(() => {
    if (!pointerLight || typeof document === "undefined") return undefined;
    if (
      matchesMedia("(prefers-reduced-motion: reduce)") ||
      matchesMedia("(prefers-reduced-transparency: reduce)") ||
      matchesMedia("(pointer: coarse)")
    ) {
      return undefined;
    }

    let activeEl: HTMLElement | null = null;
    const clearActive = () => {
      if (!activeEl) return;
      activeEl.style.removeProperty("--glass-px");
      activeEl.style.removeProperty("--glass-py");
      activeEl = null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!document.documentElement.classList.contains("liquid-glass")) {
        clearActive();
        return;
      }
      const target = e.target instanceof Element ? e.target.closest<HTMLElement>(POINTER_SURFACE_SELECTOR) : null;
      if (!target || target.closest('[data-glass="off"]')) {
        clearActive();
        return;
      }
      if (activeEl && activeEl !== target) clearActive();
      activeEl = target;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--glass-px", `${Math.round(e.clientX - rect.left)}px`);
      target.style.setProperty("--glass-py", `${Math.round(e.clientY - rect.top)}px`);
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", clearActive, { passive: true });
    window.addEventListener("blur", clearActive);
    return () => {
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", clearActive);
      window.removeEventListener("blur", clearActive);
      clearActive();
    };
  }, [pointerLight]);

  if (!map) return null;

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: "fixed", width: 0, height: 0, pointerEvents: "none", overflow: "hidden" }}
    >
      <defs>
        <filter
          id={filterId}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={map.href}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="refractionMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="refractionMap"
            scale={map.scale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
