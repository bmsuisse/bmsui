import type { HTMLAttributes, ReactElement } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { cn } from "../../lib/utils";

export interface DayStripDay {
  /** ISO day, `yyyy-mm-dd`. */
  date: string;
  /** Number of dots under the day (appointments, visits); at most 4 are drawn. */
  markers?: number;
  /** Added to the button's accessible name, e.g. `"3 visits"`. Say what the dots mean here. */
  label?: string;
  disabled?: boolean;
}

export interface DayStripProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children"> {
  days: DayStripDay[];
  /** Selected ISO day. */
  value?: string;
  onChange?: (date: string) => void;
  /** BCP 47 tag for weekday names. @default the `BmsLocaleProvider` locale, else `de-CH` */
  locale?: string;
}

const toDate = (iso: string): Date => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year!, month! - 1, day);
};

/**
 * A row of day buttons (weekday + date + dots for what is planned) to switch a
 * day view: a calendar or route-planning week. For picking any date use `Calendar`.
 */
export const DayStrip = ({ days, value, onChange, locale, className, ...props }: DayStripProps): ReactElement => {
  const tag = useFormatLocale(locale);
  const weekday = new Intl.DateTimeFormat(tag, { weekday: "short" });
  const full = new Intl.DateTimeFormat(tag, { dateStyle: "full" });
  return (
    <div
      role="group"
      className={cn("grid gap-2", className)}
      style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      {...props}
    >
      {days.map((day) => {
        const date = toDate(day.date);
        const selected = day.date === value;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={selected}
            aria-label={day.label ? `${full.format(date)}, ${day.label}` : full.format(date)}
            disabled={day.disabled}
            onClick={() => onChange?.(day.date)}
            className={cn(
              "flex min-h-14 min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-foreground hover:bg-muted",
            )}
          >
            <span className={cn("text-[11px]", !selected && "text-muted-foreground")}>{weekday.format(date)}</span>
            <span className="text-base leading-none font-semibold tabular-nums">{date.getDate()}</span>
            <span aria-hidden="true" className="flex h-1.5 gap-0.5">
              {Array.from({ length: Math.min(4, day.markers ?? 0) }, (_, i) => (
                <span key={i} className={cn("size-1.5 rounded-full", selected ? "bg-primary-foreground" : "bg-primary dark:bg-ring")} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
};
