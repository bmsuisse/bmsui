import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { formatLocaleNumber } from "../../lib/numberField";
import { cn } from "../../lib/utils";
import { clampPercent, FILL, type ProgressTone } from "../progress/ProgressBar";

export interface BarListItem {
  label: ReactNode;
  value: number;
  /** Text on the right. @default `value` as a locale number */
  valueLabel?: ReactNode;
  /** @default "default" (the brand colour) */
  tone?: ProgressTone;
  /** Any CSS colour, e.g. `"var(--chart-3)"`; wins over `tone`. */
  color?: string;
}

export interface BarListProps extends Omit<HTMLAttributes<HTMLUListElement>, "children"> {
  items: BarListItem[];
  /** Value of a full bar. @default the largest `value` */
  max?: number;
  /** BCP 47 tag for the default value text. @default the `BmsLocaleProvider` locale, else `de-CH` */
  locale?: string;
}

/**
 * Ranked horizontal bars: label, bar, value per row ("Pipeline by status",
 * "Purchases by product group"). For one task's progress use `ProgressBar`.
 */
export const BarList = ({ items, max, locale, className, ...props }: BarListProps): ReactElement => {
  const tag = useFormatLocale(locale);
  // NaN/Infinity (e.g. 0/0 upstream) must not turn every bar's width into NaN.
  const top = max ?? Math.max(0, ...items.map((item) => item.value).filter(Number.isFinite));
  return (
    // One grid for all rows (rows are subgrids), so every bar track starts and ends at the same x.
    <ul role="list" className={cn("m-0 grid list-none grid-cols-[minmax(0,6.5rem)_minmax(4rem,1fr)_auto] gap-x-3 gap-y-2 p-0 text-xs", className)} {...props}>
      {items.map((item, index) => (
        <li key={index} className="col-span-3 grid grid-cols-subgrid items-center">
          <span className="break-words text-foreground">{item.label}</span>
          {/* The value text carries the number; the bar only repeats it visually. */}
          <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-[var(--radius-pill,9999px)] bg-foreground/10">
            <span
              className={cn("block h-full rounded-[var(--radius-pill,9999px)]", !item.color && FILL[item.tone ?? "default"])}
              style={{ width: `${clampPercent(item.value, top)}%`, background: item.color }}
            />
          </span>
          <span
            className="max-w-32 truncate text-right font-semibold text-foreground tabular-nums"
            title={typeof item.valueLabel === "string" ? item.valueLabel : undefined}
          >
            {item.valueLabel ?? (formatLocaleNumber(item.value, tag) || "—")}
          </span>
        </li>
      ))}
    </ul>
  );
};
