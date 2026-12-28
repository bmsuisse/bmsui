import { Component, lazy, type ReactElement, type ReactNode, Suspense, useState } from "react";
import { InlineError } from "../error-state/ErrorState";
import { Skeleton } from "../../primitives/skeleton";
import type { CalendarProps } from "./Calendar";

// `Calendar` is only needed once a popover opens: load it on demand (consumers' bundlers
// split it into its own chunk) and let `preloadCalendar` warm it up on hover/focus.
/** How the chunk is fetched; a test seam (not exported from the package) to simulate a failed load. */
export const calendarModule = { load: () => import("./Calendar") };
const makeLazy = () => lazy(() => calendarModule.load().then((m) => ({ default: m.Calendar })));
let LazyCalendar: ReturnType<typeof makeLazy> | null = null;
const getLazyCalendar = (): ReturnType<typeof makeLazy> => (LazyCalendar ??= makeLazy());

/** Starts loading the calendar chunk. A failed load is ignored here; opening the calendar shows it. */
export const preloadCalendar = (): void => {
  calendarModule.load().catch(() => {});
};

interface BoundaryProps {
  children: ReactNode;
  /** Shown in place of the calendar when its chunk could not be loaded (offline, deploy replaced it). */
  fallback: (retry: () => void) => ReactNode;
}

class LoadBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  retry = (): void => {
    LazyCalendar = makeLazy();
    this.setState({ failed: false });
  };
  render(): ReactNode {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}

export interface CalendarLoaderProps {
  /** Message when the calendar chunk fails to load. */
  loadFailed: string;
  retryLabel: string;
}

/**
 * `Calendar`, loaded lazily. Shows a same-size placeholder while loading and an inline error
 * with Retry when the chunk can't be fetched, so a failed load never takes the page down.
 */
export function CalendarLoader({ loadFailed, retryLabel, ...calendar }: CalendarLoaderProps & CalendarProps): ReactElement {
  // Re-render the subtree with the fresh lazy component after a retry.
  const [, setTick] = useState(0);
  const CalendarComponent = getLazyCalendar();
  return (
    <LoadBoundary
      fallback={(retry) => (
        <div className="flex w-[17.4rem] items-center p-3">
          <InlineError
            error={loadFailed}
            labels={{ retry: retryLabel }}
            onRetry={() => {
              retry();
              setTick((n) => n + 1);
            }}
          />
        </div>
      )}
    >
      <Suspense
        fallback={
          <div
            aria-busy="true"
            className="flex h-[20.4rem] w-[17.4rem] flex-col gap-3 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-7 w-7 rounded-md" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-7 w-7 rounded-md" />
            </div>
            <div className="grid grid-cols-7 gap-1 pt-1">
              {Array.from({ length: 7 }, (_, i) => (
                <Skeleton key={`hd-${i}`} className="mx-auto h-3 w-5" />
              ))}
            </div>
            <div className="grid flex-1 grid-cols-7 gap-1">
              {Array.from({ length: 35 }, (_, i) => (
                <Skeleton key={`d-${i}`} className="h-8 w-full rounded-md" />
              ))}
            </div>
          </div>
        }
      >
        <CalendarComponent {...(calendar as CalendarProps)} />
      </Suspense>
    </LoadBoundary>
  );
}
