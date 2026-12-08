import { type HTMLAttributes, type ReactElement, useEffect, useRef } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { isoToDate, longDayLabel } from "../../lib/calendar";
import { getDateTimeFormat } from "../../lib/intlCache";
import { cn } from "../../lib/utils";

export interface DayStripDay {
  /** ISO day, `yyyy-mm-dd`; a datetime is cut to its day for display, selection, key and `onChange`. */
  date: string;
  /** Number of dots under the day (appointments, visits); at most 4 are drawn. */
  markers?: number;
  /** Added to the button's accessible name, e.g. `"3 visits"`. Say what the dots mean here. */
  label?: string;
  disabled?: boolean;
}

export interface DayStripProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "children"> {
  /** Name of the group for screen readers, e.g. `"Week 45"`. Pass it: an unnamed group says nothing. */
  "aria-label"?: string;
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
export const DayStrip = ({ days, value, onChange, locale, className, ...props }: DayStripProps): ReactElement => {
  const tag = useFormatLocale(locale);
  const weekday = getDateTimeFormat(tag, { weekday: "short" });
  const strip = useRef<HTMLDivElement>(null);
  // Keep the selected day visible when the strip scrolls (two weeks on a phone). Moves only the strip's
  // own scrollLeft: scrollIntoView would also scroll the page to a strip below the fold.
  useEffect(() => {
    const box = strip.current;
    const button = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !button) return;
    const outer = box.getBoundingClientRect();
    const inner = button.getBoundingClientRect();
    if (inner.left < outer.left) box.scrollLeft -= outer.left - inner.left + 4;
    else if (inner.right > outer.right) box.scrollLeft += inner.right - outer.right + 4;
  }, [value, days]);
  return (
    <div
      ref={strip}
      role="group"
      {...props}
      // Days share the width but never get narrower than 2.5rem (a week fits a 360px phone with 16px gutters);
      // more days, or a narrower screen, scroll sideways.
      // -m-1 p-1 keeps the focus ring inside the scroll box.
      className={cn("-m-1 grid snap-x snap-mandatory scroll-px-1 auto-cols-[minmax(2.5rem,1fr)] grid-flow-col gap-1.5 overflow-x-auto p-1", className)}
    >
      {days.map((day) => {
        const iso = day.date.slice(0, 10);
        const date = isoToDate(iso);
        const name = longDayLabel(iso, tag);
        const selected = iso === value?.slice(0, 10);
        return (
          <button
            key={iso}
            type="button"
            aria-pressed={selected}
            aria-label={day.label ? `${name}, ${day.label}` : name}
            disabled={day.disabled}
            onClick={() => onChange?.(iso)}
            className={cn(
              "flex min-h-14 min-w-0 snap-start touch-manipulation flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50",
              selected
                ? "border-transparent bg-primary text-primary-foreground dark:bg-accent dark:text-accent-foreground"
                : "border-foreground/10 bg-background text-foreground hover:bg-foreground/5",
            )}
          >
            <span className={cn("text-[11px]", !selected && "text-muted-foreground")}>{date ? weekday.format(date) : "—"}</span>
            <span className="text-base leading-none font-semibold tabular-nums">{date?.getDate() ?? "—"}</span>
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
