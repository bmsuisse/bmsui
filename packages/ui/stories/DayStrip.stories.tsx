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

const twoWeeks = Array.from({ length: 14 }, (_, i) => ({
  date: `2026-11-${String(i + 2).padStart(2, "0")}`,
  markers: i % 5 === 0 ? 0 : i * 2,
  label: `${i * 2} visits`,
}));

/** Robustness: 7 and 14 days at phone width, no selection, 0 and many markers, an invalid date, French. */
export const EdgeCases: Story = {
  render: () => {
    const [value, setValue] = useState<string | undefined>(undefined);
    return (
      <div className="flex w-[22rem] max-w-full flex-col gap-4">
        <DayStrip aria-label="Woche" locale="de-CH" days={twoWeeks.slice(0, 7)} value={value} onChange={setValue} />
        <DayStrip aria-label="Deux semaines" locale="fr-CH" days={twoWeeks} value={value ?? "2026-11-09"} onChange={setValue} />
        <DayStrip aria-label="Bad data" locale="en-GB" days={[{ date: "not-a-date" }, { date: "2026-11-04T08:30:00Z", markers: 99 }]} />
        <DayStrip aria-label="Empty" days={[]} />
      </div>
    );
  },
};
