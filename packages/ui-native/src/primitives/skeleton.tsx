import { useEffect, useRef } from "react";
import { Animated } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useTheme } from "../theme/BmsThemeProvider";

export interface SkeletonProps {
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A pulsing placeholder block; static with reduced motion. Hidden from screen readers. */
export function Skeleton({ style, testID }: SkeletonProps) {
  const { colors, radius } = useTheme();
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, opacity]);

  return (
    <Animated.View
      testID={testID}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ height: 16, borderRadius: radius.md, backgroundColor: colors.muted, opacity }, style]}
    />
  );
}
