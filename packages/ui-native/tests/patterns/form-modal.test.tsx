import { act, fireEvent, render, screen, userEvent } from "@testing-library/react-native";
import { useState } from "react";
import { Text } from "react-native";
import { useFormCommit } from "../../src/patterns/formCommit";
import { FormModal } from "../../src/patterns/FormModal";
import type { FormModalProps } from "../../src/patterns/FormModal";
import { BmsThemeProvider } from "../../src/theme/BmsThemeProvider";
import { renderThemed } from "../utils";

const wrap = (ui: React.ReactElement) => <BmsThemeProvider scheme="light">{ui}</BmsThemeProvider>;

const props = (over: Partial<FormModalProps> = {}): FormModalProps => ({
  open: true,
  onOpenChange: jest.fn(),
  title: "Edit",
  onSubmit: jest.fn(),
  children: <Text>field</Text>,
  ...over,
});

describe("FormModal", () => {
  it("renders title, description and fields with default labels", async () => {
    await renderThemed(<FormModal {...props({ description: "Change it" })} />);
    expect(screen.getByText("Edit")).toBeTruthy();
    expect(screen.getByText("Change it")).toBeTruthy();
    expect(screen.getByText("field")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  it("uses custom labels and test ids", async () => {
    await renderThemed(
      <FormModal {...props({ submitLabel: "Go", cancelLabel: "Back", submitTestId: "s", cancelTestId: "c", bottomInset: 8 })} />,
    );
    expect(screen.getByTestId("s")).toHaveTextContent("Go");
    expect(screen.getByTestId("c")).toHaveTextContent("Back");
  });

  it("cancels through onOpenChange", async () => {
    const p = props();
    await renderThemed(<FormModal {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Cancel" }));
    expect(p.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("submits and stays open", async () => {
    const p = props();
    await renderThemed(<FormModal {...p} />);
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(p.onSubmit).toHaveBeenCalledTimes(1);
    expect(p.onOpenChange).not.toHaveBeenCalled();
  });

  it("disables submit while invalid and while pending", async () => {
    const { rerender } = await renderThemed(<FormModal {...props({ submitDisabled: true })} />);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    let resolve: () => void = () => {};
    const p = props({ onSubmit: () => new Promise<void>((r) => (resolve = r)) });
    await rerender(<FormModal {...p} />);
    await userEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Save…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await act(async () => resolve());
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });
  describe("failing submit", () => {
    const tick = () => act(async () => void (await new Promise((resolve) => setTimeout(resolve, 5))));

    it("keeps the sheet open, shows the message, reports it and clears it on retry", async () => {
      const onSubmitError = jest.fn();
      const onSubmit = jest.fn().mockRejectedValueOnce(new Error("Server said no")).mockResolvedValueOnce(undefined);
      const p = props({ onSubmit, onSubmitError });
      await renderThemed(<FormModal {...p} />);
      await fireEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(screen.getByText("Server said no")).toBeTruthy();
      expect(onSubmitError).toHaveBeenCalledWith(expect.objectContaining({ message: "Server said no" }));
      expect(p.onOpenChange).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
      await fireEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(screen.queryByText("Server said no")).toBeNull();
      expect(onSubmit).toHaveBeenCalledTimes(2);
    });

    it("falls back to the unknown-error text for an empty rejection, without an error callback", async () => {
      await renderThemed(<FormModal {...props({ onSubmit: () => Promise.reject(undefined) })} />);
      await fireEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(screen.getByText("Unknown error")).toBeTruthy();
    });

    it("never renders a structured rejection as a React child", async () => {
      await renderThemed(<FormModal {...props({ onSubmit: () => Promise.reject({ message: { field: "required" } }) })} />);
      await fireEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(screen.getByText("Unknown error")).toBeTruthy();
    });

    it("drops the error when the form closes and reopens", async () => {
      const p = props({ onSubmit: () => Promise.reject(new Error("Server said no")) });
      const view = await render(wrap(<FormModal {...p} />));
      await fireEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(screen.getByText("Server said no")).toBeTruthy();
      await view.rerender(wrap(<FormModal {...p} open={false} />));
      await view.rerender(wrap(<FormModal {...p} open />));
      expect(screen.queryByText("Server said no")).toBeNull();
    });

    it("does not submit when the form closes during the deferred tick", async () => {
      const p = props();
      function Closer({ close }: { close: () => void }) {
        useFormCommit(() => close());
        return <Text>field</Text>;
      }
      function Host() {
        const [open, setOpen] = useState(true);
        return wrap(
          <FormModal {...p} open={open}>
            <Closer close={() => setOpen(false)} />
          </FormModal>,
        );
      }
      await render(<Host />);
      await userEvent.press(screen.getByRole("button", { name: "Save" }));
      await tick();
      expect(p.onSubmit).not.toHaveBeenCalled();
    });

    it("ignores a rejection that arrives after the form closed, and is ready after reopening", async () => {
      let reject: (error: Error) => void = () => {};
      const onSubmitError = jest.fn();
      const p = props({ onSubmit: () => new Promise<void>((_, r) => (reject = r)), onSubmitError });
      const view = await render(wrap(<FormModal {...p} />));
      await userEvent.press(screen.getByRole("button", { name: "Save" })); // fireEvent would hold an act scope open until the submit settles
      await tick();
      await view.rerender(wrap(<FormModal {...p} open={false} />));
      await act(async () => reject(new Error("late")));
      await view.rerender(wrap(<FormModal {...p} open />));
      expect(onSubmitError).not.toHaveBeenCalled();
      expect(screen.queryByText("late")).toBeNull();
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    });

    it("ignores a result that arrives after unmount", async () => {
      let resolve: () => void = () => {};
      const view = await render(wrap(<FormModal {...props({ onSubmit: () => new Promise<void>((r) => (resolve = r)) })} />));
      await userEvent.press(screen.getByRole("button", { name: "Save" })); // fireEvent would hold an act scope open until the submit settles
      await tick();
      await view.unmount();
      await act(async () => resolve());
    });
  });
});
