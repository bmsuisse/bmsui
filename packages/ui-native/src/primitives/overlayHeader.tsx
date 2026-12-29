import { Pressable, View } from "react-native";
import { useIntegratedI18n } from "../i18n/locale";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";

/** Title row of `Dialog` and `Sheet`: heading plus, when dismissable, a close button with a full touch target. Not exported. */
export function OverlayHeader({
  title,
  dismissable,
  onClose,
  testID,
}: {
  title: string;
  dismissable: boolean;
  onClose: () => void;
  testID: string;
}) {
  const { space, touchTarget } = useTheme();
  const { t } = useIntegratedI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
      <Text variant="title" accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </Text>
      {dismissable ? (
        <Pressable
          testID={`${testID}-close`}
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          onPress={onClose}
          style={{ minWidth: touchTarget, minHeight: touchTarget, alignItems: "center", justifyContent: "center" }}
        >
          <Text variant="title" importantForAccessibility="no" accessibilityElementsHidden>
            ×
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
