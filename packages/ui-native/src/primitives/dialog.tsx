import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import type { ReactNode } from "react";
import { useIntegratedI18n } from "../i18n/locale";
import { useKeyboardOffset } from "../hooks/useKeyboardOffset";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";

export interface DialogProps {
  open: boolean;
  /** Called with `false` on backdrop tap and Android back (unless `dismissable` is `false`). */
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Action row under the content, right-aligned. */
  footer?: ReactNode;
  /** `false` ignores backdrop taps and Android back, e.g. while a request is pending. @default true */
  dismissable?: boolean;
  /** The backdrop is `${testID}-backdrop`. @default "dialog" */
  testID?: string;
}

/** Centered modal dialog, lifted above the keyboard. Fully controlled. */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  dismissable = true,
  testID = "dialog",
}: DialogProps) {
  const { colors, radius, space } = useTheme();
  const { t } = useIntegratedI18n();
  const keyboard = useKeyboardOffset();
  const close = () => {
    if (dismissable) onOpenChange(false);
  };
  return (
    <Modal testID={`${testID}-modal`} transparent animationType="fade" visible={open} onRequestClose={close} statusBarTranslucent>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: space.lg,
          paddingBottom: space.lg + keyboard,
          backgroundColor: colors.overlay,
        }}
      >
        <Pressable testID={`${testID}-backdrop`} accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
        <View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          style={{
            width: "100%",
            maxWidth: 420,
            maxHeight: "85%",
            gap: space.md,
            padding: space.lg,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.popover,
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
        </View>
      </View>
    </Modal>
  );
}
