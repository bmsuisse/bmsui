import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { BmsThemeProvider, useTheme } from "../../src/theme/BmsThemeProvider";

jest.mock("react-native/Libraries/Utilities/useColorScheme", () => ({ __esModule: true, default: () => "dark" }));

function Probe() {
  return <Text testID="p">{useTheme().scheme}</Text>;
}

it("uses the dark theme when the device is dark", async () => {
  await render(
    <BmsThemeProvider>
      <Probe />
    </BmsThemeProvider>,
  );
  expect(screen.getByTestId("p")).toHaveTextContent("dark");
});
