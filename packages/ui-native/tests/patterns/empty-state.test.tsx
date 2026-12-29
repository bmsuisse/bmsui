import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { EmptyState, FilteredEmptyState, defaultFilteredEmptyStateLabels } from "../../src/patterns/EmptyState";
import { renderThemed } from "../utils";

describe("EmptyState", () => {
  it("renders just a title", async () => {
    await renderThemed(<EmptyState title="Nothing" />);
    expect(screen.getByText("Nothing")).toBeTruthy();
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("renders description, icon and action in both sizes", async () => {
    for (const size of ["sm", "md"] as const) {
      const { unmount } = await renderThemed(
        <EmptyState
          title="Nothing"
          description="Add one"
          icon={<Text>ICON</Text>}
          action={<Text>ACTION</Text>}
          size={size}
        />,
      );
      expect(screen.getByText("Add one")).toBeTruthy();
      expect(screen.getByText("ICON", { includeHiddenElements: true })).toBeTruthy();
      expect(screen.getByText("ACTION")).toBeTruthy();
      await unmount();
    }
  });

  it("passes node title and description through and can fill", async () => {
    await renderThemed(
      <EmptyState
        title={<Text>custom title</Text>}
        description={<Text>custom description</Text>}
        fill
        style={{ margin: 1 }}
        testID="es"
      />,
    );
    expect(screen.getByText("custom title")).toBeTruthy();
    expect(screen.getByText("custom description")).toBeTruthy();
    expect(screen.getByTestId("es")).toHaveStyle({ flex: 1 });
  });
});

describe("FilteredEmptyState", () => {
  it("shows the default texts and resets through the button", async () => {
    const onReset = jest.fn();
    await renderThemed(<FilteredEmptyState onReset={onReset} />);
    expect(screen.getByText(defaultFilteredEmptyStateLabels.title)).toBeTruthy();
    expect(screen.getByText(defaultFilteredEmptyStateLabels.description)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("empty-state-reset"));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("derives the reset test id, supports labels, sm size, no icon and translations", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <FilteredEmptyState onReset={() => {}} testID="list" size="sm" icon={null} labels={{ reset: "Weg" }} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByTestId("list-reset")).toHaveTextContent("Weg");
    expect(screen.getByText("Keine Ergebnisse")).toBeTruthy();
    expect(screen.queryByText("∅", { includeHiddenElements: true })).toBeNull();
  });

  it("accepts a custom icon", async () => {
    await renderThemed(<FilteredEmptyState onReset={() => {}} icon={<Text>FUNNEL</Text>} />);
    expect(screen.getByText("FUNNEL", { includeHiddenElements: true })).toBeTruthy();
  });
});
