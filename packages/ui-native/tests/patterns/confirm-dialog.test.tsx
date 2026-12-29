import { fireEvent, screen } from "@testing-library/react-native";
import { ConfirmDialog } from "../../src/patterns/ConfirmDialog";
import type { ConfirmDialogProps } from "../../src/patterns/ConfirmDialog";
import { BmsLocaleProvider } from "../../src/i18n/locale";
import { renderThemed } from "../utils";

afterEach(() => jest.restoreAllMocks());

const props = (over: Partial<ConfirmDialogProps> = {}): ConfirmDialogProps => ({
  open: true,
  onOpenChange: jest.fn(),
  title: "Delete?",
  onConfirm: jest.fn(),
  ...over,
});

describe("ConfirmDialog", () => {
  it("shows translated default labels", async () => {
    await renderThemed(
      <BmsLocaleProvider locale="de">
        <ConfirmDialog {...props()} />
      </BmsLocaleProvider>,
    );
    expect(screen.getByText("Bestätigen")).toBeTruthy();
    expect(screen.getByText("Abbrechen")).toBeTruthy();
  });

  it("uses custom labels, description and test ids", async () => {
    await renderThemed(
      <ConfirmDialog
        {...props({ confirmLabel: "Yes", cancelLabel: "No", description: "Sure?", confirmTestId: "c", cancelTestId: "x" })}
      />,
    );
    expect(screen.getByText("Sure?")).toBeTruthy();
    expect(screen.getByTestId("c")).toHaveTextContent("Yes");
    expect(screen.getByTestId("x")).toHaveTextContent("No");
  });

  it("cancels without confirming", async () => {
    const p = props();
    await renderThemed(<ConfirmDialog {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(p.onOpenChange).toHaveBeenCalledWith(false);
    expect(p.onConfirm).not.toHaveBeenCalled();
  });

  it("closes after a successful (sync) confirm", async () => {
    const p = props({ variant: "destructive" });
    await renderThemed(<ConfirmDialog {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Confirm" }));
    expect(p.onConfirm).toHaveBeenCalledTimes(1);
    expect(p.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("waits for an async confirm, disables buttons and blocks dismissal meanwhile", async () => {
    let resolve: () => void = () => {};
    const p = props({ onConfirm: () => new Promise<void>((r) => (resolve = r)) });
    await renderThemed(<ConfirmDialog {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Confirm" }));
    expect(screen.getByRole("button", { name: "Confirm…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await fireEvent.press(screen.getByTestId("dialog-backdrop", { includeHiddenElements: true }));
    expect(p.onOpenChange).not.toHaveBeenCalled();
    resolve();
    await screen.findByRole("button", { name: "Confirm" });
    expect(p.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("stays open and logs when confirm rejects", async () => {
    const error = new Error("boom");
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    const p = props({ onConfirm: () => Promise.reject(error) });
    await renderThemed(<ConfirmDialog {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Confirm" }));
    await screen.findByRole("button", { name: "Confirm" });
    expect(log).toHaveBeenCalledWith(error);
    expect(p.onOpenChange).not.toHaveBeenCalled();
  });
});
