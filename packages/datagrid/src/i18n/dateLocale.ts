import type { Locale } from "date-fns";
import { de as dateFnsDe } from "date-fns/locale/de";
import { enGB as dateFnsEnGB } from "date-fns/locale/en-GB";
import { es as dateFnsEs } from "date-fns/locale/es";
import { fr as dateFnsFr } from "date-fns/locale/fr";
import { frCH as dateFnsFrCH } from "date-fns/locale/fr-CH";
import { it as dateFnsIt } from "date-fns/locale/it";
import { itCH as dateFnsItCH } from "date-fns/locale/it-CH";
import { nl as dateFnsNl } from "date-fns/locale/nl";

/**
 * date-fns locale for the calendar of a locale tag, with the Swiss variants
 * (`fr-CH`, `it-CH`) where date-fns has them. `undefined` for plain English,
 * which keeps react-day-picker's own default (en-US).
 */
export function dateLocaleFor(tag: string): Locale | undefined {
  const [language, region] = tag.split(/[-_]/).map((part) => part.toLowerCase());
  const swiss = region === "ch";
  switch (language) {
    case "de":
      return dateFnsDe;
    case "fr":
      return swiss ? dateFnsFrCH : dateFnsFr;
    case "it":
      return swiss ? dateFnsItCH : dateFnsIt;
    case "nl":
      return dateFnsNl;
    case "es":
      return dateFnsEs;
    case "en":
      return region === "gb" ? dateFnsEnGB : undefined;
    default:
      return undefined;
  }
}
