import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../..");
const css = readFileSync(resolve(root, "themes/liquid-glass.css"), "utf8");
const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const demoCss = readFileSync(resolve(root, "demo/src/globals.css"), "utf8");
const buttonSource = readFileSync(resolve(root, "src/primitives/button.tsx"), "utf8");

// ---------------------------------------------------------------------------
// A tiny CSS reader: flat list of { context, selector, body } for style rules,
// where `context` is the chain of enclosing at-rule preludes ("" at top level).
// ---------------------------------------------------------------------------

interface Rule {
  context: string;
  selector: string;
  body: string;
}

function parseRules(source: string, context = ""): Rule[] {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules: Rule[] = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i);
    if (open === -1) break;
    const prelude = text.slice(i, open).replace(/\s+/g, " ").trim();
    let depth = 1;
    let j = open + 1;
    while (j < text.length && depth > 0) {
      if (text[j] === "{") depth++;
      else if (text[j] === "}") depth--;
      j++;
    }
    const body = text.slice(open + 1, j - 1);
    if (prelude.startsWith("@")) {
      rules.push(...parseRules(body, context ? `${context} > ${prelude}` : prelude));
    } else {
      rules.push({ context, selector: prelude, body });
    }
    i = j;
  }
  return rules;
}

const rules = parseRules(css);
const topLevel = rules.filter((r) => r.context === "");

function declaration(body: string, name: string): string | undefined {
  const m = body.match(new RegExp(`(?:^|[;\\s])${name}\\s*:\\s*([^;]+);`));
  return m?.[1]?.replace(/\s*!important$/, "").trim();
}

function tokenBlock(dark: boolean): Rule {
  const rule = topLevel.find(
    (r) => r.body.includes("--glass-alpha-thick:") && r.selector.includes(".dark") === dark,
  );
  if (!rule) throw new Error(`token block (dark=${dark}) not found`);
  return rule;
}

function percent(body: string, name: string): number {
  const v = declaration(body, name);
  const m = v?.replace(/\s*!important$/, "").match(/^(\d+(?:\.\d+)?)%$/);
  if (!m) throw new Error(`${name} is not a plain percentage: ${v}`);
  return Number(m[1]) / 100;
}

// ---------------------------------------------------------------------------
// Colour math (sRGB 0..1 triples). Compositing happens in gamma-encoded sRGB,
// which is what browsers do for alpha blending.
// ---------------------------------------------------------------------------

type RGB = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function oklchToRgb(L: number, C: number, hDeg: number): RGB {
  const a = C * Math.cos((hDeg * Math.PI) / 180);
  const b = C * Math.sin((hDeg * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => toGamma(clamp01(v))) as RGB;
}

function parseColor(value: string): RGB {
  const v = value.trim();
  const hex = v.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1]!;
    return [0, 2, 4].map((k) => parseInt(h.slice(k, k + 2), 16) / 255) as RGB;
  }
  const ok = v.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/);
  if (ok) return oklchToRgb(Number(ok[1]), Number(ok[2]), Number(ok[3]));
  throw new Error(`unsupported colour: ${value}`);
}

const luminance = ([r, g, b]: RGB) => 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const over = (fg: RGB, alpha: number, bg: RGB): RGB =>
  fg.map((v, i) => v * alpha + bg[i]! * (1 - alpha)) as RGB;

