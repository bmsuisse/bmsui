import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactElement, ReactNode, RefObject } from "react";
import { createContext, forwardRef, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  DismissProvider,
  useAutoFocus,
  openState,
  type RadixDismissProps,
  type RadixFocusProps,
  slot,
  useControllable,
  useDismissBridge,
  useDismissCallbacks,
} from "../lib/radixCompat";
import { useMergedRefs } from "../hooks/useMergedRefs";
import { MOTION_DIALOG_ENTER, MOTION_OVERLAY_ENTER } from "../lib/motion";
import { cn } from "../lib/utils";
import { I18nText } from "../i18n/locale";

const DialogContext = /* @__PURE__ */ createContext<{ open: boolean; modal: boolean } | null>(null);
export const useDialog = () => {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error("Dialog parts must be inside <Dialog>");
  return ctx;
};

/**
 * How long a closed dialog's popup may stay mounted before the root is rebuilt. Base UI unmounts a popup
 * from a `requestAnimationFrame` callback; when the browser withholds frames (an iOS tab or PWA going to
 * the background, an occluded window) that never happens, and the invisible popup keeps its backdrop, scroll
 * lock and `inert` page: the dialog is "stuck". Exits are 200 ms, so this is generous.
 */
const STUCK_CLOSE_MS = 1200;

/** Lets popups tell their `Dialog` they are mounted. */
const PopupRegistry = /* @__PURE__ */ createContext<((el: HTMLElement | null) => () => void) | null>(null);

