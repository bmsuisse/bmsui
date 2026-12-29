import { Text } from "../primitives/text";
import { useTheme } from "../theme/BmsThemeProvider";

/** The red error line under a field; announced by screen readers when it appears. */
export function FieldMessage({ message, testID }: { message: string; testID?: string }) {
  const { tones, fontSize, space } = useTheme();
  return (
    <Text
      testID={testID}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ color: tones.error.foreground, fontSize: fontSize.xs, marginTop: space.xs }}
    >
      {message}
    </Text>
  );
}
