import type { ReactNode } from "react";
import { View } from "react-native";
import type { ViewProps } from "react-native";
import { useFormatLocale, useIntegratedI18n } from "../../i18n/locale";
import { formatLocaleNumber } from "../../lib/numberField";
import { Text } from "../../primitives/text";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";

export interface TrendDeltaProps extends Omit<ViewProps, "children"> {
  /** The change, e.g. `4` for +4%. Its sign picks the arrow and the colour; `NaN`/`Infinity` show "—". */
  value: number;
  /** Text for the size of the change (gets `Math.abs(value)`, unrounded). @default locale number with at most 1 decimal + `%` */
  format?: (abs: number) => string;
  /** Muted text after the change, e.g. `"vs PY"`. */
  suffix?: ReactNode;
  /** Lower is better (costs, churn, overdue days): a fall is green, a rise red. */
  invert?: boolean;
  /** BCP 47 tag for the default `format`. @default the `BmsLocaleProvider` locale, else `de-CH` */
  locale?: string;
}

/** "▲ 4% vs PY": a change against a previous period or target, green when it is good and red when it is bad. */
export function TrendDelta({ value, format, suffix, invert = false, locale, style, ...props }: TrendDeltaProps) {
  const tag = useFormatLocale(locale);
  const { t } = useIntegratedI18n();
  const { tones, colors, fontSize } = useTheme();
  // Sign and colour follow the value at 1 decimal (rounded on the magnitude): 0.04 is a flat "0%", not a green "▲ 0%".
  const shown = Number.isFinite(value) ? (Math.sign(value) * Math.round(Math.abs(value) * 10)) / 10 : 0;
  const text = !Number.isFinite(value)
    ? "—"
    : format
      ? format(Math.abs(value))
      : `${formatLocaleNumber(Math.abs(shown), tag, { formatOptions: { maximumFractionDigits: 1 } })}%`;
  const good = invert ? shown < 0 : shown > 0;
  const color = shown === 0 ? colors.mutedForeground : good ? tones.success.foreground : tones.error.foreground;
  // The arrow is decorative; the accessible name carries the sign and whether the change is good.
  const spoken =
    shown === 0 ? text : `${shown > 0 ? "+" : "−"}${text} (${t(good ? "trendDelta.better" : "trendDelta.worse")})`;
  return (
    <View
      {...props}
      accessible
      accessibilityLabel={typeof suffix === "string" ? `${spoken} ${suffix}` : spoken}
      style={[{ flexDirection: "row", alignItems: "baseline", flexWrap: "wrap" }, style]}
    >
      <Text style={{ color, fontSize: fontSize.xs, fontWeight: "600", fontVariant: ["tabular-nums"] }}>
        {shown === 0 ? null : <Text style={{ color, fontSize: fontSize.xs * 0.8 }}>{shown > 0 ? "▲ " : "▼ "}</Text>}
        {text}
      </Text>
      {suffix != null ? (
        <TextNode variant="small" style={{ marginLeft: 4 }}>
          {suffix}
        </TextNode>
      ) : null}
    </View>
  );
}