export function Dialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  modal = true,
  children,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
  children?: ReactNode;
}) {
  const [open, setOpen] = useControllable(openProp, defaultOpen, onOpenChange);
  const dismiss = useDismissBridge((next: boolean) => setOpen(next));
  const actionsRef = useRef<DialogPrimitive.Root.Actions | null>(null);
  const popups = useRef(new Set<HTMLElement>());
  const registerPopup = useCallback((el: HTMLElement | null) => {
    if (!el) return () => {};
    popups.current.add(el);
    return () => {
      popups.current.delete(el);
    };
  }, []);
  useEffect(() => {
    if (open) return undefined;
    const timer = setTimeout(() => {
      // A popup still in its closing phase (`data-ending-style`) long after closing is stuck: end the phase
      // ourselves. Only Base UI's own state is touched, so anything rendered next to the content keeps its
      // state, and a deliberately kept-mounted popup that closed properly is left alone.
      if ([...popups.current].some((el) => el.hasAttribute("data-ending-style"))) actionsRef.current?.unmount();
    }, STUCK_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [open]);
  const context = useMemo(() => ({ open, modal }), [open, modal]);
  return (
    <DialogPrimitive.Root actionsRef={actionsRef} open={open} onOpenChange={dismiss.onOpenChange} modal={modal}>
      <DismissProvider value={dismiss.ref}>
        <PopupRegistry.Provider value={registerPopup}>
          <DialogContext.Provider value={context}>{children}</DialogContext.Provider>
        </PopupRegistry.Provider>
      </DismissProvider>
    </DialogPrimitive.Root>
  );
}

type ButtonPartProps = ComponentPropsWithoutRef<"button"> & { asChild?: boolean };

export const DialogTrigger = /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonPartProps>(function DialogTrigger({ asChild, children, ...props }, ref) {
  const { open } = useDialog();
  return (
    <DialogPrimitive.Trigger
      ref={ref}
      data-state={openState(open)}
      {...props}
      {...slot(asChild, children, { button: true })}
    />
  );
});

export const DialogClose = /* @__PURE__ */ forwardRef<HTMLButtonElement, ButtonPartProps>(function DialogClose({ asChild, children, ...props }, ref) {
                                                                            return (
                                                                              <DialogPrimitive.Close ref={ref} {...props} {...slot(asChild, children, { button: true })} />
                                                                            );
                                                                          });

/** Radix `Portal`: `forceMount` keeps the content mounted while closed. */
export const DialogPortal = ({
  forceMount,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof DialogPrimitive.Portal>, "keepMounted"> & { forceMount?: boolean }) => (
  <DialogPrimitive.Portal keepMounted={forceMount} {...props} />
);

export const DialogOverlay = /* @__PURE__ */ forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(
  function DialogOverlay({ className, ...props }, ref) {
    const { open, modal } = useDialog();
    // Radix draws no overlay for a non-modal dialog, and one per dialog when nested.
    if (!modal) return null;
    return (
      <DialogPrimitive.Backdrop
        ref={ref}
        forceRender
        data-state={openState(open)}
        data-slot="dialog-overlay"
        className={cn("fixed inset-0 z-50 bg-black/50", MOTION_OVERLAY_ENTER, className)}
        {...props}
      />
    );
  },
);

/** The content part's props as Radix had them: dismiss and focus callbacks, `forceMount`. */
export type DialogPopupProps = ComponentPropsWithoutRef<"div"> &
  RadixDismissProps &
  RadixFocusProps & { forceMount?: boolean };

/** Base UI's popup with Radix's content behaviour; DialogContent and SheetContent wrap it in a portal. */
export const DialogPopup = /* @__PURE__ */ forwardRef<HTMLDivElement, Omit<DialogPopupProps, "forceMount">>(
  function DialogPopup(
    { onOpenAutoFocus, onCloseAutoFocus, onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside, ...props },
    ref,
  ) {
    const { open } = useDialog();
    const registerPopup = useContext(PopupRegistry);
    const ownRef = useRef<HTMLDivElement | null>(null);
    useLayoutEffect(() => registerPopup?.(ownRef.current), [registerPopup]);
    const autoFocus = useAutoFocus({ onOpenAutoFocus, onCloseAutoFocus }, useMergedRefs(ownRef, ref));
    useDismissCallbacks({ onEscapeKeyDown, onPointerDownOutside, onFocusOutside, onInteractOutside });
    return (
      <DialogPrimitive.Popup
        data-state={openState(open)}
        {...autoFocus}
        {...props}
      />
    );
  },
);

// A `flex flex-col` column, not a single `overflow-y-auto` box (v0.16.1's
// first attempt at this) -- DialogHeader/DialogFooter are `shrink-0` and
// DialogBody is the one `flex-1 overflow-y-auto` region, so only the body
// ever needs to scroll and its scrollbar only ever runs alongside the body,
// not the whole dialog. `overflow-hidden` (not `-auto`) here since this
// element itself no longer scrolls -- DialogBody does. `showCloseButton`'s
// button goes back to plain `absolute right-4 top-4`: since this box doesn't
// scroll anymore, an absolutely-positioned child of it stays visually put
// with no extra work, unlike the sticky/zero-height wrapper v0.16.1 needed
// (and got wrong -- see that version's own history) when this element itself
// was the one scrolling.
export const DialogCenteredContent = /* @__PURE__ */ forwardRef<
  HTMLDivElement,
  DialogPopupProps & {
    showCloseButton?: boolean;
    /** data-testid for the built-in header close button, since it renders no DOM a caller controls directly. */
    closeButtonTestId?: string;
  }
>(function DialogCenteredContent({ className, children, showCloseButton = true, closeButtonTestId, forceMount, ...props }, ref) {
    return (
      <DialogPortal forceMount={forceMount}>
      <DialogOverlay />
      <DialogPopup
        ref={ref}
        data-slot="dialog-content"
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] [--dialog-divider:color-mix(in_oklab,var(--color-foreground)_12%,transparent)] dark:[--dialog-divider:var(--color-border)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border bg-background shadow-lg",
          MOTION_DIALOG_ENTER,
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton ? (
          <DialogClose
            data-testid={closeButtonTestId}
            className="absolute right-4 top-4 z-20 -m-2 rounded-md p-2 opacity-70 transition-opacity duration-150 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none max-md:-m-2.5 max-md:p-2.5"
          >
            <XMarkIcon className="h-4 w-4 max-md:h-6 max-md:w-6" />
            <span className="sr-only"><I18nText k="common.close" /></span>
          </DialogClose>
        ) : null}
      </DialogPopup>
    </DialogPortal>
    );
  });

// `shrink-0` -- never gives up space to DialogBody's `flex-1`. Opaque
// `bg-background` (DialogContent's own surface) plus an inset hairline
// (`--dialog-divider`, set on DialogContent: `--color-border` is too faint on
// the light surface, so light mode uses 12% foreground instead) that
// only shows while DialogBody is scrolled away from its top (see
// useScrollEdges below). `pb-3` + DialogBody's `pt-1` = 16px between the
// title and the first field (https://github.com/bmsuisse/bmsui/issues/71).
// Deliberately not `position: relative`/z-indexed: ResponsivePanel's
// absolute corner resize handles must keep painting above it.
export const DialogHeader = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): ReactElement => (
  <div
    data-slot="dialog-header"
    className={cn(
      "flex min-w-0 shrink-0 flex-col gap-1.5 bg-background pb-3 pl-6 pr-14 md:pr-12 pt-6 transition-shadow [[data-slot=sheet-content]_&]:pt-3 [&:has(+[data-overflow-top])]:shadow-[inset_0_-1px_0_var(--dialog-divider)]",
      className,
    )}
    {...props}
  />
);

export const DialogTitle = /* @__PURE__ */ forwardRef<HTMLHeadingElement, ComponentPropsWithoutRef<"h2"> & { asChild?: boolean }>(
  function DialogTitle({ className, asChild, children, ...props }, ref) {
    return (
      <DialogPrimitive.Title
        ref={ref}
        className={cn("min-w-0 text-lg font-semibold [overflow-wrap:anywhere]", className)}
        {...props}
        {...slot(asChild, children)}
      />
    );
  },
);

export const DialogDescription = /* @__PURE__ */ forwardRef<
  HTMLParagraphElement,
  ComponentPropsWithoutRef<"p"> & { asChild?: boolean }
>(function DialogDescription({ className, asChild, children, ...props }, ref) {
    return (
      <DialogPrimitive.Description
      ref={ref}
      className={cn("min-w-0 text-sm text-muted-foreground [overflow-wrap:anywhere]", className)}
      {...props}
      {...slot(asChild, children)}
    />
    );
  });

// Toggles `data-overflow-top`/`data-overflow-bottom` on a scroll container
// while content is hidden above/below, so DialogHeader/DialogFooter can show a
// divider only when content actually scrolls under them. Set directly on the
// DOM node (no React state), so scrolling never re-renders the dialog.
function useScrollEdges(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = (): void => {
      el.toggleAttribute("data-overflow-top", el.scrollTop > 0.5);
      el.toggleAttribute(
        "data-overflow-bottom",
        el.scrollTop + el.clientHeight < el.scrollHeight - 0.5,
      );
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    // Observe the children too: content growing inside a DialogBody that is
    // already at its max height doesn't resize the body itself.
    const resizeObserver = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
    if (resizeObserver) {
      resizeObserver.observe(el);
      for (const child of Array.from(el.children)) resizeObserver.observe(child);
    }
    const mutationObserver =
      typeof MutationObserver === "undefined"
        ? undefined
        : new MutationObserver((records) => {
            if (resizeObserver) {
              for (const record of records) {
                for (let i = 0; i < record.removedNodes.length; i++) {
                  const node = record.removedNodes[i];
                  if (node instanceof Element) resizeObserver.unobserve(node);
                }
                for (let i = 0; i < record.addedNodes.length; i++) {
                  const node = record.addedNodes[i];
                  if (node instanceof Element) resizeObserver.observe(node);
                }
              }
            }
            update();
          });
    mutationObserver?.observe(el, { childList: true });
    return () => {
      el.removeEventListener("scroll", update);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [ref]);
}

// The one scrolling region. `min-h-0` overrides flexbox's default
// `min-height: auto` on a flex item, which otherwise refuses to shrink below
// its content's natural height and silently defeats `overflow-y-auto`.
// Padding lives inside the scroll area (so the first/last field's focus ring
// is never clipped): `pt-1` under DialogHeader's `pb-3`, and `pb-1` above a
// following DialogFooter's `pt-3` -- 16px either way -- or the dialog's own
// `pb-6` bottom inset when there's no footer. No negative margins: nothing
// overlaps DialogBody, so nothing can show through (#70). An empty body is
// `hidden` before a footer (ConfirmDialog/QuestionDialog keep their 16px
// description-to-buttons gap) and otherwise just tops the header's `pb-3` up
// to the dialog's 24px bottom inset.
export const DialogBody = /* @__PURE__ */ forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  function DialogBody({ className, ...props }, forwardedRef) {
    const ref = useRef<HTMLDivElement | null>(null);
    useScrollEdges(ref);
    const setRefs = useCallback(
      (node: HTMLDivElement | null) => {
        ref.current = node;
        if (typeof forwardedRef === "function") forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );
    return (
      <div
        ref={setRefs}
        data-slot="dialog-body"
        className={cn(
          "min-h-0 min-w-0 flex-1 overflow-y-auto px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-1 [overflow-wrap:anywhere] empty:pb-3 empty:pt-0 [&:empty:has(+[data-slot=dialog-footer])]:hidden [&:has(+[data-slot=dialog-footer])]:pb-1",
          className,
        )}
        {...props}
      />
    );
  },
);

// `shrink-0`, like DialogHeader, with the same opaque `bg-background` and a
// hairline divider only while DialogBody has content hidden below it (#70).
// `pt-3` + DialogBody's `pb-1` = the original 16px gap above the buttons;
// `pt-1` when directly after DialogHeader (or an empty DialogBody), so
// ConfirmDialog keeps its 16px (header `pb-3` + `pt-1`) between description
// and buttons. Not positioned, same reason as DialogHeader.
export const DialogFooter = ({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): ReactElement => (
  <div
    data-slot="dialog-footer"
    className={cn(
      "flex shrink-0 flex-wrap justify-end gap-2 bg-background px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 transition-shadow [[data-overflow-bottom]+&]:shadow-[inset_0_1px_0_var(--dialog-divider)] [[data-slot=dialog-body]:empty+&]:pt-1 [[data-slot=dialog-header]+&]:pt-1",
      className,
    )}
    {...props}
  />
);
