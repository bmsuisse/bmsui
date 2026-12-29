import { fireEvent, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { FormModal } from "../../src/patterns/FormModal";
import type { FormModalProps } from "../../src/patterns/FormModal";
import { renderThemed } from "../utils";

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
    await fireEvent.press(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Save…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    resolve();
    await screen.findByRole("button", { name: "Save" });
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });
});
