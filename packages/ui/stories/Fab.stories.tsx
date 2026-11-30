import { CalendarIcon, HomeIcon, MicrophoneIcon, PlusIcon, UsersIcon } from "@heroicons/react/24/outline";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BottomNavigation, Fab } from "@bmsuisse/ui";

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

/** Robustness: a long translated label on a phone, docked above a BottomNavigation. */
export const AboveBottomNavigation: Story = {
  parameters: { layout: "fullscreen" },
  render: () => (
    <div className="h-[32rem]">
      <p className="p-4 text-sm text-muted-foreground">The button sits above the tab bar and never runs off a narrow screen.</p>
      <Fab icon={PlusIcon} label="Neuen Besuchsbericht mit Sprachaufnahme erfassen" extended aboveBottomNavigation />
      <BottomNavigation
        aria-label="Main"
        position="fixed"
        hideFrom={false}
        value="home"
        items={[
          { id: "home", label: "Home", icon: HomeIcon },
          { id: "customers", label: "Customers", icon: UsersIcon },
          { id: "calendar", label: "Calendar", icon: CalendarIcon },
        ]}
      />
    </div>
  ),
};
