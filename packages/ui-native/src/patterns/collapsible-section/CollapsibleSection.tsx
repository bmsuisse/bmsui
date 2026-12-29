import type { ReactElement, ReactNode } from "react";
import { View } from "react-native";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../../primitives/collapsible";
import { Text } from "../../primitives/text";
import { useCollapsible } from "../../primitives/collapsible";
import { useTheme } from "../../theme/BmsThemeProvider";

export interface CollapsibleSectionProps {
  title: ReactNode;
  /** Number shown in a pill after the title (items inside, open tasks…). `0` is shown; omit to hide. */
  count?: number;
  /** One muted line under the title. */
  description?: ReactNode;
  /** Buttons on the right of the header, outside the toggle (they don't open/close it). */
  actions?: ReactNode;
  children: ReactNode;
  /** Uncontrolled initial state. @default true */
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** `plain` (default): header + content, no frame. `card`: bordered box, divider under the header. */
  variant?: "plain" | "card";
  disabled?: boolean;
  /** @default "collapsible-section" */
  testID?: string;
}

function Chevron() {
  const { open } = useCollapsible();
  const { colors, fontSize } = useTheme();
  return (
    <Text
      importantForAccessibility="no"
      accessibilityElementsHidden
      style={{ color: colors.mutedForeground, fontSize: fontSize.md, transform: [{ rotate: open ? "90deg" : "0deg" }] }}
    >
      ›
    </Text>
  );
}

/**
 * A titled section the user can fold away: chevron, title, optional count and actions. Closed content stays mounted
 * (hidden), like on the web, so form state survives; use `Collapsible` for an unmounting toggle.
 */
export function CollapsibleSection({
  title,
  count,
  description,
  actions,
  children,
  defaultOpen = true,
  open,
  onOpenChange,
  variant = "plain",
  disabled,
  testID = "collapsible-section",
}: CollapsibleSectionProps): ReactElement {
  const { colors, radius, space, fontSize } = useTheme();
  const card = variant === "card";
  return (
    <Collapsible
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      disabled={disabled}
      testID={testID}
      style={card ? { borderWidth: 1, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.background } : undefined}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, padding: card ? space.md : space.xs }}>
        <CollapsibleTrigger testID={`${testID}-trigger`} style={{ flex: 1, flexDirection: "row", alignItems: "flex-start", gap: space.sm }}>
          <Chevron />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
              <Text variant="label" numberOfLines={1} style={{ flexShrink: 1, fontWeight: "600" }}>
                {title}
              </Text>
              {count === undefined ? null : (
                <View testID={`${testID}-count`} style={{ minWidth: 18, paddingHorizontal: 6, borderRadius: radius.pill, backgroundColor: colors.muted, alignItems: "center" }}>
                  <Text style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>{count}</Text>
                </View>
              )}
            </View>
            {description === undefined || description === null ? null : <Text variant="small">{description}</Text>}
          </View>
        </CollapsibleTrigger>
        {actions}
      </View>
      <CollapsibleContent
        forceMount
        testID={`${testID}-content`}
        style={card ? { borderTopWidth: 1, borderTopColor: colors.border, padding: space.md } : { paddingBottom: space.xs }}
      >
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}
