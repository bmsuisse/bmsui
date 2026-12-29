import { act, fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { AsyncBoundary } from "../../src/patterns/AsyncBoundary";
import { renderThemed } from "../utils";

const content = <Text>content</Text>;

describe("AsyncBoundary", () => {
  it("shows children when nothing is going on", async () => {
    await renderThemed(<AsyncBoundary>{content}</AsyncBoundary>);
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.queryByTestId("refresh-bar")).toBeNull();
    expect(screen.queryByTestId("inline-error")).toBeNull();
  });

  it("shows the skeleton on first load, or custom loading content", async () => {
    const { rerender } = await renderThemed(<AsyncBoundary loading>{content}</AsyncBoundary>);
    expect(screen.getByTestId("loading-state")).toBeTruthy();
    expect(screen.queryByText("content")).toBeNull();
    await rerender(
      <AsyncBoundary loading loadingContent={<Text>custom</Text>}>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByText("custom")).toBeTruthy();
  });

  it("shows the error block with retry when there is no data", async () => {
    const onRetry = jest.fn();
    await renderThemed(
      <AsyncBoundary error="Failed" onRetry={onRetry} retryProps={{ testID: "r" }}>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByTestId("error-state")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("r"));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("content")).toBeNull();
  });

  it("lets loading win over an error without data", async () => {
    await renderThemed(
      <AsyncBoundary loading error="Failed">
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByTestId("loading-state")).toBeTruthy();
    expect(screen.queryByTestId("error-state")).toBeNull();
  });

  it("shows empty content, or nothing, when empty without data", async () => {
    const { rerender } = await renderThemed(
      <AsyncBoundary empty emptyContent={<Text>nothing here</Text>}>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByText("nothing here")).toBeTruthy();
    expect(screen.queryByText("content")).toBeNull();
    await rerender(<AsyncBoundary empty>{content}</AsyncBoundary>);
    expect(screen.queryByText("content")).toBeNull();
    expect(screen.queryByText("nothing here")).toBeNull();
  });

  it("keeps stale data with a refresh bar while refetching", async () => {
    await renderThemed(
      <AsyncBoundary loading hasData>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByTestId("refresh-bar")).toBeTruthy();
    expect(screen.queryByTestId("loading-state")).toBeNull();
  });

  it("keeps stale data under an inline error banner with retry", async () => {
    const onRetry = jest.fn();
    await renderThemed(
      <AsyncBoundary hasData error="Failed" onRetry={onRetry}>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.getByTestId("inline-error")).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Retry" }));
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("prefers data over the empty state when hasData", async () => {
    await renderThemed(
      <AsyncBoundary hasData empty emptyContent={<Text>nothing here</Text>}>
        {content}
      </AsyncBoundary>,
    );
    expect(screen.getByText("content")).toBeTruthy();
    expect(screen.queryByText("nothing here")).toBeNull();
  });
});
