import { memo, type ComponentType, type KeyboardEvent, type ReactElement } from "react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { type ErrorInput, toErrorInfo } from "../../lib/errorState";
import { cn } from "../../lib/utils";
import { Skeleton } from "../../primitives/skeleton";
import { ProgressBar, type ProgressTone } from "../progress/ProgressBar";
import { useIntegratedI18n } from "../../i18n/locale";

/** Color intent of a KPI value, sub text or progress bar: `warn` and `danger` flag something worth acting on, `success` something on track. */
export type KpiTone = "default" | "success" | "warn" | "danger";

/** Text colors per tone, tuned to stay readable on the card surface in light and dark. `default` keeps the card's own text color. */
const TONE_TEXT: Record<KpiTone, string> = {
  default: "",
  success: "text-emerald-700 dark:text-emerald-300",
  warn: "text-amber-700 dark:text-amber-300",
  danger: "text-red-700 dark:text-red-300",
};

const PROGRESS_TONE: Record<KpiTone, ProgressTone> = {
  default: "default",
  success: "success",
  warn: "warning",
  danger: "error",
};

/** The `mini` / `default` target bar: a small `ProgressBar` with its text beside it. */
function KpiProgress({
  progress,
  label,
  ariaLabel,
  tone,
  className,
}: {
  progress: number;
  label?: string;
  ariaLabel: string;
  tone: KpiTone;
  className?: string;
}): ReactElement {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <ProgressBar value={progress} size="sm" tone={PROGRESS_TONE[tone]} aria-label={ariaLabel} className="min-w-4 flex-1" />
      {label ? <span className="min-w-0 max-w-full truncate text-[0.6875rem] font-semibold text-muted-foreground tabular-nums">{label}</span> : null}
    </div>
  );
}

export interface KpiCardProps {
  label: string;
  value?: string | number | null;
  icon?: ComponentType<{ className?: string }>;
  badge?: { text: string; positive?: boolean };
  badgeLabel?: string;
  /** @default "default" */
  variant?: "hero" | "mini" | "default" | "donut";
  loading?: boolean;
  /** The metric failed to load: replaces the value with "—" and a warning marker (message in its tooltip) in every variant. */
  error?: ErrorInput;
  /** Shows a Retry link under the error marker. */
  onRetry?: () => void;
  sub?: string;
  /** Colors `sub` on the mini variant — "warn"/"danger" flag something worth acting on (overdue, at-risk), "success" something on track, "default" stays muted. */
  subTone?: KpiTone;
  /** Colors the value on the `mini` and `default` variants (the `hero` is white on its brand surface, the `donut` shows no single value). A missing value keeps its muted dash. @default "default" */
  valueTone?: KpiTone;
  /** Mini variant: `"inline"` puts the value before the label on one row (a compact filter chip), `"stacked"` the label above the value. @default "stacked" */
  layout?: "stacked" | "inline";
  /** Makes the icon (mini variant) or the whole card clickable. */
  href?: string;
  /** Mini, default and donut variants: makes the whole card a button (focusable, Enter/Space) that calls this, e.g. to filter by the metric. */
  onClick?: () => void;
  /** With `onClick`: the card is the active choice (`aria-pressed`, highlighted ring), e.g. a filter that is on. */
  selected?: boolean;
  sparkline?: number[];
  /** Any CSS color. @default currentColor, i.e. `text-primary` in light mode and `text-ring` in dark (the dark `--primary` is too dark for a thin line) */
  sparklineColor?: string;
  /** 0-100 achievement-vs-target bar under the value. On `hero` it is white on the brand surface; on `mini` (stacked layout) and `default` it is a `role="progressbar"` named by `label` (or `progressAriaLabel`) and colored by `progressTone`. */
  progress?: number;
  /** Short text next to the bar, e.g. "72% of target". */
  progressLabel?: string;
  /** Fill color of the `mini` and `default` bar (a `hero` bar stays white). @default "default" */
  progressTone?: KpiTone;
  /** Accessible name of the `mini` / `default` progress bar. @default `label` */
  progressAriaLabel?: string;
  /** Donut variant only: the proportions to render as a ring chart, with a legend listing each segment's share. */
  segments?: DonutSegment[];
  /** Donut variant only: big label centered in the ring. Defaults to the sum of `segments`' values. */
  centerValue?: string;
  /** Any CSS color/gradient, overriding the variant's default surface (`--color-primary` for `hero`, `bg-background` for the rest). */
  background?: string;
  /** For E2E tests to target a specific tile unambiguously when `label` also appears elsewhere on the page (e.g. a chart legend). */
  testId?: string;
}

