import type { Meta, StoryObj } from "@storybook/react-vite";
import { CircularProgress, ProgressBar } from "@bmsuisse/ui";

const meta: Meta = { title: "Patterns/Progress", component: ProgressBar };

export default meta;
type Story = StoryObj;

export const Bar: Story = { render: () => <div className="w-80 max-w-full"><ProgressBar value={64} label="Upload" showValue /></div> };
export const Tones: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <ProgressBar value={40} tone="default" aria-label="default" />
      <ProgressBar value={100} tone="success" aria-label="success" />
      <ProgressBar value={70} tone="warning" aria-label="warning" />
      <ProgressBar value={20} tone="error" aria-label="error" />
    </div>
  ),
};
/** A benchmark line (target, team average): green at or above it, amber below. */
export const WithMarker: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-5">
      <ProgressBar value={74} marker={62} markerLabel="Team avg 62%" label="Win rate" />
      <ProgressBar value={41} marker={62} markerLabel="Team avg 62%" label="Win rate" />
      <ProgressBar value={18} max={24} marker={20} markerLabel="Target 20" label="Visits" formatValue={(v, m) => `${v} / ${m}`} />
      <ProgressBar value={55} marker={90} markerLabel="Target 90%" tone="default" label="Explicit tone wins" />
      <ProgressBar value={96} marker={98} markerLabel="98%" size="lg" aria-label="Marker near the edge" />
    </div>
  ),
};
export const Sizes: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <ProgressBar value={50} size="sm" aria-label="sm" />
      <ProgressBar value={50} size="md" aria-label="md" />
      <ProgressBar value={50} size="lg" aria-label="lg" />
    </div>
  ),
};
export const Indeterminate: Story = {
  render: () => (
    <div className="flex w-80 max-w-full flex-col gap-4">
      <ProgressBar value={null} label="Working..." />
      <CircularProgress value={null} aria-label="Working" />
    </div>
  ),
};
export const Circular: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <CircularProgress value={25} size={40} showValue aria-label="Progress 25%" />
      <CircularProgress value={60} tone="success" size={64} showValue aria-label="Progress 60%" />
      <CircularProgress value={90} tone="error" size={48} strokeWidth={6} showValue aria-label="Progress 90%" />
    </div>
  ),
};
