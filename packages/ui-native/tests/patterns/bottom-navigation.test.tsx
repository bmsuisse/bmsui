import { fireEvent, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { BottomNavigation, BottomNavigationAction } from "../../src/patterns/bottom-navigation/BottomNavigation";
import type { BottomNavigationItem } from "../../src/patterns/bottom-navigation/BottomNavigation";
import { renderThemed } from "../utils";

const Icon = ({ color, size, strokeWidth }: { color: string; size: number; strokeWidth?: number }) => <Text>{`i:${color}/${size}/${strokeWidth}`}</Text>;
const items = (extra: Partial<BottomNavigationItem> = {}): BottomNavigationItem[] => [
  { id: "home", label: "Home", icon: Icon, testID: "home", ...extra },
  { id: "orders", label: "Orders", icon: <Text>o</Text>, testID: "orders" },
  { id: "me", label: "Me", icon: Icon, testID: "me" },
];

describe("BottomNavigation", () => {
  it("is a named tab list with a tab per item", async () => {
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} testID="nav" animated />);
    expect(screen.getByTestId("nav").props).toMatchObject({ accessibilityRole: "tablist", accessibilityLabel: "Main" });
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(screen.getByText("Orders")).toBeTruthy();
    expect(screen.getByTestId("nav")).toHaveStyle({ minHeight: 72, paddingBottom: 0 });
  });

  it("selects uncontrolled, calling item and group handlers", async () => {
    const onPress = jest.fn();
    const onValueChange = jest.fn();
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ onPress })} defaultValue="orders" onValueChange={onValueChange} />);
    expect(screen.getByRole("tab", { name: "Orders" })).toBeSelected();
    await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("home");
    expect(screen.getByRole("tab", { name: "Home" })).toBeSelected();
    expect(screen.getByRole("tab", { name: "Orders" })).not.toBeSelected();
  });

  it("starts with nothing selected and works with only an item handler", async () => {
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} />);
    expect(screen.getByRole("tab", { name: "Home" })).not.toBeSelected();
    await fireEvent.press(screen.getByRole("tab", { name: "Me" }));
    expect(screen.getByRole("tab", { name: "Me" })).toBeSelected();
  });

  it("follows a controlled value", async () => {
    function Controlled() {
      const [value, setValue] = useState<string | null>("home");
      return <BottomNavigation accessibilityLabel="Main" items={items()} value={value} onValueChange={setValue} />;
    }
    await renderThemed(<Controlled />);
    await fireEvent.press(screen.getByRole("tab", { name: "Me" }));
    expect(screen.getByRole("tab", { name: "Me" })).toBeSelected();
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} value={null} defaultValue="home" />);
    await fireEvent.press(screen.getByRole("tab", { name: "Orders" }));
    expect(screen.getByRole("tab", { name: "Orders" })).not.toBeSelected();
  });

  it("does not select a disabled item", async () => {
    const onValueChange = jest.fn();
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ disabled: true })} onValueChange={onValueChange} />);
    expect(screen.getByRole("tab", { name: "Home" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("colours icons by state and gives the active pill a tint", async () => {
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} value="home" />);
    expect(screen.getByText("i:#2e4a62/26/2", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText("i:#575e66/26/1.6", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId("home-pill")).toHaveStyle({ backgroundColor: "#2e4a621a" });
    expect(screen.getByTestId("orders-pill")).toHaveStyle({ backgroundColor: "transparent" });
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} value="home" />, "dark");
    expect(screen.getByTestId("home-pill")).toHaveStyle({ backgroundColor: "#6b90b833" });
  });

  it("pads the bottom inset and uses small labels when dense", async () => {
    const many = [...items(), { id: "a", label: "A", icon: Icon }, { id: "b", label: "B", icon: Icon }];
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={many} bottomInset={34} testID="nav" style={{ margin: 1 }} />);
    expect(screen.getByTestId("nav")).toHaveStyle({ minHeight: 106, paddingBottom: 34 });
    expect(screen.getByText("Home")).toHaveStyle({ fontSize: 11 });
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} action={<Text>+</Text>} />);
    expect(screen.getByText("Home")).toHaveStyle({ fontSize: 13 });
    expect(screen.getByText("+")).toBeTruthy();
  });

  it("splits the items around the centre action", async () => {
    await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items()} action={<BottomNavigationAction icon={Icon} label="Add" />} />);
    const order = screen.getAllByRole("tab").map((tab) => tab.props.accessibilityLabel);
    expect(order).toEqual(["Home", "Orders", "Me"]);
    expect(screen.getByRole("button", { name: "Add" })).toBeTruthy();
  });

  describe("badges", () => {
    it("shows counts, caps them and speaks them", async () => {
      await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge: 3 })} />);
      expect(screen.getByText("3", { includeHiddenElements: true })).toBeTruthy();
      expect(screen.getByRole("tab", { name: "Home, 3 new" })).toBeTruthy();
      await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge: 120 })} maxBadge={99} />);
      expect(screen.getByText("99+", { includeHiddenElements: true })).toBeTruthy();
      await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge: 99 })} />);
      expect(screen.getByText("99", { includeHiddenElements: true })).toBeTruthy();
    });

    it("shows string badges and a dot for true", async () => {
      await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge: "NEW" })} />);
      expect(screen.getByText("NEW", { includeHiddenElements: true })).toBeTruthy();
      await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge: true })} />);
      expect(screen.getByTestId("bottom-navigation-dot", { includeHiddenElements: true })).toBeTruthy();
      expect(screen.getByRole("tab", { name: "Home, New" })).toBeTruthy();
    });

    it("shows nothing for undefined, false, 0 and the empty string", async () => {
      for (const badge of [undefined, false, 0, ""] as const) {
        await renderThemed(<BottomNavigation accessibilityLabel="Main" items={items({ badge })} />);
        expect(screen.queryByTestId("bottom-navigation-dot", { includeHiddenElements: true })).toBeNull();
        expect(screen.getByRole("tab", { name: "Home" })).toBeTruthy();
      }
    });

    it("translates and overrides labels", async () => {
      await renderThemed(
        <BmsLocaleProvider locale="de">
          <BottomNavigation accessibilityLabel="Main" items={items({ badge: 2 })} />
        </BmsLocaleProvider>,
      );
      expect(screen.getByTestId("home").props.accessibilityLabel).toMatch(/^Home, 2/);
      await renderThemed(
        <BottomNavigation accessibilityLabel="Main" items={items({ badge: 500 })} labels={{ badge: (b) => `${b} neu`, overflow: (m) => `>${m}` }} />,
      );
      expect(screen.getByText(">99", { includeHiddenElements: true })).toBeTruthy();
      expect(screen.getByRole("tab", { name: "Home, 500 neu" })).toBeTruthy();
    });
  });
});

describe("BottomNavigationAction", () => {
  it("is a round icon button named by its label", async () => {
    const onPress = jest.fn();
    await renderThemed(<BottomNavigationAction icon={Icon} label="Add" onPress={onPress} />);
    expect(screen.getByText("i:#ffffff/28/2.25")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add" })).toHaveStyle({ width: 52, opacity: 1 });
    await fireEvent.press(screen.getByRole("button", { name: "Add" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("dims and ignores presses when disabled", async () => {
    const onPress = jest.fn();
    await renderThemed(<BottomNavigationAction icon={<Text>+</Text>} label="Add" disabled onPress={onPress} style={{ margin: 1 }} />);
    expect(screen.getByRole("button", { name: "Add" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add" })).toHaveStyle({ opacity: 0.5 });
    await fireEvent.press(screen.getByRole("button", { name: "Add" }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
