import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { PageHeader } from "../../src/patterns/page-header/PageHeader";
import { renderThemed } from "../utils";

describe("PageHeader", () => {
  it("renders the title as a header with no extras", async () => {
    await renderThemed(<PageHeader title="Customers" testID="ph" animated />);
    expect(screen.getByText("Customers")).toBeTruthy();
    expect(screen.getByRole("header")).toBeTruthy();
    for (const id of ["page-header-back", "page-header-badge", "page-header-description", "page-header-actions", "page-header-tabs"]) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(screen.getByTestId("ph")).not.toHaveStyle({ borderBottomWidth: 1 });
  });

  it("shows description and actions", async () => {
    await renderThemed(<PageHeader title="T" description="All customers" actions={<Text>Add</Text>} style={{ margin: 1 }} />);
    expect(screen.getByText("All customers")).toBeTruthy();
    expect(screen.getByText("Add")).toBeTruthy();
  });

  it("goes back through a labelled arrow", async () => {
    const onBack = jest.fn();
    await renderThemed(<PageHeader title="T" onBack={onBack} />);
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("translates and overrides the back label", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <PageHeader title="T" onBack={() => {}} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("page-header-back").props.accessibilityLabel).toBe("Zurück");
    await renderThemed(<PageHeader title="T" onBack={() => {}} labels={{ back: "Return" }} />);
    expect(screen.getByRole("button", { name: "Return" })).toBeTruthy();
  });

  it.each([
    ["alpha", "light", "#6d28d9"],
    ["beta", "light", "#0369a1"],
    ["dev", "dark", "#fcd34d"],
  ] as const)("shows a %s badge pill on %s", async (badge, scheme, color) => {
    await renderThemed(<PageHeader title="T" badge={badge} />, scheme);
    expect(screen.getByText(badge)).toHaveStyle({ color, textTransform: "uppercase" });
  });

  it("renders a custom badge node and a string badge that is not a key", async () => {
    await renderThemed(<PageHeader title="T" badge={<Text>NEW</Text>} />);
    expect(screen.getByText("NEW")).toBeTruthy();
    await renderThemed(<PageHeader title="T" badge="soon" />);
    expect(screen.getByText("soon")).toBeTruthy();
  });

  it("puts the hairline under the header, or under the tabs when there are tabs", async () => {
    await renderThemed(<PageHeader title="T" divider testID="ph" />);
    expect(screen.getByTestId("ph")).toHaveStyle({ borderBottomWidth: 1 });
    await renderThemed(<PageHeader title="T" divider tabs={<Text>tabs</Text>} testID="ph2" />);
    expect(screen.getByTestId("ph2")).not.toHaveStyle({ borderBottomWidth: 1 });
    expect(screen.getByTestId("page-header-tabs")).toHaveStyle({ borderBottomWidth: 1 });
    expect(screen.getByText("tabs")).toBeTruthy();
    await renderThemed(<PageHeader title="T" tabs={<Text>tabs</Text>} />);
    expect(screen.getByTestId("page-header-tabs")).not.toHaveStyle({ borderBottomWidth: 1 });
  });
});