// Demo tokens (the reference theme): `:root { ... }`, with `html.dark { ... }`
// layered on top (html is both, so unset tokens such as --sidebar, which is
// `var(--background)`, resolve against the dark values).
function blockTokens(selector: string): Record<string, string> {
  const rule = parseRules(demoCss).find((r) => r.selector === selector && r.body.includes("--background"));
  if (!rule) throw new Error(`demo block ${selector} not found`);
  const tokens: Record<string, string> = {};
  for (const m of rule.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[m[1]!] = m[2]!.trim();
  return tokens;
}

function demoTokens(selector: string): Record<string, string> {
  return selector === ":root" ? blockTokens(":root") : { ...blockTokens(":root"), ...blockTokens(selector) };
}

function themeColor(tokens: Record<string, string>, name: string): RGB {
  let value = tokens[name];
  if (value === undefined) throw new Error(`token ${name} missing`);
  const ref = value.match(/^var\((--[\w-]+)\)$/);
  if (ref) value = tokens[ref[1]!]!;
  return parseColor(value);
}

// ---------------------------------------------------------------------------

describe("package wiring", () => {
  it("ships the themes folder and exports the stylesheet", () => {
    expect(pkg.files).toContain("themes");
    expect(pkg.exports["./liquid-glass.css"]).toBe("./themes/liquid-glass.css");
    expect(pkg.exports["."]).toBeDefined();
  });

  it("marks css as side-effectful so bundlers keep the import", () => {
    expect(pkg.sideEffects).toEqual(["**/*.css"]);
  });
});

describe("pattern surface details", () => {
  const surface = rules.findIndex((r) => r.context === "" && r.body.includes("backdrop-filter") && r.selector.includes("approval-card"));
  const failed = rules.findIndex((r) => r.selector.includes('[data-slot="tool-call-card"][data-status="error"]'));

  it("a failed tool call falls back to its own border, in a rule after the surface rule", () => {
    expect(surface).toBeGreaterThanOrEqual(0);
    expect(failed).toBeGreaterThan(surface);
    expect(declaration(rules[failed]!.body, "border-color")).toBe("revert-layer");
  });

  it("the edge-attached bottom bar has no rim or drop shadow", () => {
    const bar = rules.find((r) => r.context === "" && r.selector.includes('[data-slot="bottom-navigation"]') && !r.body.includes("backdrop-filter") && r.body.includes("box-shadow"));
    const shadow = bar ? declaration(bar.body, "box-shadow") : undefined;
    expect(shadow).toBeDefined();
    expect(shadow).not.toContain("--glass-rim");
    expect(shadow).not.toContain("--glass-shadow");
  });
});

describe("selector contract", () => {
  const slots = [
    "card",
    "kpi-card",
    "search-panel",
    "dialog-content",
    "dialog-overlay",
    "dialog-header",
    "dialog-footer",
    "sheet-content",
    "sheet-overlay",
    "popover-content",
    "dropdown-menu-content",
    "dropdown-menu-sub-content",
    "select-content",
    "select-trigger",
    "tooltip-content",
    "hover-card-content",
    "toast",
    "approval-card",
    "tool-call-card",
    "prompt-input",
    "bottom-navigation",
    "install-prompt",
    "context-menu-content",
    "context-menu-sub-content",
    "sidebar",
    "button",
    "input",
    "input-group",
    "textarea",
  ];

  it.each(slots)("targets data-slot=%s", (slot) => {
    expect(css).toContain(`[data-slot="${slot}"]`);
  });

  it.each(["outline", "secondary", "swiss-secondary"])("targets button variant %s", (variant) => {
    expect(css).toContain(`[data-variant="${variant}"]`);
  });

  it("supports the data-glass and data-sidebar-edge escape hatches", () => {
    expect(css).toContain('[data-glass="off"]');
    expect(css).toContain('[data-glass="clear"]');
    expect(css).toContain("[data-sidebar-edge]");
  });

  it("floats and rounds the desktop sidebar under @media (min-width: 768px)", () => {
    const tokens = tokenBlock(false);
    expect(declaration(tokens.body, "--glass-sidebar-inset")).toBeDefined();
    expect(declaration(tokens.body, "--glass-sidebar-radius")).toBeDefined();
    const sidebarRule = rules.find(
      (r) =>
        r.context === "@media (min-width: 768px)" &&
        r.selector.includes('[data-slot="sidebar"]') &&
        r.selector.includes("[data-sidebar-edge]"),
    );
    expect(sidebarRule).toBeDefined();
    expect(declaration(sidebarRule!.body, "border-radius")).toBe("var(--glass-sidebar-radius)");
    expect(declaration(sidebarRule!.body, "margin")).toContain("var(--glass-sidebar-inset)");
  });

  it("keeps every rule unlayered and prefixed with :where(.liquid-glass", () => {
    expect(css.replace(/\/\*[\s\S]*?\*\//g, "")).not.toMatch(/@layer/);
    for (const rule of rules) {
      expect(rule.selector, rule.selector).toMatch(/^:where\(\.liquid-glass/);
    }
  });

  it("targets portaled surfaces in dark mode", () => {
    expect(tokenBlock(true).selector).toContain(".liquid-glass:is(.dark, .dark *)");
  });

  it("makes dialog header and footer transparent", () => {
    const rule = rules.find(
      (r) => r.context === "" && r.selector.includes("dialog-header") && r.selector.includes("dialog-footer"),
    );
    expect(rule && declaration(rule.body, "background-color")).toBe("transparent");
  });

  it("skins [data-slot='voice-drawer-surface'] on the thick backdrop-blur surface tier and resets it in forced-colors", () => {
    const tier = topLevel.find(
      (r) => r.body.includes("--glass-alpha-thick") && r.selector.includes('[data-slot="voice-drawer-surface"]'),
    );
    expect(tier).toBeDefined();
    const blurred = topLevel.find(
      (r) => r.body.includes("backdrop-filter") && r.selector.includes('[data-slot="voice-drawer-surface"]'),
    );
    expect(blurred).toBeDefined();
    const forced = rules.find(
      (r) => r.context === "@media (forced-colors: active)" && r.selector.includes('[data-slot="voice-drawer-surface"]'),
    );
    expect(forced).toBeDefined();
  });
});

describe("surface declarations", () => {
  const surfaces = topLevel.filter((r) => r.body.includes("backdrop-filter"));

  it("prefixes backdrop-filter and routes it through --glass-backdrop", () => {
    expect(surfaces.length).toBeGreaterThan(0);
    for (const rule of surfaces) {
      expect(declaration(rule.body, "-webkit-backdrop-filter")).toBe("var(--glass-backdrop)");
      expect(declaration(rule.body, "backdrop-filter")).toBe("var(--glass-backdrop)");
    }
  });

  it("keeps Tailwind inset and ring vars in every box-shadow override", () => {
    const shadowed = topLevel.filter((r) => /box-shadow\s*:/.test(r.body));
    expect(shadowed.length).toBeGreaterThan(0);
    for (const rule of shadowed) {
      for (const v of ["--tw-inset-shadow", "--tw-inset-ring-shadow", "--tw-ring-offset-shadow", "--tw-ring-shadow"]) {
        expect(rule.body, `${v} in ${rule.selector}`).toContain(`var(${v}, 0 0 #0000)`);
      }
    }
  });

  it("does not hide aria-invalid borders: border-color excludes invalid controls", () => {
    const withBorder = topLevel.filter((r) => /(^|[;\s])border-color\s*:/.test(r.body));
    const fieldRule = withBorder.find((r) => r.selector.includes('[data-slot="input"]'));
    expect(fieldRule).toBeDefined();
    expect(fieldRule!.selector).toContain(':not([aria-invalid="true"]');
    const groupRule = withBorder.find((r) => r.selector.includes('[data-slot="input-group"]'));
    expect(groupRule).toBeDefined();
    expect(groupRule!.selector).toContain(':has([aria-invalid="true"])');
    // The shared control chrome rule must not set a border colour at all.
    const chrome = topLevel.find((r) => r.body.includes("--glass-base") && r.selector.includes('[data-slot="input-group"]'));
    expect(chrome && declaration(chrome.body, "border-color")).toBeUndefined();
  });

  it("leaves aria-pressed buttons their own fill, border and hover (VoiceInputButton listening state)", () => {
    const pressed = '[aria-pressed="true"]';
    const buttonRules = (test: (r: Rule) => boolean) =>
      topLevel.filter((r) => r.selector.includes('[data-slot="button"]') && test(r));
    const fill = buttonRules((r) => /background-color\s*:/.test(r.body) && !r.selector.includes(":hover"));
    const border = buttonRules((r) => /(^|[;\s])border-color\s*:/.test(r.body));
    const hover = buttonRules((r) => r.selector.includes(":hover"));
    for (const [name, found] of [["fill", fill], ["border", border], ["hover", hover]] as const) {
      expect(found.length, name).toBeGreaterThan(0);
      for (const r of found) expect(r.selector, `${name}: ${r.selector}`).toContain(pressed);
    }
    // forced-colors lists the hover rule again; keep its exclusion in step.
    const forcedHover = rules.find((r) => r.context === "@media (forced-colors: active)" && r.selector.includes(":hover"));
    expect(forcedHover?.selector).toContain(pressed);
  });

  it("pins the glass button label to --foreground on :hover (outline's hover:text-accent-foreground is layered and loses)", () => {
    const rule = topLevel.find((r) => r.selector.includes(":hover") && r.selector.includes('[data-variant="outline"]'));
    expect(rule && declaration(rule.body, "color")).toBe("var(--color-foreground, var(--foreground))");
    const forced = rules.find((r) => r.context === "@media (forced-colors: active)" && r.selector.includes(":hover"));
    expect(forced && declaration(forced.body, "color")).toBe("revert-layer");
  });

  it("styles the group, not the input inside it", () => {
    const rule = topLevel.find((r) => /background-color/.test(r.body) && r.selector.includes('[data-slot="input-group"]'));
    expect(rule).toBeDefined();
    expect(css).not.toContain('[data-slot="input-group-control"]');
  });

  it("gives inputs no blur while frosting select triggers and glass buttons", () => {
    const inputControl = topLevel.find(
      (r) => r.selector.includes('[data-slot="input"]') && !r.selector.includes(":hover"),
    );
    expect(inputControl).toBeDefined();
    expect(inputControl!.body).not.toContain("backdrop-filter");
    const frostedControl = topLevel.find(
      (r) =>
        r.selector.includes('[data-slot="select-trigger"]') &&
        r.body.includes("backdrop-filter"),
    );
    expect(frostedControl).toBeDefined();
    expect(declaration(frostedControl!.body, "backdrop-filter")).toBe("var(--glass-backdrop)");
    expect(frostedControl!.selector).toContain('[data-variant="outline"]');
    expect(frostedControl!.selector).toContain('[data-variant="secondary"]');
  });

  it("drops stacked GPU blur on controls nested inside already-blurred glass containers", () => {
    const nested = topLevel.find(
      (r) =>
        r.selector.includes('[data-slot="card"]') &&
        r.selector.includes('[data-slot="select-trigger"]') &&
        declaration(r.body, "--glass-backdrop") === "none",
    );
    expect(nested).toBeDefined();
    for (const container of ["card", "dialog-content", "sheet-content", "sidebar", "kpi-card", "popover-content"]) {
      expect(nested!.selector).toContain(`[data-slot="${container}"]`);
    }
    for (const control of [
      '[data-slot="select-trigger"]',
      '[data-slot="button"][data-variant="outline"]',
      '[data-slot="button"][data-variant="secondary"]',
      '[data-slot="button"][data-variant="swiss-secondary"]',
    ]) {
      expect(nested!.selector).toContain(control);
    }
  });

  it("zeroes glass sidebar and floating surface radii when data-corners=square", () => {
    const squareToken = topLevel.find(
      (r) => r.selector.includes('[data-corners="square"]') && r.body.includes("--glass-sidebar-radius"),
    );
    expect(squareToken && declaration(squareToken.body, "--glass-sidebar-radius")).toBe("0px");
    const squareRadius = topLevel.find(
      (r) =>
        r.selector.includes('[data-corners="square"]') &&
        r.selector.includes('[data-slot="dialog-content"]') &&
        r.body.includes("border-radius"),
    );
    expect(squareRadius && declaration(squareRadius.body, "border-radius")).toBe("0px");
  });

  it("sets no transition on any surface", () => {
    expect(css).not.toMatch(/(^|[;{\s])transition[\w-]*\s*:/);
  });
});

describe("fallbacks", () => {
  it.each([
    "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))",
    "@media (prefers-reduced-transparency: reduce)",
    "@media (prefers-contrast: more)",
  ])("%s reaches both <html> and a nested .dark wrapper", (context) => {
    const rule = rules.find((r) => r.context === context && r.body.includes("--glass-alpha-thick"));
    expect(rule?.selector, context).toContain(".liquid-glass .dark");
    expect(rule?.selector, context).toMatch(/:where\(\.liquid-glass, /);
  });

  it("has an @supports block for missing backdrop-filter", () => {
    const rule = rules.find((r) => r.context.startsWith("@supports not") && r.context.includes("backdrop-filter"));
    expect(rule).toBeDefined();
    expect(declaration(rule!.body, "--glass-backdrop")).toBe("none");
    expect(percent(rule!.body, "--glass-alpha-thick")).toBeGreaterThanOrEqual(0.96);
    expect(percent(rule!.body, "--glass-alpha-button")).toBeGreaterThanOrEqual(0.96);
  });

  it.each(["@media (prefers-reduced-transparency: reduce)", "@media (prefers-contrast: more)"])(
    "%s goes opaque without blur",
    (media) => {
      const rule = rules.find((r) => r.context === media && r.body.includes("--glass-alpha-thick"));
      expect(rule, media).toBeDefined();
      for (const name of [
        "--glass-alpha",
        "--glass-alpha-thick",
        "--glass-alpha-clear",
        "--glass-alpha-control",
        "--glass-alpha-button",
      ]) {
        expect(percent(rule!.body, name)).toBe(1);
      }
      expect(declaration(rule!.body, "--glass-backdrop")).toBe("none");
    },
  );

  it("strengthens the border under prefers-contrast: more", () => {
    const rule = rules.find((r) => r.context === "@media (prefers-contrast: more)");
    expect(declaration(rule!.body, "--glass-border")).toMatch(/40%/);
  });

  it("reverts background, shadow and backdrop under forced-colors", () => {
    const rule = rules.find((r) => r.context === "@media (forced-colors: active)");
    expect(rule).toBeDefined();
    expect(declaration(rule!.body, "background-color")).toBe("revert-layer");
    expect(declaration(rule!.body, "box-shadow")).toBe("revert-layer");
    expect(declaration(rule!.body, "backdrop-filter")).toBe("none");
    expect(rule!.selector).toContain('[data-slot="input-group"]');
  });

  it("reverts the glass button :hover tint under forced-colors", () => {
    const rule = rules.find((r) => r.context === "@media (forced-colors: active)" && r.selector.includes(":hover"));
    expect(rule).toBeDefined();
    expect(declaration(rule!.body, "background-color")).toBe("revert-layer");
  });

  it.each([
    "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))",
    "@media (prefers-reduced-transparency: reduce)",
    "@media (prefers-contrast: more)",
  ])("%s declares its tokens !important so consumer overrides cannot defeat it", (context) => {
    const rule = rules.find((r) => r.context === context && r.body.includes("--glass-alpha-thick"));
    expect(rule, context).toBeDefined();
    const decls = [...rule!.body.matchAll(/(--[\w-]+)\s*:[^;]+;/g)];
    expect(decls.length).toBeGreaterThan(0);
    for (const d of decls) expect(d[0], d[1]).toMatch(/!important\s*;$/);
  });
});

// The label colour a glass button really ends up with, as a token name. Mirrors
// the cascade: the theme's unlayered `color` rules beat the primitive's layered
// utilities; otherwise the variant's own `hover:text-*` / `text-*` class applies;
// with neither, the label inherits the page's --foreground.
function variantClasses(variant: string): string {
  const m = buttonSource.match(new RegExp(`\\n\\s*"?${variant}"?:\\s*"([^"]*)"`));
  if (!m) throw new Error(`variant ${variant} not found in button.tsx`);
  return m[1]!;
}

const tokenOf = (value: string): string => {
  // `var(--color-foreground, var(--foreground))` -> the innermost fallback, the bare token.
  const names = [...value.matchAll(/var\((--[\w-]+)/g)];
  if (names.length === 0) throw new Error(`not a token reference: ${value}`);
  return names[names.length - 1]![1]!;
};

function glassButtonLabelToken(variant: string, hover: boolean): string {
  const forVariant = (r: Rule) => r.selector.includes(`[data-variant="${variant}"]`);
  const themed = (wantHover: boolean) =>
    topLevel
      .filter((r) => forVariant(r) && r.selector.includes(":hover") === wantHover)
      .map((r) => declaration(r.body, "color"))
      .find((v) => v !== undefined);
  // On hover the hover rule applies (and wins), else the resting rule applies.
  const fromTheme = (hover ? themed(true) : undefined) ?? themed(false);
  if (fromTheme) return tokenOf(fromTheme);
  const classes = variantClasses(variant).split(/\s+/);
  const named = (prefix: string) => classes.find((c) => c.startsWith(prefix) && /^(hover:)?text-(?!(xs|sm|base|lg)$)/.test(c));
  const cls = (hover ? named("hover:text-") : undefined) ?? classes.find((c) => /^text-(?!(xs|sm|base|lg)$)/.test(c));
  return cls ? `--${cls.replace(/^(hover:)?text-/, "")}` : "--foreground";
}

describe("WCAG contrast (alphas and sheen parsed from the CSS)", () => {
  const WHITE: RGB = [1, 1, 1];
  const BLACK: RGB = [0, 0, 0];

  // Worst-case backdrop: pure black behind light glass, pure white behind dark.
  const cases = [
    { mode: "light", dark: false, selector: ":root", backdrop: BLACK },
    { mode: "dark", dark: true, selector: "html.dark", backdrop: WHITE },
  ] as const;

  // Peak alpha of a white sheen gradient (its first stop, top-left); `none` = 0.
  function sheenAlpha(body: string, name: string): number {
    const v = declaration(body, name);
    if (v === undefined) throw new Error(`${name} missing`);
    if (v === "none") return 0;
    const m = v.match(/rgb\(255 255 255 \/ ([\d.]+)\)/);
    if (!m) throw new Error(`${name}: unsupported sheen ${v}`);
    return Number(m[1]);
  }

  // base at alpha over the backdrop, then the sheen's white on top.
  const surfaceOf = (base: RGB, alpha: number, backdrop: RGB, sheen: number): RGB =>
    over(WHITE, sheen, over(base, alpha, backdrop));

  for (const { mode, dark, selector, backdrop } of cases) {
    const tokens = demoTokens(selector);
    const block = tokenBlock(dark);
    const thick = percent(block.body, "--glass-alpha-thick");
    const regular = percent(block.body, "--glass-alpha");
    const button = percent(block.body, "--glass-alpha-button");
    const control = percent(block.body, "--glass-alpha-control");
    const thickSheen = sheenAlpha(block.body, "--glass-sheen-thick");
    const regularSheen = sheenAlpha(block.body, "--glass-sheen");

    // Dialog/Sheet sit on --background, the popover-class surfaces on --popover.
    for (const base of ["--popover", "--background"]) {
      it(`${mode}: --muted-foreground >= 4.5:1 on ${base} at ${thick * 100}% (+ ${thickSheen * 100}% sheen) over worst-case backdrop`, () => {
        const surface = surfaceOf(themeColor(tokens, base), thick, backdrop, thickSheen);
        const ratio = contrast(themeColor(tokens, "--muted-foreground"), surface);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      });
    }

    it(`${mode}: --foreground >= 4.5:1 on the regular tier (${regular * 100}% + ${regularSheen * 100}% sheen) over worst-case backdrop`, () => {
      for (const base of ["--background", "--sidebar"]) {
        const surface = surfaceOf(themeColor(tokens, base), regular, backdrop, regularSheen);
        expect(contrast(themeColor(tokens, "--foreground"), surface)).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`${mode}: --popover-foreground >= 4.5:1 on the thick tier`, () => {
      const surface = surfaceOf(themeColor(tokens, "--popover"), thick, backdrop, thickSheen);
      expect(contrast(themeColor(tokens, "--popover-foreground"), surface)).toBeGreaterThanOrEqual(4.5);
    });

    // The label colour is resolved per variant from the theme + primitive, hover included,
    // so a variant whose hover colour comes from `hover:text-accent-foreground` is caught.
    for (const variant of ["outline", "secondary", "swiss-secondary"]) {
      it(`${mode}: ${variant} button label >= 4.5:1 at ${button * 100}% over worst-case backdrop, hover included`, () => {
        const base = themeColor(tokens, "--background");
        for (const hover of [false, true]) {
          const alpha = hover ? Math.min(1, button + 0.15) : button;
          const label = glassButtonLabelToken(variant, hover);
          const surface = over(base, alpha, backdrop);
          expect(contrast(themeColor(tokens, label), surface), `${variant} ${hover ? "hover" : "rest"} ${label}`).toBeGreaterThanOrEqual(4.5);
        }
      });
    }

    // Fields have no blur, so there is no thick surface behind them to lean on: typed text
    // is guaranteed over any backdrop; the placeholder only inside a thick surface.
    it(`${mode}: typed text (--foreground) >= 4.5:1 in a field at ${control * 100}% straight over the worst-case backdrop`, () => {
      const field = over(themeColor(tokens, "--background"), control, backdrop);
      expect(contrast(themeColor(tokens, "--foreground"), field)).toBeGreaterThanOrEqual(4.5);
    });

    for (const surfaceBase of ["--popover", "--background"]) {
      it(`${mode}: placeholder (--muted-foreground) >= 4.5:1 in a field inside a thick ${surfaceBase} surface over the worst-case backdrop`, () => {
        const surface = surfaceOf(themeColor(tokens, surfaceBase), thick, backdrop, thickSheen);
        const field = over(themeColor(tokens, "--background"), control, surface);
        expect(contrast(themeColor(tokens, "--muted-foreground"), field)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("keeps secondary buttons on the --foreground label colour", () => {
    const rule = topLevel.find((r) => r.selector.includes('[data-variant="secondary"]') && /(^|[;\s])color\s*:/.test(r.body));
    expect(rule && declaration(rule.body, "color")).toMatch(/var\(--color-foreground, var\(--foreground\)\)/);
  });

  it("applies the button alpha to exactly the three glass button variants", () => {
    const rule = topLevel.find((r) => r.body.includes("var(--glass-alpha-button)") && r.body.includes("background-color") && !r.selector.includes(":hover"));
    expect(rule).toBeDefined();
    for (const v of ["outline", "secondary", "swiss-secondary"]) expect(rule!.selector).toContain(`[data-variant="${v}"]`);
    expect(rule!.selector).not.toContain('[data-slot="input"]');
  });

  it("orders the tiers: clear < regular < thick in both modes", () => {
    for (const dark of [false, true]) {
      const body = tokenBlock(dark).body;
      expect(percent(body, "--glass-alpha-clear")).toBeLessThan(percent(body, "--glass-alpha"));
      expect(percent(body, "--glass-alpha")).toBeLessThan(percent(body, "--glass-alpha-thick"));
    }
  });
});

describe("stylesheet syntax", () => {
  // lightningcss ships with tailwindcss (a direct devDependency), so no new dependency is needed.
  const lightningcss = createRequire(createRequire(import.meta.url).resolve("tailwindcss/package.json"))("lightningcss") as {
    transform(options: { filename: string; code: Buffer; errorRecovery: boolean }): { warnings: unknown[] };
  };
  const parse = (source: string) =>
    lightningcss.transform({ filename: "liquid-glass.css", code: Buffer.from(source), errorRecovery: false });

  it("parses with lightningcss without errors or warnings", () => {
    expect(parse(css).warnings).toEqual([]);
  });

  it("would notice a syntax error (an unmatched closing brace)", () => {
    expect(() => parse(`${css}\n}`)).toThrow();
  });

  it("has balanced braces (a truncated file still parses, so check separately)", () => {
    const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(text.split("{").length).toBe(text.split("}").length);
  });
});
