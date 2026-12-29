import type { ReactNode } from "react";
import { View } from "react-native";
import { toErrorInfo } from "../lib/errorState";
import type { ErrorInput } from "../lib/errorState";
import { ErrorState, InlineError } from "./ErrorState";
import type { RetryButtonProps } from "./ErrorState";
import { LoadingState, RefreshBar } from "./LoadingState";

export interface AsyncBoundaryProps {
  /** A request is in flight. */
  loading?: boolean;
  error?: ErrorInput;
  onRetry?: () => void;
  retryProps?: RetryButtonProps;
  /** The request finished with no data: renders `emptyContent`. */
  empty?: boolean;
  emptyContent?: ReactNode;
  /** Placeholder for the first load. @default <LoadingState /> */
  loadingContent?: ReactNode;
  /**
   * Whether `children` already has data to show (stale or previous). Then a refetch keeps the content with a
   * refresh bar and an error becomes a slim banner above it. Without it `children` never render without data.
   */
  hasData?: boolean;
  children: ReactNode;
}

/** Loading → error → empty → content switch for fetched data (first load: skeleton; refetch: content + thin bar). */
export function AsyncBoundary({
  loading = false,
  error,
  onRetry,
  retryProps,
  empty = false,
  emptyContent,
  loadingContent,
  hasData,
  children,
}: AsyncBoundaryProps) {
  const failed = toErrorInfo(error) !== undefined;
  const showData = hasData ?? false;
  // Loading wins over a stale error so a Retry in flight gives feedback (and can't be spammed).
  if (loading && !showData) return <>{loadingContent ?? <LoadingState />}</>;
  if (failed && !showData) return <ErrorState error={error} onRetry={onRetry} retryProps={retryProps} />;
  if (empty && !showData) return <>{emptyContent ?? null}</>;
  return (
    <View>
      <RefreshBar active={loading} />
      {failed ? <InlineError error={error} onRetry={onRetry} retryProps={retryProps} wrap style={{ marginBottom: 8 }} /> : null}
      {children}
    </View>
  );
}
