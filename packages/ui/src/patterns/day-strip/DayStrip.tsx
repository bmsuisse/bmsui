import type { HTMLAttributes, ReactElement } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { isoToDate, longDayLabel } from "../../lib/calendar";
import { cn } from "../../lib/utils";

export interface DayStripDay {
  /** ISO day, `yyyy-mm-dd` (a datetime is cut to its day). */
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

/**
 * A row of day buttons (weekday + date + dots for what is planned) to switch a
 * day view: a calendar or route-planning week. For picking any date use `Calendar`.
 */
export const DayStrip = ({ days, value, onChange, locale, className, style, ...props }: DayStripProps): ReactElement => {
  const tag = useFormatLocale(locale);
  const weekday = new Intl.DateTimeFormat(tag, { weekday: "short" });
  return (
    <div
      role="group"
      {...props}
      className={cn("grid gap-2", className)}
      style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`, ...style }}
    >
      {days.map((day) => {
        const date = isoToDate(day.date);
        const name = longDayLabel(day.date, tag);
        const selected = day.date === value;
        return (
          <button
            key={day.date}
            type="button"
            aria-pressed={selected}
            aria-label={day.label ? `${name}, ${day.label}` : name}
            disabled={day.disabled}
            onClick={() => onChange?.(day.date)}
            className={cn(
              "flex min-h-14 min-w-0 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
              selected
                ? "border-transparent bg-primary text-primary-foreground dark:bg-accent dark:text-accent-foreground"
                : "border-foreground/10 bg-background text-foreground hover:bg-foreground/5",
            )}
          >
            <span className={cn("text-[11px]", !selected && "text-muted-foreground")}>{date ? weekday.format(date) : "—"}</span>
            <span className="text-base leading-none font-semibold tabular-nums">{date?.getDate() ?? day.date}</span>
            <span aria-hidden="true" className="flex h-1.5 gap-0.5">
              {Array.from({ length: Math.min(4, day.markers ?? 0) }, (_, i) => (
                <span key={i} className={cn("size-1.5 rounded-full", selected ? "bg-primary-foreground dark:bg-accent-foreground" : "bg-primary dark:bg-ring")} />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
};
