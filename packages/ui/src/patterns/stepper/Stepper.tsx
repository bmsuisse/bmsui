import { useCallback, useEffect, useRef } from "react";
import { CheckIcon, PlusIcon } from "@heroicons/react/24/outline";
import { useScrollOverflow } from "../../hooks/useScrollOverflow";
import { cn } from "../../lib/utils";
import { useIntegratedI18n } from "../../i18n/locale";

/** The minimal shape this component needs to render one chip in the stepper. */
export interface StepperStep {
  /** 1-based step number, also used as the React key and navigation target. */
  n: number;
  /** Visible label under the chip. */
  label: string;
  /** Small uppercase caption under the label (e.g. a phase/section name). Omit to render no caption. */
  phase?: string;
}

export interface StepperProps {
  /** The current step number (1-based, matches a `StepperStep.n`). */
  step: number;
  /** Highest step number reachable so far -- steps beyond this aren't clickable. */
  maxStep: number;
  /** Called with a step's `n` when a navigable chip is clicked. */
  onNavigate: (n: number) => void;
  /** Called when the trailing "new" button is clicked. Omit to hide that button entirely. */
  onNew?: () => void;
  /** The steps to render, in order. */
  steps: StepperStep[];
  /** Accessible label for the stepper's `<nav>`. @default "Steps" */
  navLabel?: string;
  /** Visible text and title of the trailing `onNew` button. Only relevant when `onNew` is passed. @default "New" */
  newLabel?: string;
  /** `data-testid` for the horizontally-scrolling steps region. @default "stepper-scroll" */
  scrollTestId?: string;
  /** `data-testid` for the trailing `onNew` button, when rendered. */
  newTestId?: string;
  /**
   * Minimum width of the steps track; below it the track scrolls horizontally instead of
   * shrinking further (a number is px, a string is any CSS length, e.g. `"40rem"`). By default
   * the track has no fixed minimum: it fills the available width and only scrolls once the
   * chips themselves no longer fit. Set it to give the chips more room than their own content.
   */
  minWidth?: number | string;
  /** Extra classes for the root element (e.g. to constrain or centre the stepper). */
  className?: string;
}

/**
 * Numbered-chip wizard progress indicator: a row of step chips
 * (done/active/upcoming, connected by a line that fills in as steps complete)
 * that scrolls horizontally only when the chips don't fit, plus an optional
 * trailing "start over" button. Replaces
 * the same shape hand-rolled independently by more than one multi-step
 * wizard.
 *
 * Note: the original OneSales `Stepper` this was ported from also supported
 * a one-off `tinderSubStep` prop that injected a bespoke "matcher" chip
 * between two specific steps for a single screen's own sub-flow. That was
 * deliberately left out of this generic version -- it doesn't generalize
 * meaningfully beyond that one screen. Don't re-add it here; a consumer
 * that needs a one-off extra chip should compose its own around this
 * component instead.
 */
