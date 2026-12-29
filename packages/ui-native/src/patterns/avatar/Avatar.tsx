import { useState } from "react";
import { Image, View } from "react-native";
import type { ViewProps } from "react-native";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";
import { Text } from "../../primitives/text";
import { useTheme } from "../../theme/BmsThemeProvider";
import type { StatusTone } from "../status-badge/StatusBadge";
import { toneDotColor } from "../visual";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE: Record<AvatarSize, { box: number; font: number; dot: number }> = {
  xs: { box: 20, font: 9, dot: 6 },
  sm: { box: 24, font: 10, dot: 8 },
  md: { box: 32, font: 12, dot: 10 },
  lg: { box: 40, font: 14, dot: 12 },
  xl: { box: 56, font: 18, dot: 14 },
};

/** Light tint + dark text, and a translucent tint + light text on dark (the web palette, as hex). */
const PALETTE = [
  { light: ["#e0f2fe", "#075985"], dark: ["#0ea5e940", "#bae6fd"] },
  { light: ["#d1fae5", "#065f46"], dark: ["#10b98140", "#a7f3d0"] },
  { light: ["#fef3c7", "#92400e"], dark: ["#f59e0b40", "#fde68a"] },
  { light: ["#ffe4e6", "#9f1239"], dark: ["#f43f5e40", "#fecdd3"] },
  { light: ["#ede9fe", "#5b21b6"], dark: ["#8b5cf640", "#ddd6fe"] },
  { light: ["#ccfbf1", "#115e59"], dark: ["#14b8a640", "#99f6e4"] },
  { light: ["#ffedd5", "#9a3412"], dark: ["#f9731640", "#fed7aa"] },
  { light: ["#e0e7ff", "#3730a3"], dark: ["#6366f140", "#c7d2fe"] },
] as const;

/** "Anna Muster" → "AM", "anna.muster@x.ch" → "AM", "Sika AG" → "SA", "Ölwerk" → "Ö". */
export function getInitials(name: string): string {
  const base = name.includes("@") ? name.replace(/@[\s\S]*$/, "").replace(/[._-]+/g, " ") : name;
  const words = base.trim().split(/\s+/).filter(Boolean);
  const firstWord = words[0];
  if (!firstWord) return "?";
  const lastWord = words.length > 1 ? words[words.length - 1]! : "";
  const last = Array.from(lastWord)[0] ?? "";
  return (Array.from(firstWord)[0]! + last).toUpperCase();
}

/** Stable palette index for a name: same person, same colour, on every screen and in every app. */
export function avatarColorIndex(name: string): number {
  let hash = 0;
  for (const ch of name.trim().toLowerCase()) hash = (hash * 31 + ch.codePointAt(0)!) | 0;
  return Math.abs(hash) % PALETTE.length;
}

export interface AvatarProps extends Omit<ViewProps, "children"> {
  /** Person or company name: drives the initials, the tile colour and the accessible name. */
  name: string;
  /** Photo or logo URL. Initials show while it loads and if it fails. */
  src?: string | null;
  /** Override the derived initials (e.g. a customer short code). */
  initials?: string;
  /** `xs` 20, `sm` 24, `md` 32 (default), `lg` 40, `xl` 56 dp. */
  size?: AvatarSize;
  /** `circle` (default) for people, `square` for companies/products. */
  shape?: "circle" | "square";
  /** `cover` (default) for photos, `contain` for logos. */
  fit?: "cover" | "contain";
  /** Presence/status dot in the bottom-right corner. */
  status?: StatusTone;
  /** Screen-reader text for `status`, appended to the name ("Anna Muster, online"). */
  statusLabel?: string;
  /** Hide from assistive tech when the name is already written next to it. */
  decorative?: boolean;
}

