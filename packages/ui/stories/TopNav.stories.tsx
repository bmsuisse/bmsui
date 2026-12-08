import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  BuildingOffice2Icon,
  ChartBarIcon,
  CheckCircleIcon,
  Cog6ToothIcon,
  Squares2X2Icon,
  UserIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { Avatar, Badge, TopNav, TopNavItem } from "@bmsuisse/ui";

const meta: Meta<typeof TopNav> = {
  title: "Patterns/TopNav",
  component: TopNav,
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj<typeof TopNav>;

const ITEMS = [
  { label: "Dashboard", icon: Squares2X2Icon },
  { label: "Customers", icon: UserIcon },
  { label: "Projects", icon: BuildingOffice2Icon },
  { label: "Tasks", icon: CheckCircleIcon },
  { label: "Indicators", icon: ChartBarIcon },
  { label: "Team", icon: UsersIcon },
  { label: "Settings", icon: Cog6ToothIcon },
];

function items(active: string, withBadge = false) {
  return ITEMS.map(({ label, icon }) => (
    <TopNavItem
      key={label}
      href="#"
      icon={icon}
      label={label}
      active={label === active}
      badge={withBadge && label === "Tasks" ? <Badge variant="secondary">3</Badge> : undefined}
    />
  ));
}

export const Default: Story = {
  render: () => <TopNav aria-label="Main">{items("Customers")}</TopNav>,
};

export const WithStartAndEnd: Story = {
  name: "With logo and user menu",
  render: () => (
    <TopNav
      aria-label="Main"
      start={<span className="text-sm font-semibold tracking-tight">Acme</span>}
      end={<Avatar name="Anna Meier" size="sm" />}
    >
      {items("Tasks", true)}
    </TopNav>
  ),
};

/** Items that don't fit scroll sideways; the bar never wraps to a second line. */
export const Overflowing: Story = {
  render: () => (
    <div className="w-[420px] max-w-full">
      <TopNav aria-label="Main">{items("Projects")}</TopNav>
    </div>
  ),
};
