import type { Meta, StoryObj } from "@storybook/react-vite";
import { TrendDelta } from "@bmsuisse/ui";

const meta: Meta<typeof TrendDelta> = { title: "Patterns/TrendDelta", component: TrendDelta, args: { value: 4, suffix: "vs PY" } };

export default meta;
type Story = StoryObj<typeof TrendDelta>;

export const Default: Story = {};
export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-2">
      <TrendDelta value={4} suffix="vs PY · 96% of target" />
      <TrendDelta value={-8} suffix="vs PY" />
      <TrendDelta value={-1.9} format={(abs) => `${abs} pt`} suffix="vs target 26%" />
      <TrendDelta value={-31} invert suffix="overdue quotes (lower is better)" />
      <TrendDelta value={0} suffix="vs PY" />
    </div>
  ),
};
