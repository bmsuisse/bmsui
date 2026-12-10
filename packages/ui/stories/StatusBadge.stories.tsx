import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusBadge } from "@bmsuisse/ui";

const meta = {
  title: "Patterns/StatusBadge",
  component: StatusBadge,
  args: { status: "approved" },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Approved: Story = {};
export const AllTones: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {["approved", "pending", "rejected", "new", "archived"].map((status) => (
        <StatusBadge key={status} status={status} />
      ))}
    </div>
  ),
};
export const CustomToneMap: Story = {
  args: { status: "shipped", toneMap: { shipped: "info" } },
};

const SOURCE_TONES = { engine: "info", onetrade: "success", "from 1:1": "warning" } as const;

/** Where an item comes from: a compact capitalised pill, tone from your own `toneMap`. */
export const SourceTag: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {["engine", "onetrade", "from 1:1", "manual"].map((source) => (
        <StatusBadge key={source} status={source} toneMap={SOURCE_TONES} size="sm" uppercase />
      ))}
    </div>
  ),
};