export interface DonutSegment {
  label: string;
  value: number;
  /** @default a color from the built-in palette, cycling by index */
  color?: string;
}

/** Falls back to a fixed palette when the consuming app hasn't registered `--chart-1`..`--chart-6` — see the "Chart tokens" docs. */
const DONUT_COLORS = [
  "var(--chart-1, #3b82f6)",
  "var(--chart-2, #22c55e)",
  "var(--chart-3, #f59e0b)",
  "var(--chart-4, #8b5cf6)",
  "var(--chart-5, #ef4444)",
  "var(--chart-6, #06b6d4)",
];

export function DonutChart({
  data,
  size = 96,
  thickness = 14,
  centerValue,
  centerLabel,
}: {
  data: DonutSegment[];
  size?: number;
  thickness?: number;
  centerValue?: string;
  centerLabel?: string;
}): ReactElement | null {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total <= 0) return null;

  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" className="text-muted/40" strokeWidth={thickness} />
        {data.map((segment, i) => {
          const fraction = segment.value / total;
          const dash = fraction * circumference;
          const el = (
            <circle
              key={segment.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={segment.color ?? DONUT_COLORS[i % DONUT_COLORS.length]}
              strokeWidth={thickness}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap={data.length > 1 ? "butt" : "round"}
            />
          );
          offset += dash;
          return el;
        })}
      </svg>
      {(centerValue || centerLabel) && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && <span className="text-base font-[weight:var(--kpi-value-weight,900)] tracking-tight text-foreground tabular-nums">{centerValue}</span>}
          {centerLabel && <span className="text-[0.5625rem] font-medium text-muted-foreground uppercase">{centerLabel}</span>}
        </div>
      )}
    </div>
  );
}

