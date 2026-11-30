import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import { useFormatLocale, useIntegratedI18n } from "../../i18n/locale";
import { formatLocaleNumber } from "../../lib/numberField";
import { cn } from "../../lib/utils";

export interface TrendDeltaProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The change, e.g. `4` for +4%. Its sign picks the arrow and the colour; `NaN`/`Infinity` show "—". */
  value: number;
  /** Text for the size of the change (gets `Math.abs(value)`, unrounded). @default locale number with at most 1 decimal + `%`, e.g. `"4%"`, `"1.5%"` */
  format?: (abs: number) => string;
  /** Muted text after the change, e.g. `"vs PY"`. */
  suffix?: ReactNode;
  /** Lower is better (costs, churn, overdue days): a fall is green, a rise red. */
  invert?: boolean;
  /** BCP 47 tag for the default `format`. @default the `BmsLocaleProvider` locale, else `de-CH` */
  locale?: string;
}

/**
 * "▲ 4% vs PY": a change against a previous period or target, green when it is
 * good and red when it is bad. Use it in KPI tiles, table cells and list rows.
 */
export const TrendDelta = ({ value, format, suffix, invert = false, locale, className, ...props }: TrendDeltaProps): ReactElement => {
  const tag = useFormatLocale(locale);
  const { t } = useIntegratedI18n();
  // Sign and colour follow the value at 1 decimal (rounded on the magnitude, so ±0.05 behave alike):
  // 0.04 is a flat "0%", not a green "▲ 0%".
  const shown = Number.isFinite(value) ? (Math.sign(value) * Math.round(Math.abs(value) * 10)) / 10 : 0;
  const text = !Number.isFinite(value)
    ? "—"
    : format
      ? format(Math.abs(value))
      : `${formatLocaleNumber(Math.abs(shown), tag, { formatOptions: { maximumFractionDigits: 1 } })}%`;
  const good = invert ? shown < 0 : shown > 0;
  return (
    <span
      data-trend={shown > 0 ? "up" : shown < 0 ? "down" : "flat"}
      className={cn("text-xs tabular-nums", className)}
      {...props}
    >
      <span
        className={cn(
          "font-semibold whitespace-nowrap",
          shown === 0 ? "text-muted-foreground" : good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-300",
        )}
      >
        {shown !== 0 && (
          <>
            <span aria-hidden="true" className="me-0.5 text-[0.8em]">{shown > 0 ? "▲" : "▼"}</span>
            {/* The arrow is decorative; screen readers get the sign instead. */}
            <span className="sr-only">{shown > 0 ? "+" : "−"}</span>
          </>
        )}
        {text}
        {/* Good/bad is otherwise colour only. */}
        {shown !== 0 && <span className="sr-only"> ({t(good ? "trendDelta.better" : "trendDelta.worse")})</span>}
      </span>
      {/* Plain inline text, so a long suffix wraps like a sentence, not as a column. */}
      {suffix != null && <span className="ms-1 text-pretty text-muted-foreground">{suffix}</span>}
    </span>
  );
};
