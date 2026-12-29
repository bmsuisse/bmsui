import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { toErrorInfo } from "../lib/errorState";
import type { ErrorInfo } from "../lib/errorState";
import { useIntegratedI18n } from "../i18n/locale";
import { Button } from "../primitives/button";
import { Sheet } from "../primitives/sheet";
import { InlineError } from "./ErrorState";
import { FormCommitContext, createFormCommitRegistry } from "./formCommit";

export interface FormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** The form fields. */
  children: ReactNode;
  /** May return a promise. The sheet does not close itself: call `onOpenChange(false)` once saving worked. */
  onSubmit: () => void | Promise<void>;
  /** Called when `onSubmit` throws or rejects; the sheet stays open and shows the message. */
  onSubmitError?: (error: unknown) => void;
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

/**
 * A bottom sheet around a form with Cancel and Save buttons. Save first commits the typed fields inside it
 * (`NumberInput`, `DateInput`, `TimeInput`, `PhoneInput`), so a field still focused is not lost. It stays open
 * after submit; a failing `onSubmit` shows its message under the fields.
 */
export function FormModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  onSubmit,
  onSubmitError,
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
  const [submitError, setSubmitError] = useState<ErrorInfo | null>(null);
  const registry = useRef(createFormCommitRegistry()).current;
  const latestSubmit = useRef(onSubmit);
  latestSubmit.current = onSubmit;

  const handleSubmit = async () => {
    setPending(true);
    setSubmitError(null);
    try {
      registry.commitAll();
      // One tick, so the parent re-renders with the committed values before the latest `onSubmit` runs.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      await latestSubmit.current();
    } catch (error) {
      setSubmitError(toErrorInfo(error, t("errorState.unknown")) ?? { message: t("errorState.unknown") });
      onSubmitError?.(error);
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
      <FormCommitContext.Provider value={registry}>{children}</FormCommitContext.Provider>
      {submitError ? <InlineError error={submitError} wrap testID="form-modal-error" /> : null}
    </Sheet>
  );
}