export function Sparkline({ data, color }: { data: number[]; color?: string }): ReactElement | null {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const W = 72;
  const H = 28;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * W},${H - ((v - min) / range) * (H - 2) - 1}`)
    .join(" ");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={cn("overflow-visible opacity-70", !color && "text-primary dark:text-ring")}>
      <polyline points={pts} fill="none" stroke={color ?? "currentColor"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AreaSparkline({ data, color }: { data: number[]; color?: string }): ReactElement | null {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const W = 200;
  const H = 28;
  const P = 2;
  const xs = data.map((_, i) => (i / (data.length - 1)) * W);
  const ys = data.map((v) => H - ((v - min) / range) * (H - 2 * P) - P);
  const linePts = xs.map((x, i) => `${x},${ys[i]}`).join(" ");
  const areaPath = `M${xs[0]},${H} ` + xs.map((x, i) => `L${x},${ys[i]}`).join(" ") + ` L${xs[xs.length - 1]},${H} Z`;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={cn("overflow-visible", !color && "text-primary dark:text-ring")}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="kpi-card-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color ?? "currentColor"} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color ?? "currentColor"} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#kpi-card-spark-fill)" />
      <polyline points={linePts} fill="none" stroke={color ?? "currentColor"} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={xs[xs.length - 1]} cy={ys[ys.length - 1]} r="2.5" fill={color ?? "currentColor"} />
    </svg>
  );
}

const rowBetween = "flex items-center justify-between gap-2";

/**
 * Dashboard KPI tile in three variants — `hero` (large, primary-colored,
 * for the single headline metric), `default` (bordered card for a KPI
 * grid), and `mini` (compact, for dense grids of secondary metrics).
 * Optionally shows a badge, a trend sparkline, and a progress-vs-target bar.
 * `valueTone`, `subTone` and `progressTone` color the number, the sub line and
 * the bar by intent (`success` / `warn` / `danger`); a missing `value` renders
 * an en dash in every variant.
 */
function pressProps(onClick: (() => void) | undefined, selected: boolean | undefined) {
  if (!onClick) return {};
  return {
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": selected ?? false,
    onClick,
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onClick();
      }
    },
  };
}

const PRESS_CLASS =
  "cursor-pointer hover:border-primary/40 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const SELECTED_CLASS = "border-primary ring-2 ring-primary/40";

export const KpiCard = /* @__PURE__ */ memo(function KpiCard({
  label,
  value,
  icon: Icon,
  badge,
  badgeLabel,
  variant = "default",
  layout = "stacked",
  loading = false,
  error,
  onRetry,
  sub,
  subTone = "default",
  valueTone = "default",
  href,
  onClick,
  selected,
  sparkline,
  sparklineColor,
  progress,
  progressLabel,
  progressTone = "default",
  progressAriaLabel,
  segments,
  centerValue,
  background,
  testId,
}: KpiCardProps): ReactElement {
  const { t } = useIntegratedI18n();
  const errorInfo = loading ? undefined : toErrorInfo(error, t("errorState.unknown"));
  if (errorInfo) {
    const hero = variant === "hero";
    return (
      <div
        data-slot="kpi-card"
        data-testid={testId}
        role="status"
        className={cn(
          "flex min-w-0 flex-col gap-1 rounded-2xl border border-destructive/40 bg-background p-3 [overflow-wrap:anywhere]",
          hero && "col-span-2 flex-1 lg:col-span-1 lg:max-w-[340px] lg:min-w-[260px]",
        )}
      >
        <p className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
        <p className="flex items-center gap-1.5 text-xl font-bold text-muted-foreground">
          —
          <ExclamationTriangleIcon className="h-4 w-4 text-destructive" aria-hidden="true" />
        </p>
        <p className="truncate text-xs text-red-700 dark:text-red-300">
          {errorInfo.message ?? errorInfo.title ?? t("kpiCard.failed")}
        </p>
        {onRetry ? (
          <button type="button" onClick={onRetry} className="self-start text-xs text-red-700 underline underline-offset-2 dark:text-red-300">
            {t("kpiCard.retry")}
          </button>
        ) : null}
      </div>
    );
  }
  // Inline style, so it wins over the variants' own `bg-background` class.
  const bgStyle = background ? { background } : undefined;
  if (variant === "hero") {
    return (
      <div
        data-slot="kpi-card"
        data-testid={testId}
        className="relative col-span-2 flex min-w-0 flex-1 flex-col gap-1.5 overflow-hidden rounded-2xl p-4 [overflow-wrap:anywhere] md:p-3 lg:col-span-1 lg:max-w-[340px] lg:min-w-[260px]"
        style={{
          background: background ?? "var(--color-primary)",
          boxShadow: `0 2px 10px color-mix(in oklch, ${background ?? "var(--color-primary)"} 18%, transparent)`,
        }}
      >
        <div className="relative flex items-start justify-between gap-2">
          <p className="min-w-0 text-[0.6875rem] font-bold tracking-[0.14em] text-white uppercase">{label}</p>
          {Icon && (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/20">
              <Icon className="h-3 w-3 text-white/90" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="relative min-w-0">
          {loading ? (
            <div className="h-6 w-28 animate-pulse rounded-lg bg-white/15" />
          ) : (
            <p className="min-w-0 text-xl leading-tight font-black tracking-tight text-white tabular-nums [overflow-wrap:anywhere] sm:text-2xl md:text-[1.375rem]">
              {value ?? "—"}
            </p>
          )}
        </div>

        {(badge || badgeLabel) && !loading && (
          <div className="relative flex flex-wrap items-center gap-2">
            {badge && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-[var(--radius-pill,9999px)] px-2.5 py-0.5 text-[0.6875rem] font-bold tabular-nums ring-1",
                  badge.positive ? "bg-black/10 text-white ring-white/40" : "bg-black/25 text-white ring-white/15",
                )}
              >
                {badge.text}
              </span>
            )}
            {badgeLabel && <span className="text-[0.6875rem] text-white">{badgeLabel}</span>}
          </div>
        )}

        {sub && !loading && (
          <p className="relative -mt-1 text-[0.6875rem] font-medium text-white tabular-nums">{sub}</p>
        )}

        {progress != null && !loading && (
          <div className="relative flex min-w-0 items-center gap-1.5">
            <div className="h-1 min-w-4 flex-1 overflow-hidden rounded-[var(--radius-pill,9999px)] bg-white/20">
              <div className="h-1 rounded-[var(--radius-pill,9999px)] bg-white/85" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
            </div>
            {progressLabel && <span className="min-w-0 max-w-full truncate text-[0.6875rem] font-semibold text-white tabular-nums">{progressLabel}</span>}
          </div>
        )}

        {/* Area sparkline pinned to bottom, always white: the hero card's own
            background is the `var(--color-primary)` gradient above, so a
            primary-colored line (the default) disappears against it. */}
        {sparkline && sparkline.length > 1 && !loading && (
          <div className="relative -mx-4 mt-auto -mb-4 md:-mx-3 md:-mb-3">
            <AreaSparkline data={sparkline} color="#ffffff" />
          </div>
        )}
      </div>
    );
  }

  if (variant === "mini") {
    const iconSlot = Icon ? (
      href ? (
        <a
          href={href}
          aria-label={label}
          className="tap-target flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 dark:bg-ring/15 text-primary dark:text-ring transition-[background-color,scale] hover:bg-primary/20 dark:hover:bg-ring/25 active:scale-90 motion-reduce:transition-none md:h-6 md:w-6"
        >
          <Icon className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
        </a>
      ) : (
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/10 dark:bg-ring/15 text-primary dark:text-ring md:h-6 md:w-6">
          <Icon className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
        </div>
      )
    ) : null;

    return (
      <div
        data-slot="kpi-card"
        data-testid={testId}
        style={bgStyle}
        {...pressProps(onClick, selected)}
        className={cn(
          "flex h-full min-w-0 flex-1 overflow-hidden rounded-2xl border border-border bg-background p-3 transition-shadow md:p-2.5 [overflow-wrap:anywhere]",
          layout === "inline" ? "flex-row flex-wrap items-center gap-2" : "flex-col gap-1.5",
          href && "hover:border-primary/20 hover:shadow-md",
          onClick && PRESS_CLASS,
          onClick && selected && SELECTED_CLASS,
        )}
      >
        <div className={cn(rowBetween, layout === "inline" && "order-2 min-w-0 flex-1")}>
          <p className="min-w-0 text-[0.6875rem] font-[weight:var(--kpi-label-weight,700)] tracking-[var(--kpi-label-tracking,0.12em)] text-muted-foreground [text-transform:var(--kpi-label-transform,uppercase)]">{label}</p>
          {iconSlot}
        </div>

        <div className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1", layout === "inline" ? "order-1 max-w-full flex-none" : "flex-1")}>
          {loading ? (
            <Skeleton className="h-6 w-16" />
          ) : (
            <>
              <p
                className={cn(
                  "min-w-0 max-w-full animate-in truncate text-[1.25rem] leading-none font-[weight:var(--kpi-value-weight,900)] tracking-tight duration-200 fade-in-0 tabular-nums motion-reduce:animate-none md:[font-size:var(--kpi-value-size,1rem)]",
                  value == null || valueTone === "default" ? "text-foreground" : TONE_TEXT[valueTone],
                )}
              >
                {value ?? "—"}
              </p>
              {badge && (
                <span
                  className={cn(
                    "shrink-0 animate-in rounded-md px-1.5 py-0.5 text-[0.6875rem] font-bold duration-200 fade-in-0 tabular-nums motion-reduce:animate-none",
                    badge.positive
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {badge.text}
                </span>
              )}
            </>
          )}
        </div>

        {(sub || sparkline) && !loading && (
          <div className={cn("flex items-end justify-between gap-2", layout === "inline" && "order-3")}>
            {sub && (
              <p
                className={cn(
                  "text-[0.6875rem]",
                  subTone === "default" ? "text-muted-foreground" : cn("font-semibold", TONE_TEXT[subTone]),
                )}
              >
                {sub}
              </p>
            )}
            {sparkline && <Sparkline data={sparkline} color={sparklineColor} />}
          </div>
        )}

        {progress != null && !loading && layout === "stacked" && (
          <KpiProgress progress={progress} label={progressLabel} ariaLabel={progressAriaLabel ?? label} tone={progressTone} />
        )}
      </div>
    );
  }

  if (variant === "donut") {
    const total = segments?.reduce((sum, s) => sum + s.value, 0) ?? 0;

    return (
      <div
      data-slot="kpi-card"
      data-testid={testId}
      style={bgStyle}
      {...pressProps(onClick, selected)}
      className={cn(
        "min-w-0 rounded-xl border border-border bg-background p-5 [overflow-wrap:anywhere]",
        onClick && PRESS_CLASS,
        onClick && selected && SELECTED_CLASS,
      )}
    >
        <div className={rowBetween}>
          <p className="min-w-0 text-[0.6875rem] font-[weight:var(--kpi-label-weight,700)] tracking-[var(--kpi-label-tracking,0.12em)] text-muted-foreground [text-transform:var(--kpi-label-transform,uppercase)]">{label}</p>
          {Icon && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/8 dark:bg-ring/15 text-primary dark:text-ring">
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
          )}
        </div>

        {loading ? (
          <div className="mt-3 flex items-center gap-4">
            <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ) : segments && segments.length > 0 ? (
          <div className="mt-3 flex items-center gap-4">
            <DonutChart data={segments} centerValue={centerValue ?? String(total)} />
            <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
              {segments.map((segment, i) => (
                <li key={segment.label} className="flex items-center gap-2 text-[0.75rem]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: segment.color ?? DONUT_COLORS[i % DONUT_COLORS.length] }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{segment.label}</span>
                  <span className="shrink-0 font-semibold text-foreground tabular-nums">
                    {total > 0 ? `${Math.round((segment.value / total) * 100)}%` : segment.value}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <span className="mt-3 block text-2xl font-black text-muted-foreground/40">—</span>
        )}

        {sub && !loading && <p className="mt-2.5 text-[0.6875rem] text-muted-foreground tabular-nums">{sub}</p>}
      </div>
    );
  }

  // Default variant: splits a value like "12 kunden" or "42 %" into a
  // large number plus a small prefix/suffix unit.
  const strValue = value != null ? String(value) : null;
  const parts = strValue ? strValue.split(/\s(.+)/) : null;
  const plain = !parts || parts.length === 1;
  const isSuffix = !plain && /^\d/.test(parts![0]!) && parts![1]!.length <= 3;
  const prefix = isSuffix ? null : parts?.[0];
  const number = isSuffix ? parts![0] : (parts?.[1] ?? parts?.[0]);
  const suffix = isSuffix ? parts![1] : null;
  const valueColor = valueTone === "default" ? "text-foreground" : TONE_TEXT[valueTone];

  return (
    <div
      data-slot="kpi-card"
      data-testid={testId}
      style={bgStyle}
      {...pressProps(onClick, selected)}
      className={cn(
        "min-w-0 rounded-xl border border-border bg-background p-5 [overflow-wrap:anywhere]",
        onClick && PRESS_CLASS,
        onClick && selected && SELECTED_CLASS,
      )}
    >
      <div className={rowBetween}>
        <p className="min-w-0 text-[0.6875rem] font-[weight:var(--kpi-label-weight,700)] tracking-[var(--kpi-label-tracking,0.12em)] text-muted-foreground [text-transform:var(--kpi-label-transform,uppercase)]">{label}</p>
        {Icon && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-primary/8 dark:bg-ring/15 text-primary dark:text-ring">
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-3">
        {loading ? (
          <Skeleton className="h-7 w-20" />
        ) : value == null ? (
          <span className="text-2xl font-black text-muted-foreground/40">—</span>
        ) : plain ? (
          <span className={cn("animate-in text-2xl font-[weight:var(--kpi-value-weight,900)] tracking-tight duration-200 fade-in-0 tabular-nums motion-reduce:animate-none", valueColor)}>
            {strValue}
          </span>
        ) : (
          <span className={cn("animate-in font-[weight:var(--kpi-value-weight,900)] tracking-tight duration-200 fade-in-0 tabular-nums motion-reduce:animate-none", valueColor)}>
            {prefix && <span className="text-sm text-muted-foreground">{prefix} </span>}
            <span className="text-2xl">{number}</span>
            {suffix && <span className="text-sm text-muted-foreground"> {suffix}</span>}
          </span>
        )}
        {sub && !loading && <p className="mt-0.5 text-[0.6875rem] text-muted-foreground tabular-nums">{sub}</p>}
      </div>

      {(badge || badgeLabel || sparkline) && !loading && (
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span
                className={cn(
                  "rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums",
                  badge.positive
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {badge.text}
              </span>
            )}
            {badgeLabel && <span className="text-[0.6875rem] text-muted-foreground">{badgeLabel}</span>}
          </div>
          {sparkline && <Sparkline data={sparkline} color={sparklineColor} />}
        </div>
      )}

      {progress != null && !loading && (
        <KpiProgress progress={progress} label={progressLabel} ariaLabel={progressAriaLabel ?? label} tone={progressTone} className="mt-2.5" />
      )}
    </div>
  );
});
