import { fireEvent, screen } from "@testing-library/react-native";
import { Text as RNText } from "react-native";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "../../src/primitives/popover";
import { renderThemed } from "../utils";

describe("Popover", () => {
  it("opens from the trigger and shows its content in a card without a close button", async () => {
    await renderThemed(
      <Popover>
        <PopoverAnchor testID="anchor">
          <PopoverTrigger>Info</PopoverTrigger>
        </PopoverAnchor>
        <PopoverContent align="start" side="top" sideOffset={8} style={{ opacity: 0.9 }}>
          <RNText>details</RNText>
        </PopoverContent>
      </Popover>,
    );
    expect(screen.queryByText("details")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Info" }));
    expect(screen.getByText("details")).toBeTruthy();
    expect(screen.getByTestId("popover")).toHaveStyle({ opacity: 0.9 });
    expect(screen.queryByTestId("popover-close")).toBeNull();
    expect(screen.getByTestId("anchor")).toBeTruthy();
  });

  it("closes on backdrop tap and Android back, and reports changes", async () => {
    const onOpenChange = jest.fn();
    await renderThemed(
      <Popover open onOpenChange={onOpenChange}>
        <PopoverContent testID="p">
          <RNText>details</RNText>
        </PopoverContent>
      </Popover>,
    );
    await fireEvent.press(screen.getByTestId("p-backdrop", { includeHiddenElements: true }));
    await fireEvent(screen.getByTestId("p-modal", { includeHiddenElements: true }), "requestClose");
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it("PopoverAnchor asChild renders only its child", async () => {
    await renderThemed(
      <Popover>
        <PopoverAnchor asChild>
          <RNText>anchor child</RNText>
        </PopoverAnchor>
      </Popover>,
    );
    expect(screen.getByText("anchor child")).toBeTruthy();
  });
});
