import { fireEvent, screen } from "@testing-library/react-native";
import { Avatar, AvatarGroup, avatarColorIndex, defaultAvatarGroupLabels, getInitials } from "../../src/patterns/avatar/Avatar";
import type { AvatarSize } from "../../src/patterns/avatar/Avatar";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { renderThemed } from "../utils";

describe("getInitials / avatarColorIndex", () => {
  it.each([
    ["Anna Muster", "AM"],
    ["anna.muster@x.ch", "AM"],
    ["Sika AG", "SA"],
    ["Ölwerk", "Ö"],
    ["   ", "?"],
    ["@x", "?"],
  ])("%s -> %s", (name, expected) => {
    expect(getInitials(name)).toBe(expected);
  });

  it("is stable per name, case and padding insensitive, within the palette", () => {
    expect(avatarColorIndex("Anna Muster")).toBe(avatarColorIndex("  anna muster "));
    expect(avatarColorIndex("")).toBe(0);
    for (const name of ["a", "b", "Zoë", "Sika AG"]) expect(avatarColorIndex(name)).toBeLessThan(8);
  });
});

describe("Avatar", () => {
  it("shows initials with an accessible name", async () => {
    await renderThemed(<Avatar name="Anna Muster" testID="av" />);
    expect(screen.getByRole("image", { name: "Anna Muster" })).toBeTruthy();
    expect(screen.getByTestId("avatar-initials")).toHaveTextContent("AM");
  });

  it("uses the given initials, in the dark palette too", async () => {
    await renderThemed(<Avatar name="Anna Muster" initials="K1" />, "dark");
    expect(screen.getByTestId("avatar-initials")).toHaveTextContent("K1");
  });

  it.each<AvatarSize>(["xs", "sm", "md", "lg", "xl"])("renders size %s", async (size) => {
    await renderThemed(<Avatar name="A" size={size} testID="av" />);
    expect(screen.getByTestId("av")).toBeTruthy();
  });

  it("appends the status label to the name and draws the dot (also on square tiles)", async () => {
    await renderThemed(<Avatar name="Anna" status="success" statusLabel="online" />);
    expect(screen.getByRole("image", { name: "Anna, online" })).toBeTruthy();
    expect(screen.getByTestId("avatar-status", { includeHiddenElements: true })).toHaveStyle({ backgroundColor: "#10b981", right: 0 });
  });

  it("offsets the dot on square tiles", async () => {
    await renderThemed(<Avatar name="Sika" shape="square" status="neutral" />);
    expect(screen.getByTestId("avatar-status", { includeHiddenElements: true })).toHaveStyle({ right: -2 });
  });

  it("can be decorative", async () => {
    await renderThemed(<Avatar name="Anna" decorative />);
    expect(screen.queryByRole("image")).toBeNull();
  });

  it("fades the photo in once loaded and hides the initials", async () => {
    await renderThemed(<Avatar name="Anna Muster" src="https://x/y.png" fit="contain" />);
    const image = screen.getByTestId("avatar-image");
    expect(image).toHaveStyle({ opacity: 0 });
    expect(image.props.resizeMode).toBe("contain");
    await fireEvent(image, "load");
    expect(screen.queryByTestId("avatar-initials")).toBeNull();
    expect(screen.getByTestId("avatar-image")).toHaveStyle({ opacity: 1 });
  });

  it("falls back to the initials when the photo fails, and retries for a new src", async () => {
    const view = await renderThemed(<Avatar name="Anna Muster" src="https://x/bad.png" />);
    await fireEvent(screen.getByTestId("avatar-image"), "error");
    expect(screen.queryByTestId("avatar-image")).toBeNull();
    expect(screen.getByTestId("avatar-initials")).toBeTruthy();
    await view.rerender(
      <BmsThemeProvider scheme="light">
        <Avatar name="Anna Muster" src="https://x/good.png" />
      </BmsThemeProvider>,
    );
    expect(screen.getByTestId("avatar-image")).toBeTruthy();
  });

  it("treats a null src as no photo", async () => {
    await renderThemed(<Avatar name="Anna" src={null} />);
    expect(screen.queryByTestId("avatar-image")).toBeNull();
  });
});

describe("AvatarGroup", () => {
  const items = ["Anna Muster", "Ben Meier", "Cleo Roth", "Dan Frei", "Eva Gut", "Finn Alt"].map((name) => ({ name }));

  it("shows max avatars and a +N chip naming the rest", async () => {
    await renderThemed(<AvatarGroup items={items} max={3} animated={false} />);
    expect(screen.getAllByTestId("avatar-group-item")).toHaveLength(3);
    const chip = screen.getByTestId("avatar-group-overflow");
    expect(chip).toHaveTextContent("+3");
    expect(chip.props.accessibilityLabel).toBe("3 more: Dan Frei, Eva Gut, Finn Alt");
    expect(screen.getByLabelText(items.map((i) => i.name).join(", "))).toBeTruthy();
  });

  it("shows four avatars by default", async () => {
    await renderThemed(<AvatarGroup items={items} />);
    expect(screen.getAllByTestId("avatar-group-item")).toHaveLength(4);
    expect(screen.getByTestId("avatar-group-overflow")).toHaveTextContent("+2");
  });

  it("shows the last avatar instead of a +1 chip", async () => {
    await renderThemed(<AvatarGroup items={items.slice(0, 5)} max={4} size="xs" />);
    expect(screen.getAllByTestId("avatar-group-item")).toHaveLength(5);
    expect(screen.queryByTestId("avatar-group-overflow")).toBeNull();
  });

  it("works with max 0, square tiles, ids and custom labels", async () => {
    await renderThemed(
      <AvatarGroup
        items={[{ id: "1", name: "A", src: "https://x/a.png", status: "info" }, { name: "B" }]}
        max={0}
        shape="square"
        labels={{ more: (n) => `+${n}!` }}
        style={{ margin: 1 }}
      />,
    );
    expect(screen.queryAllByTestId("avatar-group-item")).toHaveLength(0);
    expect(screen.getByTestId("avatar-group-overflow").props.accessibilityLabel).toBe("+2!: A, B");
  });

  it("translates the +N label", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <AvatarGroup items={items} max={1} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("avatar-group-overflow").props.accessibilityLabel).toMatch(/^5 weitere/i);
    expect(defaultAvatarGroupLabels.more(2)).toBe("2 more");
  });
});

describe("Avatar source reset", () => {
  it("tries a failed URL again after the src was cleared and restored", async () => {
    const themed = (src?: string) => (
      <BmsThemeProvider scheme="light">
        <Avatar name="Anna Muster" src={src} />
      </BmsThemeProvider>
    );
    const view = await renderThemed(<Avatar name="Anna Muster" src="https://x/a.png" />);
    await fireEvent(screen.getByTestId("avatar-image"), "error");
    expect(screen.queryByTestId("avatar-image")).toBeNull();
    await view.rerender(themed(undefined));
    await view.rerender(themed("https://x/a.png"));
    expect(screen.getByTestId("avatar-image")).toBeTruthy();
  });
});
