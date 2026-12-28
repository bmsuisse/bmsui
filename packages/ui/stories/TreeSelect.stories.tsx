import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { TreeSelect, type TreeSelectNode } from "@bmsuisse/ui";

const nodes: TreeSelectNode[] = [
  { value: "ch", label: "Switzerland", children: [
    { value: "west", label: "West", children: [
      { value: "lausanne", label: "Lausanne", children: [] },
      { value: "geneva", label: "Geneva", children: [] },
    ] },
    { value: "east", label: "East", children: [{ value: "zurich", label: "Zurich", children: [] }] },
  ] },
];

const meta = { title: "Patterns/TreeSelect", component: TreeSelect, parameters: { layout: "padded" } } satisfies Meta<typeof TreeSelect>;
export default meta;
type Story = StoryObj;

export const BusinessUnits: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>("lausanne");
    return (
      <div className="w-80 max-w-full">
        <label htmlFor="story-treeselect-bu" className="sr-only">Business unit</label>
        <TreeSelect id="story-treeselect-bu" nodes={nodes} value={value} onChange={setValue} placeholder="Business unit" />
      </div>
    );
  },
};

export const Empty: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <label htmlFor="story-treeselect-empty" className="sr-only">Business unit</label>
      <TreeSelect id="story-treeselect-empty" nodes={[]} value={null} onChange={() => {}} />
    </div>
  ),
};
export const Loading: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <label htmlFor="story-treeselect-loading" className="sr-only">Business unit</label>
      <TreeSelect id="story-treeselect-loading" nodes={[]} value={null} onChange={() => {}} loading />
    </div>
  ),
};
export const Failed: Story = {
  render: () => (
    <div className="w-80 max-w-full">
      <label htmlFor="story-treeselect-failed" className="sr-only">Business unit</label>
      <TreeSelect id="story-treeselect-failed" nodes={[]} value={null} onChange={() => {}} errorMessage="Could not load business units" onRetry={() => {}} />
    </div>
  ),
};
