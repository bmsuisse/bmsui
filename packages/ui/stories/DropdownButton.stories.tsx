import { PencilIcon, ClockIcon, TrashIcon } from "@heroicons/react/16/solid";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DropdownButton } from "@bmsuisse/ui";
import { userEvent, waitFor, within } from "storybook/test";

const items = [
  { id: "details", label: "Details bearbeiten", onSelect: () => {} },
  { id: "prices", label: "Preise bearbeiten", onSelect: () => {}, icon: ClockIcon },
  { id: "delete", label: "Löschen", onSelect: () => {}, icon: TrashIcon, danger: true },
];

const meta: Meta<typeof DropdownButton> = {
  title: "Patterns/DropdownButton",
  component: DropdownButton,
  args: { children: "Bearbeiten", items },
};

export default meta;
type Story = StoryObj<typeof DropdownButton>;

/** Opens the menu so the story shows it without interaction. */
const openMenu = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const trigger = within(canvasElement).getByRole("button");
  await userEvent.click(trigger);
  await waitFor(() => {
    if (!document.querySelector('[role="menu"]')) throw new Error("menu not open yet");
  });
};

export const Default: Story = {};

export const WithIcon: Story = {
  args: { icon: PencilIcon },
};

export const Variants: Story = {
  render: () => (
    <div className="flex max-w-full flex-wrap items-center gap-3">
      <DropdownButton items={items}>Bearbeiten</DropdownButton>
      <DropdownButton variant="secondary" items={items}>Bearbeiten</DropdownButton>
      <DropdownButton variant="outline" items={items}>Bearbeiten</DropdownButton>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex max-w-full flex-wrap items-center gap-3">
      <DropdownButton size="xs" items={items}>Bearbeiten</DropdownButton>
      <DropdownButton size="sm" items={items}>Bearbeiten</DropdownButton>
      <DropdownButton items={items}>Bearbeiten</DropdownButton>
      <DropdownButton size="lg" items={items}>Bearbeiten</DropdownButton>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };
export const Disabled: Story = { args: { disabled: true } };

export const WithDisabledItem: Story = {
  play: openMenu,
  args: { items: [{ id: "prices", label: "Preise bearbeiten (nicht verfügbar)", onSelect: () => {}, disabled: true }, items[0]!] },
};

export const MenuAbove: Story = {
  args: { side: "top", align: "end", icon: PencilIcon },
  decorators: [(Story) => <div className="pt-40"><Story /></div>],
  play: openMenu,
};

export const EdgeCases: Story = {
  render: () => (
    <div className="flex w-48 flex-col items-start gap-3">
      <DropdownButton items={items}>Ein sehr langer Bezeichner für den Auslöser</DropdownButton>
      <DropdownButton items={[]}>Keine Einträge (rendert nichts)</DropdownButton>
    </div>
  ),
};
