import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { cn } from "../../lib/utils";

export interface TrendDeltaProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  /** The change, e.g. `4` for +4%. Its sign picks the arrow and the colour. */
  value: number;
  /** Text for the size of the change (gets `Math.abs(value)`). @default locale number + `%`, e.g. `"4%"`, `"1.5%"` */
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
  const abs = Math.abs(value);
  const text = format ? format(abs) : `${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(abs)}%`;
  const good = invert ? value < 0 : value > 0;
  return (
    <span
      data-trend={value > 0 ? "up" : value < 0 ? "down" : "flat"}
      className={cn("inline-flex items-baseline gap-1 text-xs tabular-nums", className)}
      {...props}
    >
      <span
        className={cn(
          "inline-flex items-baseline gap-0.5 font-semibold",
          value === 0 ? "text-muted-foreground" : good ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-300",
        )}
      >
        {value !== 0 && (
          <>
            <span aria-hidden="true" className="text-[0.8em]">{value > 0 ? "▲" : "▼"}</span>
            {/* The arrow is decorative; screen readers get the sign instead. */}
            <span className="sr-only">{value > 0 ? "+" : "−"}</span>
          </>
        )}
        {text}
      </span>
      {suffix != null && <span className="text-muted-foreground">{suffix}</span>}
    </span>
  );
};