export function Stepper({
  step,
  maxStep,
  onNavigate,
  onNew,
  steps,
  navLabel: navLabelProp,
  newLabel: newLabelProp,
  scrollTestId = "stepper-scroll",
  newTestId,
  minWidth,
  className,
}: StepperProps) {
  const { t } = useIntegratedI18n();
  const navLabel = navLabelProp ?? t("stepper.nav");
  const newLabel = newLabelProp ?? t("stepper.new");
  const stepRefs = useRef(new Map<number, HTMLButtonElement>());
  const containerElRef = useRef<HTMLDivElement | null>(null);
  const { ref: overflowRef, left, right } = useScrollOverflow<HTMLDivElement>();
  const scrollRef = useCallback(
    (node: HTMLDivElement | null) => {
      containerElRef.current = node;
      overflowRef(node);
    },
    [overflowRef],
  );
  const mask =
    left || right
      ? `linear-gradient(to right, ${left ? "transparent, black 2rem" : "black"}, ${right ? "black calc(100% - 2rem), transparent" : "black"})`
      : undefined;

  // Scroll only the stepper's own horizontal container; `scrollIntoView` would
  // also yank the page down to any stepper mounted below the fold.
  useEffect(() => {
    const container = containerElRef.current;
    const activeStep = stepRefs.current.get(step);
    if (!container || !activeStep) return;
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 0) return;
    const outer = container.getBoundingClientRect();
    const inner = activeStep.getBoundingClientRect();
    const targetLeft = container.scrollLeft + (inner.left - outer.left) - (outer.width - inner.width) / 2;
    const clamped = Math.max(0, Math.min(maxScroll, targetLeft));
    if (Math.abs(clamped - container.scrollLeft) > 1) {
      container.scrollLeft = clamped;
    }
  }, [step]);

  return (
    // onNew is pinned outside the horizontally-scrolling region below (a sibling of
    // it, not a child) so its own edge never scrolls off-screen along with the
    // later steps once the scroller's min-width doesn't fit the viewport.
    <div className={cn("flex w-full shrink-0 items-center gap-2", className)}>
      <nav aria-label={navLabel} className="min-w-0 flex-1">
        <div
          ref={scrollRef}
          data-testid={scrollTestId}
          style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
          className="flex w-full items-center gap-0 overflow-x-auto px-2 py-1"
        >
          <ol
            className={cn("flex flex-1 items-start", minWidth === undefined && "min-w-fit")}
            style={minWidth === undefined ? undefined : { minWidth }}
          >
            {steps.map(({ n, label, phase }, i) => {
              const done = step > n;
              const active = step === n;
              const navigable = n <= maxStep && n !== step;
              const last = i === steps.length - 1;
              return (
                <li key={n} className={cn("flex items-start", !last && "flex-1")}>
                  <button
                    ref={(element) => {
                      if (element) stepRefs.current.set(n, element);
                      else stepRefs.current.delete(n);
                    }}
                    data-testid={`step-${n}`}
                    aria-disabled={!navigable}
                    aria-current={active ? "step" : undefined}
                    onClick={() => navigable && onNavigate(n)}
                    className={cn(
                      "flex min-w-[68px] flex-col items-center gap-0.5 transition-opacity",
                      navigable ? "cursor-pointer hover:opacity-80" : "cursor-default",
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-pill,9999px)] text-[11px] font-bold transition-colors",
                        done
                          ? "bg-primary/15 text-primary dark:text-ring forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
                          : active
                            ? "bg-primary text-primary-foreground dark:bg-accent dark:text-accent-foreground forced-colors:border-2 forced-colors:border-[Highlight] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                            : "bg-muted text-muted-foreground forced-colors:border forced-colors:border-[GrayText]",
                      )}
                    >
                      {done ? <CheckIcon className="h-3 w-3" strokeWidth={2.5} /> : n}
                    </div>
                    <span
                      className={cn(
                        "text-center whitespace-nowrap transition-colors",
                        active
                          ? "text-[12px] font-semibold text-foreground"
                          : done
                            ? "text-[12px] font-medium text-primary dark:text-ring"
                            : "text-[12px] font-medium text-muted-foreground",
                      )}
                    >
                      {label}
                    </span>
                    {phase && (
                      <span className="text-[9px] tracking-[0.5px] text-muted-foreground uppercase">
                        {phase}
                      </span>
                    )}
                  </button>
                  {!last && (
                    <div
                      className={cn(
                        "mx-1.5 mt-3.5 h-px min-w-3 flex-1 transition-colors",
                        done
                          ? "bg-primary dark:bg-ring forced-colors:bg-[Highlight]"
                          : "bg-foreground/15 dark:bg-border forced-colors:bg-[GrayText]",
                      )}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
      {onNew && (
        <button
          data-testid={newTestId}
          onClick={onNew}
          title={newLabel}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[12px] font-semibold text-foreground transition-colors hover:bg-muted/50"
        >
          <PlusIcon className="h-3.5 w-3.5" />
          {newLabel}
        </button>
      )}
    </div>
  );
}
