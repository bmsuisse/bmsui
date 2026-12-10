import type { Decorator, Preview } from "@storybook/react-vite";
import "./storybook.css";

// Toolbar toggle -> `.dark` on <html>, which is how the library's tokens
// (`@custom-variant dark`) flip, not prefers-color-scheme. The `glass` toggle
// puts `.liquid-glass` on <html> too (portaled surfaces need it there) and
// drops the opaque wrapper background so storybook.css's backdrop shows.
const withTheme: Decorator = (Story, context) => {
  const dark = context.globals.theme === "dark";
  const glass = context.globals.glass === "on";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("liquid-glass", glass);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  return (
    <div className={glass ? "bg-transparent p-4 text-foreground" : "bg-background p-4 text-foreground"}>
      <Story />
    </div>
  );
};

const preview: Preview = {
  decorators: [withTheme],
  globalTypes: {
    theme: {
      description: "Color scheme",
      toolbar: {
        title: "Theme",
        icon: "circlehollow",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
    glass: {
      description: "Liquid glass theme (themes/liquid-glass.css)",
      toolbar: {
        title: "Glass",
        icon: "mirror",
        items: [
          { value: "off", title: "Glass off" },
          { value: "on", title: "Glass on" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: "light", glass: "off" },
  parameters: {
    layout: "centered",
    backgrounds: { disable: true },
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
  },
  tags: ["autodocs"],
};

export default preview;
