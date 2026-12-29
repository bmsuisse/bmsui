import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Animated, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useIntegratedI18n } from "../i18n/locale";
import { useKeyboardOffset } from "../hooks/useKeyboardOffset";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";

export interface SheetProps {
  open: boolean;
  /** Called with `false` on backdrop tap and Android back (unless `dismissable` is `false`). */
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Action row under the content. */
  footer?: ReactNode;
  /** Extra space under the sheet, e.g. the home-indicator inset from `react-native-safe-area-context`. @default 0 */
  bottomInset?: number;
  /** `false` ignores backdrop taps and Android back. @default true */
  dismissable?: boolean;
  /** The backdrop is `${testID}-backdrop`. @default "sheet" */
  testID?: string;
}

const DURATION = 250;

/** Bottom sheet: slides up (instantly with reduced motion), stays above the keyboard. Fully controlled. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  bottomInset = 0,
  dismissable = true,
  testID = "sheet",
}: SheetProps) {
  const { colors, radius, space } = useTheme();
  const { t } = useIntegratedI18n();
  const keyboard = useKeyboardOffset();
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(open);
  const progress = useRef(new Animated.Value(open ? 1 : 0)).current;

  useEffect(() => {
    if (open) setMounted(true);
    if (reduced) {
      progress.setValue(open ? 1 : 0);
      if (!open) setMounted(false);
      return;
    }
    const animation = Animated.timing(progress, { toValue: open ? 1 : 0, duration: DURATION, useNativeDriver: true });
    animation.start(({ finished }) => {
      if (finished && !open) setMounted(false);
    });
    return () => animation.stop();
  }, [open, reduced, progress]);

  const close = () => {
    if (dismissable) onOpenChange(false);
  };

  return (
    <Modal testID={`${testID}-modal`} transparent animationType="none" visible={mounted} onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end", paddingBottom: keyboard }}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: progress }]}
        />
        <Pressable testID={`${testID}-backdrop`} accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <Animated.View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          style={{
            maxHeight: "90%",
            gap: space.md,
            padding: space.lg,
            paddingBottom: space.lg + bottomInset,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            borderWidth: 1,
            borderBottomWidth: 0,
            borderColor: colors.border,
            backgroundColor: colors.popover,
            transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }],
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
            <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Text>
            {dismissable ? (
              <Pressable
                testID={`${testID}-close`}
                accessibilityRole="button"
                accessibilityLabel={t("common.close")}
                hitSlop={space.sm}
                onPress={close}
              >
                <Text variant="title" importantForAccessibility="no" accessibilityElementsHidden>
                  ×
                </Text>
              </Pressable>
            ) : null}
          </View>
          {description ? <Text variant="muted">{description}</Text> : null}
          {children ? (
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
              {children}
            </ScrollView>
          ) : null}
          {footer ? (
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: space.sm }}>{footer}</View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}
