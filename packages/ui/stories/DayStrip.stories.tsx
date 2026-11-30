import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DayStrip } from "@bmsuisse/ui";

const meta: Meta<typeof DayStrip> = { title: "Patterns/DayStrip", component: DayStrip };

export default meta;
type Story = StoryObj<typeof DayStrip>;

const days = [
  { date: "2026-11-02", markers: 3, label: "3 visits" },
  { date: "2026-11-03", markers: 3, label: "3 visits" },
  { date: "2026-11-04", markers: 4, label: "4 visits" },
  { date: "2026-11-05", markers: 3, label: "3 visits" },
  { date: "2026-11-06", markers: 3, label: "3 visits" },
];

export const Week: Story = {
  render: () => {
    const [value, setValue] = useState("2026-11-04");
    return <DayStrip aria-label="Week 45" locale="en-GB" days={days} value={value} onChange={setValue} className="w-[22rem] max-w-full" />;
  },
};
export const German: Story = {
  render: () => <DayStrip aria-label="KW 45" locale="de-CH" days={days.map((d, i) => ({ ...d, disabled: i === 4 }))} value="2026-11-02" className="w-[22rem] max-w-full" />,
};
