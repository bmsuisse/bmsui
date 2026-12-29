import { useEffect, useMemo, useState } from "react";
import { useFormatLocale } from "../../i18n/locale";
import { getDateTimeFormat } from "../../lib/intlCache";
import { Text } from "../../primitives/text";
import type { TextProps } from "../../primitives/text";
import { formatRelativeTime, relativeRefreshInterval } from "./formatRelativeTime";
import type { RelativeTimeStyle } from "./formatRelativeTime";

export type TimestampFormat = "relative" | "date" | "datetime" | "time";

const ABSOLUTE: Record<Exclude<TimestampFormat, "relative">, Intl.DateTimeFormatOptions> = {
  date: { day: "2-digit", month: "2-digit", year: "numeric" },
  datetime: { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" },
  time: { hour: "2-digit", minute: "2-digit" },
};
const FULL: Intl.DateTimeFormatOptions = { dateStyle: "full", timeStyle: "medium" };

export interface TimestampProps extends Omit<TextProps, "children"> {
  /** A `Date`, ISO string, or epoch **milliseconds** (what `Date.now()` returns). */
  value: Date | string | number;
  /** `relative` (default, "vor 5 Min."), `date` (10.11.2026), `datetime` (10.11.2026, 14:05) or `time` (14:05). */
  format?: TimestampFormat;
  /** BCP 47 locale for all wording and date formats. @default the `BmsLocaleProvider` locale, else "de-CH" */
  locale?: string;
  /** Relative wording length: `short` ("vor 5 Min.", default), `long` ("vor 5 Minuten"), `narrow`. */
  relativeStyle?: RelativeTimeStyle;
  /** Re-render relative text as time passes (every 10s → hourly, depending on age); the timer is cleared on unmount. @default true */
  live?: boolean;
  /** Puts the full date and time into the accessible name, "vor 5 Min. (Dienstag, 10. November 2026 um 14:05:00)" (there is no hover tooltip on native). @default true for `relative`, false otherwise */
  tooltip?: boolean;
  /** Shown when `value` is not a valid date. @default "—" */
  invalidLabel?: string;
  /** Accepted for web parity; the text does not cross-fade on native. */
  animated?: boolean;
}

function toDate(value: Date | string | number): Date {
  return value instanceof Date ? value : new Date(value);
}

/** A point in time: relative by default with the exact date in the accessible name, or a plain absolute value. */
export function Timestamp({
  value,
  format = "relative",
  locale: localeProp,
  relativeStyle = "short",
  live = true,
  tooltip,
  invalidLabel = "—",
  animated: _animated,
  style,
  accessibilityLabel,
  ...props
}: TimestampProps) {
  const locale = useFormatLocale(localeProp);
  const date = useMemo(() => toDate(value), [value]);
  const valid = !Number.isNaN(date.getTime());
  const relative = format === "relative";
  // The reference time restarts when the value or format changes, also while not `live`.
  const clockKey = `${date.getTime()}|${format}`;
  const [clock, setClock] = useState(() => ({ key: clockKey, now: new Date() }));
  if (clock.key !== clockKey) setClock({ key: clockKey, now: new Date() });
  const now = clock.key === clockKey ? clock.now : new Date();
  const setNow = (current: Date): void => setClock((previous) => ({ ...previous, now: current }));

  useEffect(() => {
    if (!relative || !valid || !live) return;
    let handle: ReturnType<typeof setTimeout>;
    const tick = (): void => {
      const current = new Date();
      setNow(current);
      handle = setTimeout(tick, relativeRefreshInterval(date, current));
    };
    handle = setTimeout(tick, relativeRefreshInterval(date, new Date()));
    return () => clearTimeout(handle);
  }, [relative, live, valid, date]);

  if (!valid) return <Text {...props} style={style} accessibilityLabel={accessibilityLabel}>{invalidLabel}</Text>;

  const text = relative ? formatRelativeTime(date, now, locale, relativeStyle) : getDateTimeFormat(locale, ABSOLUTE[format]).format(date);
  const full = (tooltip ?? relative) ? getDateTimeFormat(locale, FULL).format(date) : null;
  return (
    <Text {...props} style={[{ fontVariant: ["tabular-nums"] }, style]} accessibilityLabel={accessibilityLabel ?? (full ? `${text} (${full})` : undefined)}>
      {text}
    </Text>
  );
}
