import { MicrophoneIcon, PlusIcon } from "@heroicons/react/24/outline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fab } from "@bmsuisse/ui";

const meta: Meta<typeof Fab> = { title: "Patterns/Fab", component: Fab };

export default meta;
type Story = StoryObj<typeof Fab>;

// `static` places the buttons in the story; in an app the default `fixed` docks them bottom right.
export const Variants: Story = {
  render: () => (
    <div className="flex max-w-full flex-wrap items-center gap-4">
      <Fab className="static" icon={MicrophoneIcon} label="Record a visit" />
      <Fab className="static" icon={PlusIcon} label="New task" extended />
      <Fab className="static" icon={PlusIcon} label="Appointment" extended disabled />
    </div>
  ),
};
export const Docked: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div className="h-64">
      <p className="text-sm text-muted-foreground">Docked to the bottom right of the screen.</p>
      <Fab icon={PlusIcon} label="New task" extended />
    </div>
  ),
};
