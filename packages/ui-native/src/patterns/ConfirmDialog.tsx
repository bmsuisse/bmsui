import { useState } from "react";
import { useIntegratedI18n } from "../i18n/locale";
import { Button } from "../primitives/button";
import { DialogPanel } from "../primitives/dialog";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** @default "Confirm" (translated) */
  confirmLabel?: string;
  /** @default "Cancel" (translated) */
  cancelLabel?: string;
  /** May return a promise; the dialog waits for it, then closes. On rejection it stays open. */
  onConfirm: () => void | Promise<void>;
  /** @default "default" */
  variant?: "default" | "destructive";
  confirmTestId?: string;
  cancelTestId?: string;
}

/** "Are you sure?" dialog. Closes itself after a successful `onConfirm`; a failure is logged and the dialog stays open. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel: confirmLabelProp,
  cancelLabel: cancelLabelProp,
  onConfirm,
  variant = "default",
  confirmTestId,
  cancelTestId,
}: ConfirmDialogProps) {
  const { t } = useIntegratedI18n();
  const confirmLabel = confirmLabelProp ?? t("modal.confirm");
  const cancelLabel = cancelLabelProp ?? t("modal.cancel");
  const [pending, setPending] = useState(false);

  const handleConfirm = async () => {
    setPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      console.error(error);
    } finally {
      setPending(false);
    }
  };

  return (
    <DialogPanel
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      dismissable={!pending}
      footer={
        <>
          <Button variant="outline" onPress={() => onOpenChange(false)} disabled={pending} testID={cancelTestId}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "destructive" ? "destructive" : "default"}
            onPress={handleConfirm}
            disabled={pending}
            testID={confirmTestId}
          >
            {pending ? `${confirmLabel}…` : confirmLabel}
          </Button>
        </>
      }
    />
  );
}
