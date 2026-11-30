import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarList } from "@bmsuisse/ui";

const meta: Meta<typeof BarList> = { title: "Patterns/BarList", component: BarList };

export default meta;
type Story = StoryObj<typeof BarList>;

export const PipelineByStatus: Story = {
  args: {
    items: [
      { label: "New", value: 80, valueLabel: "€80k" },
      { label: "Sent", value: 214, valueLabel: "€214k" },
      { label: "Negotiation", value: 72, valueLabel: "€72k" },
      { label: "Expiring", value: 46, valueLabel: "€46k", tone: "warning" },
      { label: "Won · 12 m", value: 1100, valueLabel: "€1.1m", tone: "success" },
    ],
    max: 1100,
  },
  render: (args) => <div className="w-72 max-w-full"><BarList {...args} /></div>,
};
export const ProductGroups: Story = {
  args: {
    items: [
      { label: "Plasterboard", value: 44, valueLabel: "€44k", color: "var(--chart-1)" },
      { label: "Insulation", value: 32, valueLabel: "€32k", color: "var(--chart-1)" },
      { label: "Timber", value: 24, valueLabel: "€24k", color: "var(--chart-1)" },
      { label: "Tiles", value: 15, valueLabel: "€15k", color: "var(--chart-2)" },
      { label: "Fixings", value: 11, valueLabel: "€11k", color: "var(--chart-1)" },
    ],
  },
  render: (args) => <div className="w-80 max-w-full"><BarList {...args} /></div>,
};
