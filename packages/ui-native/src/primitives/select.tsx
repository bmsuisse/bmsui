import { Children, createContext, isValidElement, useContext, useMemo } from "react";
import type { ReactElement, ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import type { PressableProps, StyleProp, TextProps, ViewProps, ViewStyle } from "react-native";
import { useControllable } from "../hooks/useControllable";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useIntegratedI18n } from "../i18n/locale";
import { useTheme } from "../theme/BmsThemeProvider";
import { Text } from "./text";
import { TextNode } from "./textNode";

interface SelectContextValue {
  value: string;
  select: (value: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  invalid: boolean;
  labels: Map<string, string>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const SelectContext = /* @__PURE__ */ createContext<SelectContextValue | null>(null);

function useSelect(): SelectContextValue {
  const context = useContext(SelectContext);
  if (!context) throw new Error("Select parts must be rendered inside <Select>");
  return context;
}

/** Plain text of a node (strings, numbers, nested elements), for labels and screen-reader names. */
export function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** `SelectItem` labels found anywhere in `children`, so the trigger can show one while the list is closed. */
function collectLabels(children: ReactNode, labels: Map<string, string>): Map<string, string> {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ value: string; textValue?: string; children?: ReactNode }>(child)) continue;
    if (child.type === SelectItem) labels.set(child.props.value, child.props.textValue ?? textOf(child.props.children));
    else collectLabels(child.props.children, labels);
  }
  return labels;
}

export interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  /** Red border on the trigger (set by `FormField` while it has an error). */
  invalid?: boolean;
  /** Accessible name of the trigger (set by `FormField` from its label). */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  children?: ReactNode;
}

/**
 * Compound single select with the web API: `Select` > `SelectTrigger` (> `SelectValue`) + `SelectContent` >
 * `SelectItem`s. The trigger shows the label of the selected `SelectItem` found in `children` (items rendered
 * through a wrapper component of your own are not found: pass `<SelectValue>` children then).
 */
export function Select({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  invalid = false,
  accessibilityLabel,
  accessibilityHint,
  children,
}: SelectProps) {
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const labels = useMemo(() => collectLabels(children, new Map()), [children]);
  const context = useMemo<SelectContextValue>(
    () => ({
      value,
      select: (next) => {
        setValue(next);
        setOpen(false);
      },
      open,
      setOpen,
      disabled,
      invalid,
      labels,
      accessibilityLabel,
      accessibilityHint,
    }),
    [value, setValue, open, setOpen, disabled, invalid, labels, accessibilityLabel, accessibilityHint],
  );
  return <SelectContext.Provider value={context}>{children}</SelectContext.Provider>;
}

