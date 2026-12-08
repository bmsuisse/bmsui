// Constructing an Intl formatter costs ~100µs+; a Calendar renders 42 day labels per render.
const MAX_ENTRIES = 100;
const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

function cached<T>(store: Map<string, T>, locale: string, options: object | undefined, create: () => T): T {
  const key = `${locale}|${options ? JSON.stringify(options) : ""}`;
  let formatter = store.get(key);
  if (!formatter) {
    formatter = create();
    // Locales and option sets are a handful per app; the cap only guards against unbounded dynamic options.
    if (store.size >= MAX_ENTRIES) store.clear();
    store.set(key, formatter);
  }
  return formatter;
}

/** A shared `Intl.DateTimeFormat` for `locale` + `options` (created once, then reused). Do not mutate it. */
export function getDateTimeFormat(locale: string, options?: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return cached(dateTimeFormats, locale, options, () => new Intl.DateTimeFormat(locale, options));
}

/** A shared `Intl.NumberFormat` for `locale` + `options` (created once, then reused). Do not mutate it. */
export function getNumberFormat(locale: string, options?: Intl.NumberFormatOptions): Intl.NumberFormat {
  return cached(numberFormats, locale, options, () => new Intl.NumberFormat(locale, options));
}