/** A person's or company's picture with an initials fallback in a deterministic colour. */
export function Avatar({
  name,
  src,
  initials,
  size = "md",
  shape = "circle",
  fit = "cover",
  status,
  statusLabel,
  decorative = false,
  style,
  ...props
}: AvatarProps) {
  const theme = useTheme();
  const [state, setState] = useState<{ src: string | null | undefined; result: "loading" | "loaded" | "error" }>({
    src,
    result: "loading",
  });
  // Every `src` change (also to nothing and back) starts a fresh load.
  if (state.src !== src) setState({ src, result: "loading" });
  const result = state.src === src ? state.result : "loading";
  const dims = SIZE[size];
  const radius = shape === "circle" ? dims.box / 2 : theme.radius.md;
  const showImage = Boolean(src) && result !== "error";
  const loaded = showImage && result === "loaded";
  const [bg, fg] = PALETTE[avatarColorIndex(name)]![theme.scheme];
  const label = statusLabel ? `${name}, ${statusLabel}` : name;

  return (
    <View
      {...props}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : "image"}
      accessibilityLabel={decorative ? undefined : label}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? "no-hide-descendants" : "auto"}
      style={[{ width: dims.box, height: dims.box }, style]}
    >
      <View
        style={{
          width: "100%",
          height: "100%",
          borderRadius: radius,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: loaded ? "transparent" : bg,
        }}
      >
        {loaded ? null : (
          <Text testID="avatar-initials" style={{ color: fg, fontSize: dims.font, fontWeight: "600", lineHeight: dims.font + 2 }}>
            {initials ?? getInitials(name)}
          </Text>
        )}
        {showImage ? (
          <Image
            testID="avatar-image"
            source={{ uri: src as string }}
            resizeMode={fit}
            onLoad={() => setState({ src, result: "loaded" })}
            onError={() => setState({ src, result: "error" })}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: loaded ? 1 : 0 }}
          />
        ) : null}
      </View>
      {status ? (
        <View
          testID="avatar-status"
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: "absolute",
            right: shape === "square" ? -2 : 0,
            bottom: shape === "square" ? -2 : 0,
            width: dims.dot,
            height: dims.dot,
            borderRadius: dims.dot / 2,
            borderWidth: 2,
            borderColor: theme.colors.background,
            backgroundColor: toneDotColor(theme, status),
          }}
        />
      ) : null}
    </View>
  );
}

export interface AvatarGroupItem {
  /** Stable key; defaults to the name. */
  id?: string;
  name: string;
  src?: string | null;
  status?: StatusTone;
}

export interface AvatarGroupLabels {
  /** Accessible name and visible text of the overflow chip. */
  more: (count: number) => string;
}

export const avatarGroupLabelsFor = ({ t }: IntegratedI18n): AvatarGroupLabels => ({
  more: (count) => t("avatarGroup.more", { count }),
});

export const defaultAvatarGroupLabels: AvatarGroupLabels = /* @__PURE__ */ avatarGroupLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface AvatarGroupProps extends Omit<ViewProps, "children"> {
  items: AvatarGroupItem[];
  /** Avatars shown before the "+N" chip. @default 4 */
  max?: number;
  size?: AvatarSize;
  shape?: AvatarProps["shape"];
  labels?: Partial<AvatarGroupLabels>;
  /** Accepted for web parity; the fan-out on hover has no native counterpart. */
  animated?: boolean;
}

/** Overlapping avatars with a "+N" chip for the rest; the group's accessible name lists everyone. */
export function AvatarGroup({
  items,
  max = 4,
  size = "md",
  shape = "circle",
  labels,
  animated: _animated,
  style,
  ...props
}: AvatarGroupProps) {
  const theme = useTheme();
  const l = useLabels(avatarGroupLabelsFor, labels);
  // Showing "+1" in place of the one remaining avatar saves no space; show it instead.
  const limit = items.length === max + 1 ? items.length : Math.max(0, max);
  const visible = items.slice(0, limit);
  const hidden = items.slice(limit);
  const dims = SIZE[size];
  const overlap = size === "xs" || size === "sm" ? -4 : -6;
  const round = shape === "circle" ? (dims.box + 4) / 2 : theme.radius.md;

  return (
    <View
      {...props}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={items.map((item) => item.name).join(", ")}
      style={[{ flexDirection: "row", alignItems: "center" }, style]}
    >
      {visible.map((item, index) => (
        <View
          key={item.id ?? item.name}
          testID="avatar-group-item"
          style={{
            marginLeft: index === 0 ? 0 : overlap,
            zIndex: visible.length - index,
            borderRadius: round,
            borderWidth: 2,
            borderColor: theme.colors.background,
            backgroundColor: theme.colors.background,
          }}
        >
          <Avatar name={item.name} src={item.src} status={item.status} size={size} shape={shape} decorative />
        </View>
      ))}
      {hidden.length > 0 ? (
        <View
          testID="avatar-group-overflow"
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${l.more(hidden.length)}: ${hidden.map((item) => item.name).join(", ")}`}
          style={{
            marginLeft: visible.length === 0 ? 0 : overlap,
            zIndex: visible.length + 1,
            width: dims.box + 4,
            height: dims.box + 4,
            borderRadius: round,
            borderWidth: 2,
            borderColor: theme.colors.background,
            backgroundColor: theme.colors.muted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: dims.font, fontWeight: "600", color: theme.colors.mutedForeground }}>+{hidden.length}</Text>
        </View>
      ) : null}
    </View>
  );
}
