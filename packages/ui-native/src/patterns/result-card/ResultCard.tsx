import { memo } from "react";
import { FlatList, Platform, Pressable, View } from "react-native";
import type { FlatListProps } from "react-native";
import type { ReactNode } from "react";
import { TextNode } from "../../primitives/textNode";
import { useTheme } from "../../theme/BmsThemeProvider";

export interface ResultListProps<T> extends Omit<FlatListProps<T>, "accessibilityLabel"> {
  /** Names the list for screen readers. */
  accessibilityLabel: string;
  /** Marks the list busy (a refetch in flight) for assistive technology. */
  busy?: boolean;
}

// Module level: an inline separator component would be a new type on every render and remount every gap.
function ListGap() {
  return <View style={{ height: useTheme().space.sm }} />;
}

/**
 * A `FlatList` of result rows with a gap between them. Defaults keep few rows mounted (low memory, quick first paint);
 * pass the FlatList props to override.
 */
export function ResultList<T>({ busy, accessibilityState, ItemSeparatorComponent, ...props }: ResultListProps<T>) {
  return (
    <FlatList
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      removeClippedSubviews={Platform.OS === "android"}
      accessibilityState={{ ...accessibilityState, busy: Boolean(busy) }}
      ItemSeparatorComponent={ItemSeparatorComponent ?? ListGap}
      {...props}
    />
  );
}

const present = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false && node !== "";

export interface ResultCardProps {
  title: ReactNode;
  meta?: ReactNode;
  description?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  footer?: ReactNode;
  selected?: boolean;
  /** Makes the card pressable. */
  onSelect?: () => void;
  disabled?: boolean;
  testID?: string;
}

/** A search hit: leading visual, title, meta and description lines, trailing slot and footer. */
export const ResultCard = memo(function ResultCard({
  title,
  meta,
  description,
  leading,
  trailing,
  footer,
  selected = false,
  onSelect,
  disabled = false,
  testID,
}: ResultCardProps) {
  const { colors, radius, space, fontSize } = useTheme();
  const interactive = !disabled && onSelect !== undefined;
  return (
    <Pressable
      testID={testID}
      accessibilityRole={interactive ? "button" : undefined}
      accessibilityState={{ selected, disabled }}
      disabled={!interactive}
      onPress={onSelect}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "flex-start",
        gap: space.md,
        padding: space.md,
        borderWidth: 1,
        borderRadius: radius.lg,
        borderColor: selected ? colors.foreground : colors.border,
        backgroundColor: selected || pressed ? colors.muted : colors.background,
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <TextNode numberOfLines={2} style={{ fontSize: fontSize.sm, fontWeight: "500" }}>
          {title}
        </TextNode>
        {present(meta) ? (
          <TextNode variant="small" numberOfLines={1}>
            {meta}
          </TextNode>
        ) : null}
        {present(description) ? (
          <TextNode variant="muted" numberOfLines={2}>
            {description}
          </TextNode>
        ) : null}
        {present(footer) ? <View style={{ marginTop: space.sm }}>{footer}</View> : null}
      </View>
      {present(trailing) ? <View style={{ alignSelf: "center" }}>{trailing}</View> : null}
    </Pressable>
  );
});
