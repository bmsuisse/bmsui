import { useState } from "react";
import type { ReactNode } from "react";
import { useIntegratedI18n } from "../i18n/locale";
import { Button } from "../primitives/button";
import { Sheet } from "../primitives/sheet";

export interface FormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** The form fields. */
  children: ReactNode;
  /** May return a promise. The sheet does not close itself: call `onOpenChange(false)` once saving worked. */
  onSubmit: () => void | Promise<void>;
  /** @default "Save" (translated) */
  submitLabel?: string;
  /** @default "Cancel" (translated) */
  cancelLabel?: string;
  /** Disables submit on top of the automatic disable while `onSubmit` is pending. */
  submitDisabled?: boolean;
  /** Extra space under the sheet, see `Sheet`. */
  bottomInset?: number;
  submitTestId?: string;
  cancelTestId?: string;
}

/** A bottom sheet around a form with Cancel and Save buttons; stays open after submit so the caller can show errors. */
export function FormModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  submitLabel: submitLabelProp,
  cancelLabel: cancelLabelProp,
  submitDisabled = false,
  bottomInset,
  submitTestId,
  cancelTestId,
}: FormModalProps) {
  const { t } = useIntegratedI18n();
  const submitLabel = submitLabelProp ?? t("modal.save");
  const cancelLabel = cancelLabelProp ?? t("modal.cancel");
  const [pending, setPending] = useState(false);

  const handleSubmit = async () => {
    setPending(true);
    try {
      await onSubmit();
    } finally {
      setPending(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      bottomInset={bottomInset}
      dismissable={!pending}
      footer={
        <>
          <Button variant="outline" onPress={() => onOpenChange(false)} disabled={pending} testID={cancelTestId}>
            {cancelLabel}
          </Button>
          <Button onPress={handleSubmit} disabled={pending || submitDisabled} testID={submitTestId}>
            {pending ? `${submitLabel}…` : submitLabel}
          </Button>
        </>
      }
    >
      {children}
    </Sheet>
  );
}