export interface SelectTriggerProps extends Omit<PressableProps, "style" | "children"> {
  /** @default "default" */
  size?: "sm" | "default";
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** The pressable that opens the list; put a `SelectValue` inside. */
export function SelectTrigger({ size = "default", children, style, onPress, disabled: ownDisabled, ...props }: SelectTriggerProps) {
  const { colors, radius, space, fontSize, touchTarget } = useTheme();
  const select = useSelect();
  const disabled = select.disabled || Boolean(ownDisabled);
  return (
    <Pressable
      accessibilityRole="combobox"
      accessibilityLabel={select.accessibilityLabel}
      accessibilityHint={select.accessibilityHint}
      {...props}
      accessibilityState={{ expanded: select.open, disabled }}
      disabled={disabled}
      onPress={(event) => {
        select.setOpen(true);
        onPress?.(event);
      }}
      style={[
        {
          minHeight: size === "sm" ? 32 : touchTarget,
          paddingHorizontal: space.md,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: space.sm,
          borderWidth: 1,
          borderRadius: radius.md,
          borderColor: select.invalid ? colors.destructive : colors.input,
          backgroundColor: colors.background,
          opacity: select.disabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {children}
      <Text importantForAccessibility="no" accessibilityElementsHidden style={{ color: colors.mutedForeground, fontSize: fontSize.xs }}>
        ▾
      </Text>
    </Pressable>
  );
}

export interface SelectValueProps extends Omit<TextProps, "children"> {
  /** Shown while nothing (or no known item) is selected. */
  placeholder?: ReactNode;
  /** Replaces the selected item's label. */
  children?: ReactNode;
}

/** The selected label (or the placeholder) inside `SelectTrigger`. */
export function SelectValue({ placeholder, children, style, ...props }: SelectValueProps) {
  const { colors } = useTheme();
  const { value, labels } = useSelect();
  const label = labels.get(value);
  const content = children ?? label;
  const empty = content === undefined || content === "";
  return (
    <TextNode {...props} numberOfLines={1} style={[{ flexShrink: 1, color: empty ? colors.mutedForeground : colors.foreground }, style]}>
      {empty ? placeholder : content}
    </TextNode>
  );
}

export interface SelectContentProps extends ViewProps {
  /** Bottom padding of the list, e.g. the safe-area inset. @default 0 */
  bottomInset?: number;
  children?: ReactNode;
}

/** The list: a bottom panel in a `Modal`. The backdrop, the close button and Android back close it. */
export function SelectContent({ bottomInset = 0, children, style, testID = "select-content", ...props }: SelectContentProps): ReactElement {
  const { colors, radius, space, fontSize, touchTarget } = useTheme();
  const { t } = useIntegratedI18n();
  const { open, setOpen } = useSelect();
  const reduced = useReducedMotion();
  const close = () => setOpen(false);
  return (
    <Modal testID={`${testID}-modal`} visible={open} transparent animationType={reduced ? "none" : "slide"} onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}>
        <Pressable
          testID={`${testID}-backdrop`}
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          style={{ flex: 1 }}
          onPress={close}
        />
        <View
          {...props}
          testID={testID}
          accessibilityViewIsModal
          style={[
            {
              maxHeight: "70%",
              paddingBottom: bottomInset,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              backgroundColor: colors.popover,
            },
            style,
          ]}
        >
          <View style={{ alignItems: "flex-end", paddingHorizontal: space.sm }}>
            <Pressable
              testID={`${testID}-close`}
              accessibilityRole="button"
              accessibilityLabel={t("common.close")}
              onPress={close}
              style={{ minWidth: touchTarget, minHeight: touchTarget, alignItems: "center", justifyContent: "center" }}
            >
              <Text importantForAccessibility="no" accessibilityElementsHidden style={{ fontSize: fontSize.lg, color: colors.mutedForeground }}>
                ×
              </Text>
            </Pressable>
          </View>
          <ScrollView>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Groups related items; has no visual of its own. */
export function SelectGroup(props: ViewProps) {
  return <View {...props} />;
}

export interface SelectItemProps extends Omit<PressableProps, "children" | "style"> {
  value: string;
  disabled?: boolean;
  /** Plain-text label for the trigger and screen readers when `children` is not plain text. */
  textValue?: string;
  children?: ReactNode;
}

/** One option; pressing it selects its `value` and closes the list. */
export function SelectItem({ value, disabled = false, textValue, children, onPress, ...props }: SelectItemProps) {
  const { colors, space, touchTarget } = useTheme();
  const select = useSelect();
  const selected = select.value === value;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={textValue ?? textOf(children)}
      {...props}
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      onPress={(event) => {
        onPress?.(event);
        select.select(value);
      }}
      style={{
        minHeight: touchTarget,
        paddingHorizontal: space.lg,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: space.sm,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <View style={{ flexShrink: 1 }}>
        <TextNode style={{ fontWeight: selected ? "600" : "400" }}>{children}</TextNode>
      </View>
      {selected ? (
        <Text importantForAccessibility="no" accessibilityElementsHidden style={{ color: colors.primary }}>
          ✓
        </Text>
      ) : null}
    </Pressable>
  );
}
