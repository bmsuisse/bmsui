---
title: Primitives
---

# Primitives

Base, shadcn/ui-based components that every pattern in this package (and
your own app-specific components) is built on top of. Each is a thin,
typed wrapper — same API shape you'd get generating the component via the
shadcn/ui CLI, just pre-built and versioned as a dependency instead of
copy-pasted into your repo.

| Component | Notes |
| --- | --- |
| `Button` | Variants: `default`, `outline`, `secondary`, `link`, `destructive`, `ghost`, plus the theme-glow `ai` / `ai-subtle` / `ai-ghost` accent used by [`AiButton`](/ui/patterns#aibutton--aiexplainbutton). Sizes: `default`, `sm`, `lg`, `xs`, `icon`, `icon-sm`, `icon-lg`, `icon-xs`. Icons render at a consistent `size-4` automatically when passed as a bare child. |
| `Input` / `Textarea` / `Label` | Standard form fields, styled to match `border-input`/`ring` focus tokens. |
| `Card` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`. |
| `Badge` | Variants: `default`, `secondary`, `destructive`, `outline`, `warning`. |
| `Dialog` | `Dialog`, `DialogContent` (with an opt-out `showCloseButton` and a built-in `max-h-[85vh] overflow-y-auto` safety net for tall content), `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `DialogTrigger`. |
| `Popover` | `Popover`, `PopoverTrigger`, `PopoverContent`. |
| `Select` | `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`. |
| `Skeleton` | Loading placeholder block. |
| `DropdownMenu` | Full menu feature set: `DropdownMenuCheckboxItem`, `DropdownMenuRadioItem`/`DropdownMenuRadioGroup`, submenus, `DropdownMenuShortcut`. |
| `Sheet` | Slide-in panel (`SheetTrigger`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription`). Its slide transition uses a plain `transition-transform` toggle rather than `tailwindcss-animate`, so it works without that plugin installed. |
| `Tooltip` | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider`. |
| `HoverCard` | `HoverCard`, `HoverCardTrigger`, `HoverCardContent` — rich preview on hover/focus (see Patterns). |
| `Collapsible` | `Collapsible`, `CollapsibleTrigger`, `CollapsibleContent` — bare show/hide; `CollapsibleSection` is the styled pattern. |

See the [interactive demo](https://bmsuisse.github.io/bmsui/demo/ui/) for every one of these rendered
together, or the exported TypeScript types (`import type { ... } from
"@bmsuisse/ui"`) for exact prop signatures.

## `data-slot` attributes

The primitives the liquid glass theme skins (`Button`, `Card`, `Dialog`,
`DropdownMenu`, `HoverCard`, `Input`, `Popover`, `Select`, `Sheet`,
`Textarea`, `Tooltip`, `ContextMenu`) and a few patterns (`Toaster` toasts,
`Sidebar`, `InputGroup`, `ApprovalCard`, `ToolCallCard`, `PromptInput`,
`InstallPrompt`, `BottomNavigation`) carry a stable `data-slot` attribute on their root element, for
example `card`, `dialog-content`, `dialog-overlay`, `popover-content`,
`select-trigger`, `button` (with `data-variant`), `input`. Other primitives
(`Badge`, `Tabs`, `Skeleton`, ...) have none. They are the styling contract for
the [liquid glass theme](/ui/getting-started#liquid-glass-theme), which
targets them with attribute selectors, and you can use them the same way for
your own app-wide overrides. The attribute is set before your props are
spread, so passing your own `data-slot` replaces it (and opts that element
out of any theme rule keyed on it).
