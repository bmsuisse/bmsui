/**
 * Procedural edge-refraction displacement map for SVG `<feDisplacementMap>`
 * used with CSS `backdrop-filter: url(#...)` in Chromium browsers.
 *
 * Adapted from `bilalgursen/liquid-glass` (MIT): encodes X/Y sample offsets
 * into the R/G channels around 0.5, with a flat zero-displacement interior so
 * text remains razor-sharp while shapes passing behind the outer bezel bend
 * inward toward the glass centre.
 */

export interface RefractionMap {
  /** PNG data URL: R/G channels hold the X/Y displacement offsets around 0.5. */
  href: string;
  /** `feDisplacementMap` scale factor decoding normalised offsets back to px. */
  scale: number;
}

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

function sdRoundedBox(px: number, py: number, bx: number, by: number, r: number): number {
  const dx = Math.abs(px) - bx;
  const dy = Math.abs(py) - by;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

const mapCache = new Map<string, RefractionMap>();

/**
 * Generates (and caches) a rounded-rectangle edge-refraction displacement PNG.
 * Returns `null` outside a browser with Canvas 2D support (SSR / jsdom without canvas).
 */
export function createRefractionMap(
  size = 256,
  radius = 36,
  strength = 0.028,
  falloff = 8,
): RefractionMap | null {
  if (typeof document === "undefined") return null;
  const key = `${size}:${radius}:${strength}:${falloff}`;
  const cached = mapCache.get(key);
  if (cached) return cached;

  const w = Math.max(16, Math.round(size));
  const h = w;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const hx = w / 2;
  const hy = h / 2;
  const minHalf = Math.min(hx, hy);
  const r = Math.min(radius, minHalf);
  const offsets = new Float32Array(w * h * 2);
  let max = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx;
      const py = y + 0.5 - hy;
      const d = sdRoundedBox(px, py, hx - r, hy - r, r);
      const ratio = Math.min(Math.max(1 - Math.abs(d) / minHalf, 0), 1);
      const len = Math.max(Math.hypot(px, py), 0.0001);
      // Power falloff keeps the interior flat (zero distortion) and bends only the rim.
      const k = strength * Math.pow(ratio, falloff) * smoothstep(1.5, -0.5, d);
      const ox = (-px / len) * k * w;
      const oy = (-py / len) * k * h;
      const idx = (y * w + x) * 2;
      offsets[idx] = ox;
      offsets[idx + 1] = oy;
      max = Math.max(max, Math.abs(ox), Math.abs(oy));
    }
  }

  const scale = Math.max(max * 2, 1);
  const image = ctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    image.data[i * 4] = Math.round((offsets[i * 2]! / scale + 0.5) * 255);
    image.data[i * 4 + 1] = Math.round((offsets[i * 2 + 1]! / scale + 0.5) * 255);
    image.data[i * 4 + 2] = 128;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);

  const result: RefractionMap = { href: canvas.toDataURL("image/png"), scale };
  mapCache.set(key, result);
  return result;
}
