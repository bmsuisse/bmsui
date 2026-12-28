import { XMarkIcon } from "@heroicons/react/20/solid";
import type { ReactElement } from "react";
import { MOTION_CHIP_ENTER, MOTION_PRESS } from "../../lib/motion";
import { cn } from "../../lib/utils";
import type { FacetDefinition, FacetFilterValue } from "./FacetFilter";
import { parseFacetRange } from "./rangeFacets";
import { getI18n, useLabels } from "../../i18n/locale";
import type { IntegratedI18n } from "../../i18n/locale";

export interface ActiveFacetsLabels {
  /** Button that clears everything. */
  clearAll: string;
  /** Accessible name of a chip's remove button, e.g. "Remove Acme AG". */
  remove: (label: string) => string;
  /** Accessible name of the chip list. */
  listLabel: string;
}

export const activeFacetsLabelsFor = ({ t }: IntegratedI18n): ActiveFacetsLabels => ({
  clearAll: t("activeFacets.clearAll"),
  remove: (label) => t("activeFacets.remove", { label }),
  listLabel: t("activeFacets.listLabel"),
});

export const defaultActiveFacetsLabels: ActiveFacetsLabels = /* @__PURE__ */ activeFacetsLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface ActiveFacetsProps {
  facets: FacetDefinition[];
  value: FacetFilterValue;
  onValueChange: (next: FacetFilterValue) => void;
  labels?: Partial<ActiveFacetsLabels>;
  className?: string;
}

function textOf(facet: FacetDefinition, selected: string): string {
  if (facet.type === "boolean") return facet.label;
  if (facet.type === "range" || facet.type === "dateRange") {
    const [low, high] = parseFacetRange(selected);
    const unit = facet.type === "range" && facet.range?.unit ? ` ${facet.range.unit}` : "";
    const span = low && high ? `${low} – ${high}` : low ? `≥ ${low}` : `≤ ${high}`;
    return `${facet.label}: ${span}${unit}`;
  }
  const option = facet.options?.find((entry) => entry.value === selected);
  return typeof option?.label === "string" ? option.label : (option?.value ?? selected);
}

/**
 * The applied filters as removable chips ("Acme AG ×") plus a Clear all link, for the strip above
 * a result list. Pass the same `facets` and `value` as the {@link FacetFilter} next to it. Renders
 * nothing while no filter is active.
 */
export function ActiveFacets({
  facets,
  value,
  onValueChange,
  labels: labelOverrides,
  className,
}: ActiveFacetsProps): ReactElement | null {
  const labels = useLabels(activeFacetsLabelsFor, labelOverrides);
  const chips = facets.flatMap((facet) =>
    (value[facet.key] ?? []).map((selected) => ({ facet, selected, text: textOf(facet, selected) })),
  );
  if (chips.length === 0) return null;

  const remove = (key: string, selected: string): void => {
    const { [key]: current = [], ...rest } = value;
    const next = current.filter((entry) => entry !== selected);
    onValueChange(next.length > 0 ? { ...rest, [key]: next } : rest);
  };

  return (
    <ul aria-label={labels.listLabel} className={cn("flex flex-wrap items-center gap-2", className)}>
      {chips.map(({ facet, selected, text }) => (
        <li key={`${facet.key}:${selected}`} className="max-w-full">
          <button
            type="button"
            aria-label={labels.remove(text)}
            onClick={() => remove(facet.key, selected)}
            className={cn(
              "inline-flex min-h-7 max-w-full items-center gap-1 rounded-[var(--radius-pill,9999px)] border border-foreground/15 bg-background py-1 pr-1.5 pl-2.5 text-xs hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-border",
              MOTION_CHIP_ENTER,
              MOTION_PRESS,
            )}
          >
            <span className="min-w-0 truncate">{text}</span>
            <XMarkIcon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
      <li>
        <button
          type="button"
          onClick={() => onValueChange({})}
          className="rounded-[min(4px,var(--radius,0.625rem))] px-1 font-medium text-foreground/80 text-xs underline underline-offset-2 transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          {labels.clearAll}
        </button>
      </li>
    </ul>
  );
}
