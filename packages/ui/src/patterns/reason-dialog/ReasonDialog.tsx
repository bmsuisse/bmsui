import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import { getI18n, type IntegratedI18n, useLabels } from "../../i18n/locale";
import { Textarea } from "../../primitives/textarea";
import { chipClass } from "../chip/Chip";
import { FormField } from "../form-field/FormField";
import { FormModal } from "../modal/FormModal";

/** One preset reason of a {@link ReasonDialog}. */
export interface ReasonOption {
  /** Returned as `reason` from `onConfirm`. */
  value: string;
  /** Text of the pill. */
  label: string;
  /** Confirm stays disabled until the note has text, e.g. for an "Other" preset. @default false */
  requiresNote?: boolean;
  disabled?: boolean;
}

/** What `onConfirm` receives. */
export interface ReasonDialogResult {
  /** The `value` of the chosen {@link ReasonOption}. */
  reason: string;
  /** The free text, trimmed; `""` when left empty. */
  note: string;
}

export interface ReasonDialogLabels {
  /** Accessible name of the group of reason pills. */
  reason: string;
  /** Label of the free text when it is optional. */
  noteOptional: string;
  /** Label of the free text when the chosen reason needs it. */
  noteRequired: string;
  notePlaceholder: string;
  confirm: string;
  cancel: string;
}

export const reasonDialogLabelsFor = ({ t }: IntegratedI18n): ReasonDialogLabels => ({
  reason: t("reasonDialog.reason"),
  noteOptional: t("reasonDialog.noteOptional"),
  noteRequired: t("reasonDialog.noteRequired"),
  notePlaceholder: t("reasonDialog.notePlaceholder"),
  confirm: t("modal.confirm"),
  cancel: t("modal.cancel"),
});

export const defaultReasonDialogLabels: ReasonDialogLabels = /* @__PURE__ */ reasonDialogLabelsFor(/* @__PURE__ */ getI18n("en", false));

export interface ReasonDialogProps {
  /** Whether the dialog is open. Fully controlled, like `ConfirmDialog`. */
  open: boolean;
  /** Called on Escape, backdrop click, Cancel, and after a successful confirm. */
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What is about to happen, shown under the title, e.g. "Rejecting the proposal for Muster AG". */
  description?: string;
  /** The preset reasons, shown as single-choice pills in the given order. */
  reasons: ReadonlyArray<ReasonOption>;
  /**
   * Called with the chosen reason and the note. May return a promise: the dialog stays busy until it settles, then
   * closes; if it rejects the dialog stays open (the error is logged, show your own message) so the user can retry.
   */
  onConfirm: (result: ReasonDialogResult) => void | Promise<void>;
  /** Pre-selected reason. Chosen again every time the dialog opens. */
  defaultReason?: string;
  labels?: Partial<ReasonDialogLabels>;
  /** Extra classes for the dialog content, e.g. to change its width. */
  className?: string;
}

/**
 * A modal that asks for a reason before something is rejected, dismissed or
 * cancelled: one pill per preset reason (single choice, arrow keys move, one tab
 * stop) plus a free-text note. Confirm stays disabled until a reason is chosen,
 * and, for a reason with `requiresNote` (an "Other" preset), until the note has
 * text. Built from `FormModal`, `chipClass` and `FormField`; for a plain yes/no
 * use `ConfirmDialog`, for an in-page confirmation `ConfirmPopover`. Like
 * `ConfirmDialog` it closes itself after a successful `onConfirm`.
 */
export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  reasons,
  onConfirm,
  defaultReason,
  labels,
  className,
}: ReasonDialogProps): ReactElement {
  const l = useLabels(reasonDialogLabelsFor, labels);
  const [reason, setReason] = useState<string | null>(defaultReason ?? null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  // Start empty on every opening: the content unmounts on close, this state does not.
  useEffect(() => {
    if (!open) {
      setReason(defaultReason ?? null);
      setNote("");
    }
  }, [open, defaultReason]);

  const chosen = reasons.find((option) => option.value === reason);
  const trimmed = note.trim();
  const needsNote = chosen?.requiresNote === true;
  const ready = chosen != null && (!needsNote || trimmed !== "");

  const submit = async (): Promise<void> => {
    if (!chosen || !ready) return;
    setBusy(true);
    try {
      await onConfirm({ reason: chosen.value, note: trimmed });
      onOpenChange(false);
    } catch (error) {
      // Stay open and keep the input so the user can retry; the caller shows its own error.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormModal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      onSubmit={submit}
      submitLabel={l.confirm}
      cancelLabel={l.cancel}
      submitDisabled={!ready}
      className={className}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <RadioGroup<string | null>
          value={reason}
          onValueChange={setReason}
          disabled={busy}
          aria-label={l.reason}
          className="flex min-w-0 flex-wrap gap-2"
        >
          {reasons.map((option) => (
            <ReasonPill key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </ReasonPill>
          ))}
        </RadioGroup>
        <FormField label={needsNote ? l.noteRequired : l.noteOptional}>
          <Textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={l.notePlaceholder}
            disabled={busy}
            required={needsNote}
            rows={3}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

function ReasonPill({ value, disabled, children }: { value: string; disabled?: boolean; children: ReactNode }): ReactElement {
  return (
    <Radio.Root
      value={value}
      disabled={disabled}
      nativeButton
      render={<button type="button" />}
      className={(state) => chipClass({ selected: state.checked, interactive: true, className: disabled ? "pointer-events-none opacity-50" : undefined })}
    >
      {children}
    </Radio.Root>
  );
}
