import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { formatMessage } from "../src/i18n/messages";

test("renders and formats", async () => {
  await render(<Text>{formatMessage("Hi {n}", "en", { n: 1 })}</Text>);
  expect(screen.getByText("Hi 1")).toBeTruthy();
});
