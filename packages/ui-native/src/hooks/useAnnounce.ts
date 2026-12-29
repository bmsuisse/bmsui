import { useCallback } from "react";
import { AccessibilityInfo } from "react-native";

/** A stable function that has the screen reader speak `message` (e.g. "3 results", "Saved"). */
export function useAnnounce(): (message: string) => void {
  return useCallback((message: string) => AccessibilityInfo.announceForAccessibility(message), []);
}
