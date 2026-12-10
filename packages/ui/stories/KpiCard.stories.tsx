import type { Meta, StoryObj } from "@storybook/react-vite";
import { CurrencyDollarIcon, UsersIcon } from "@heroicons/react/24/outline";
import { KpiCard } from "@bmsuisse/ui";

const meta: Meta<typeof KpiCard> = {
  title: "Patterns/KpiCard",
  component: KpiCard,
  args: { label: "New customers", value: "248", icon: UsersIcon, badge: { text: "+8%", positive: true }, sparkline: [3, 4, 3, 5, 6, 5, 7] },
  decorators: [(Story) => <div className="w-72 max-w-full"><Story /></div>],
};

export default meta;
type Story = StoryObj<typeof KpiCard>;

export const Default: Story = {};
export const Hero: Story = {
  args: { label: "Revenue", value: "1.2M", variant: "hero", icon: CurrencyDollarIcon, sub: "vs. 1.07M last year", progress: 72, progressLabel: "72% of target", sparkline: undefined },
};
/** Value before the label on one row: a compact filter chip. */
export const MiniInline: Story = { args: { variant: "mini", layout: "inline", label: "At risk", value: "2" } };
export const Mini: Story = { args: { variant: "mini", label: "Overdue", value: "2", sub: "since 3 days", subTone: "danger", badge: undefined } };
/** `valueTone` colors the number, `progressTone` the bar (default and mini variants). */
export const Tones: Story = {
  decorators: [(Story) => <div className="grid w-[40rem] max-w-full grid-cols-2 gap-3"><Story /></div>],
  render: () => (
    <>
      <KpiCard label="Quota reached" value="94 %" valueTone="success" progress={94} progressTone="success" progressLabel="of 100 %" />
      <KpiCard label="Pipeline coverage" value="2.1 x" valueTone="warn" progress={55} progressTone="warn" progressLabel="of 3.0 x" />
      <KpiCard variant="mini" label="Overdue" value="12" valueTone="danger" progress={20} progressTone="danger" sub="since 3 days" subTone="danger" />
      <KpiCard variant="mini" label="Open offers" value="31" progress={60} progressLabel="60%" />
    </>
  ),
};
/** A missing value is an en dash in every variant. */
export const NoValue: Story = { args: { value: null, badge: undefined, sparkline: undefined } };
export const Donut: Story = {
  args: {
    variant: "donut", label: "Revenue by channel", centerValue: "1.2M", value: undefined, badge: undefined, sparkline: undefined, icon: undefined,
    segments: [{ label: "Direct", value: 52 }, { label: "Partners", value: 31 }, { label: "Online", value: 17 }],
  },
};
export const Loading: Story = { args: { loading: true } };
export const Error: Story = { args: { error: "Couldn't load KPI", onRetry: () => {} } };
