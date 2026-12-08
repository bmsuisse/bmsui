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

/** Robustness: extreme and invalid values, long suffixes in a narrow table-cell-sized box. */
export const EdgeCases: Story = {
  render: () => (
    <div className="flex w-40 max-w-full flex-col gap-2 border border-dashed border-foreground/20 p-2">
      <TrendDelta value={123456.789} suffix="vs PY" />
      <TrendDelta value={0.04} suffix="rounds to flat" />
      <TrendDelta value={-0.04} suffix="rounds to flat" />
      <TrendDelta value={Number.NaN} suffix="previous period was 0" />
      <TrendDelta value={Number.POSITIVE_INFINITY} suffix="vs PY" />
      <TrendDelta value={12.5} locale="de-CH" suffix="gegenüber Vorjahr und Budgetplanung des laufenden Geschäftsjahres" />
      <TrendDelta value={-3} invert format={(abs) => `${abs} Tage überfällig`} />
    </div>
  ),
};
