import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button, ReasonDialog, type ReasonDialogResult } from "@bmsuisse/ui";

const reasons = [
  { value: "price", label: "Price too high" },
  { value: "competitor", label: "Chose a competitor" },
  { value: "timing", label: "Bad timing" },
  { value: "other", label: "Other", requiresNote: true },
];

const meta = {
  title: "Patterns/ReasonDialog",
  component: ReasonDialog,
  args: { open: false, onOpenChange: () => {}, title: "Why is this a lost deal?", reasons, onConfirm: () => {} },
} satisfies Meta<typeof ReasonDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Pick a pill, optionally add a note. "Other" needs a note before Confirm enables. */
export const Default: Story = {
  render: () => {
    const [open, setOpen] = useState(false);
    const [result, setResult] = useState<ReasonDialogResult | null>(null);
    return (
      <div className="grid gap-2">
        <Button variant="outline" className="w-fit" onClick={() => setOpen(true)}>Mark as lost…</Button>
        {result ? <p className="text-sm text-muted-foreground">Reason: {result.reason}{result.note ? ` (${result.note})` : ""}</p> : null}
        <ReasonDialog
          open={open}
          onOpenChange={setOpen}
          title="Why is this a lost deal?"
          description="Muster AG, offer 2026-0412"
          reasons={reasons}
          onConfirm={(r) => new Promise<void>((resolve) => setTimeout(() => { setResult(r); resolve(); }, 500))}
        />
      </div>
    );
  },
};

/** Open from the start, a reason already chosen. */
export const Preselected: Story = { args: { open: true, defaultReason: "price", description: "Muster AG, offer 2026-0412" } };

/** Texts from `labels` (or the `BmsLocaleProvider`). */
export const CustomLabels: Story = {
  args: {
    open: true,
    title: "Vorschlag ablehnen",
    reasons: [
      { value: "falsch", label: "Falscher Artikel" },
      { value: "andere", label: "Andere", requiresNote: true },
    ],
    labels: { reason: "Grund", confirm: "Ablehnen", cancel: "Zurück", noteOptional: "Bemerkung (optional)", noteRequired: "Bemerkung (erforderlich)" },
  },
};
