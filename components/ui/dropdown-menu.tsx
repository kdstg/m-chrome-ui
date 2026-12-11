"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  clampPointToViewport,
  isPointInTriangle,
  type Point,
  type Rect,
} from "@/lib/geometry";
import { UI_EASE, UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import {
  useFloatingPosition,
  type FloatingPlacement,
} from "@/hooks/use-floating-position";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type MenuVariant = "default" | "accent";

export interface DropdownMenuRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  variant?: MenuVariant;
  children?: React.ReactNode;
}

export interface DropdownMenuTriggerProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

export interface DropdownMenuContentProps extends React.ComponentProps<"div"> {
  placement?: FloatingPlacement;
  offset?: number;
}

export interface MenuGroupProps extends React.ComponentProps<"div"> {}
export interface MenuLabelProps extends React.ComponentProps<"div"> {}
export interface MenuSeparatorProps extends React.ComponentProps<"div"> {}
export interface MenuShortcutProps extends React.ComponentProps<"span"> {
  keys?: string[];
}

export interface MenuItemProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  disabled?: boolean;
  destructive?: boolean;
  icon?: React.ReactNode;
  shortcut?: string | string[];
  closeOnSelect?: boolean;
  onSelect?: (event: { preventDefault: () => void }) => void;
}

export interface MenuCheckboxItemProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  shortcut?: string | string[];
  closeOnSelect?: boolean;
  onSelect?: (event: { preventDefault: () => void }) => void;
}

export interface MenuRadioGroupProps extends React.ComponentProps<"div"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export interface MenuRadioItemProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  value: string;
  disabled?: boolean;
  shortcut?: string | string[];
  closeOnSelect?: boolean;
  onSelect?: (event: { preventDefault: () => void }) => void;
}

export interface MenuSubProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}

export interface MenuSubTriggerProps extends React.ComponentProps<"div"> {
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface MenuSubContentProps extends React.ComponentProps<"div"> {}

export interface MenuRootSharedContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  closeAll: () => void;
  variant: MenuVariant;
  triggerRef: React.MutableRefObject<HTMLElement | null>;
  lastPointerRef: React.MutableRefObject<Point | null>;
  contentElsRef: React.MutableRefObject<Set<HTMLElement>>;
  registerContentEl: (el: HTMLElement | null) => () => void;
  contentId: string;
}

export const MenuRootSharedContext =
  createContext<MenuRootSharedContextValue | null>(null);

interface DropdownOnlyContextValue {
  anchorRef: React.MutableRefObject<HTMLButtonElement | null>;
}

const DropdownOnlyContext = createContext<DropdownOnlyContextValue | null>(null);

interface MenuLevelContextValue {
  levelId: string;
  openSubId: string | null;
  setOpenSubId: (id: string | null) => void;
  activeSubContentRectRef: React.MutableRefObject<Rect | null>;
  activeSubTriggerRectRef: React.MutableRefObject<Rect | null>;
  cancelAimGrace: () => void;
  notifyItemPointerEnter: (
    itemEl: HTMLElement,
    clientX: number,
    clientY: number,
    subIdForThisItem?: string
  ) => void;
  focusRelativeItem: (delta: 1 | -1 | "first" | "last") => void;
  closeSubFromParent?: () => void;
  restoreTriggerFocus?: () => void;
}

const MenuLevelContext = createContext<MenuLevelContextValue | null>(null);

interface MenuSubContextValue {
  subId: string;
  open: boolean;
  setOpen: (next: boolean) => void;
  triggerRef: React.MutableRefObject<HTMLDivElement | null>;
  focusFirstSubItemRef: React.MutableRefObject<boolean>;
}

const MenuSubContext = createContext<MenuSubContextValue | null>(null);

interface MenuRadioGroupContextValue {
  value: string;
  onValueChange: (val: string) => void;
}

const MenuRadioGroupContext =
  createContext<MenuRadioGroupContextValue | null>(null);

export function useMenuRootShared(componentName: string): MenuRootSharedContextValue {
  const ctx = useContext(MenuRootSharedContext);
  if (!ctx) {
    throw new Error(`${componentName} must be used within a Menu Root.`);
  }
  return ctx;
}

const MENU_ITEM_SELECTOR =
  '[role="menuitem"]:not([aria-disabled="true"]), [role="menuitemcheckbox"]:not([aria-disabled="true"]), [role="menuitemradio"]:not([aria-disabled="true"])';

function getScopedMenuItems(levelEl: HTMLElement | null): HTMLElement[] {
  if (!levelEl) return [];
  return Array.from(
    levelEl.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)
  ).filter((el) => el.closest("[data-menu-level]") === levelEl);
}

export function MenuSurfacePanel({
  className,
  children,
  closeSubFromParent,
  restoreTriggerFocus,
  onKeyDown,
  ref,
  ...rest
}: React.ComponentProps<"div"> & {
  closeSubFromParent?: () => void;
  restoreTriggerFocus?: () => void;
}) {
  const rootCtx = useMenuRootShared("MenuSurfacePanel");
  const levelId = useId();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(panelRef, ref);

  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const activeSubContentRectRef = useRef<Rect | null>(null);
  const activeSubTriggerRectRef = useRef<Rect | null>(null);
  const aimGraceTimerRef = useRef<number | null>(null);
  const typeaheadBufferRef = useRef("");
  const typeaheadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const cleanup = rootCtx.registerContentEl(el);
    const raf = window.requestAnimationFrame(() => {
      if (el.isConnected && !el.contains(document.activeElement)) {
        el.focus({ preventScroll: true });
      }
    });
    return () => {
      window.cancelAnimationFrame(raf);
      cleanup();
    };
  }, [rootCtx]);

  const cancelAimGrace = useCallback(() => {
    if (aimGraceTimerRef.current !== null) {
      window.clearTimeout(aimGraceTimerRef.current);
      aimGraceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelAimGrace();
      if (typeaheadTimerRef.current !== null) {
        window.clearTimeout(typeaheadTimerRef.current);
      }
    };
  }, [cancelAimGrace]);

  const focusRelativeItem = useCallback(
    (delta: 1 | -1 | "first" | "last") => {
      const items = getScopedMenuItems(panelRef.current);
      if (items.length === 0) return;

      let target: HTMLElement;
      if (delta === "first") {
        target = items[0];
      } else if (delta === "last") {
        target = items[items.length - 1];
      } else {
        const activeEl = document.activeElement as HTMLElement | null;
        const idx = activeEl ? items.indexOf(activeEl) : -1;
        const nextIdx =
          idx === -1
            ? delta === 1
              ? 0
              : items.length - 1
            : (idx + delta + items.length) % items.length;
        target = items[nextIdx];
      }

      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest" });
    },
    []
  );

  const notifyItemPointerEnter = useCallback(
    (
      itemEl: HTMLElement,
      clientX: number,
      clientY: number,
      subIdForThisItem?: string
    ) => {
      const prevPt = rootCtx.lastPointerRef.current;
      rootCtx.lastPointerRef.current = { x: clientX, y: clientY };

      // Skip false enter events fired when keyboard scrolling shifts items beneath a resting cursor
      if (prevPt && prevPt.x === clientX && prevPt.y === clientY) {
        return;
      }

      const activateThisItem = () => {
        cancelAimGrace();
        itemEl.focus({ preventScroll: true });
        if (subIdForThisItem) {
          activeSubTriggerRectRef.current = itemEl.getBoundingClientRect();
          setOpenSubId(subIdForThisItem);
        } else {
          setOpenSubId(null);
        }
      };

      if (
        openSubId &&
        openSubId !== subIdForThisItem &&
        activeSubContentRectRef.current &&
        prevPt
      ) {
        const subRect = activeSubContentRectRef.current;
        const trigRect = activeSubTriggerRectRef.current;
        const opensRight =
          trigRect !== null ? subRect.left >= trigRect.left : subRect.left >= prevPt.x;
        const cornerX = opensRight ? subRect.left : subRect.right;
        const triB: Point = { x: cornerX, y: subRect.top };
        const triC: Point = { x: cornerX, y: subRect.bottom };

        if (isPointInTriangle({ x: clientX, y: clientY }, prevPt, triB, triC)) {
          cancelAimGrace();
          aimGraceTimerRef.current = window.setTimeout(() => {
            activateThisItem();
          }, 220);
          return;
        }
      }

      activateThisItem();
    },
    [cancelAimGrace, openSubId, rootCtx.lastPointerRef]
  );

  const handlePanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        e.stopPropagation();
        focusRelativeItem(1);
        return;
      }
      case "ArrowUp": {
        e.preventDefault();
        e.stopPropagation();
        focusRelativeItem(-1);
        return;
      }
      case "Home": {
        e.preventDefault();
        e.stopPropagation();
        focusRelativeItem("first");
        return;
      }
      case "End": {
        e.preventDefault();
        e.stopPropagation();
        focusRelativeItem("last");
        return;
      }
      case "ArrowLeft": {
        if (closeSubFromParent) {
          e.preventDefault();
          e.stopPropagation();
          closeSubFromParent();
        }
        return;
      }
      case "Escape": {
        e.preventDefault();
        e.stopPropagation();
        if (closeSubFromParent) {
          closeSubFromParent();
        } else {
          rootCtx.closeAll();
          restoreTriggerFocus?.();
        }
        return;
      }
      case "Tab": {
        rootCtx.closeAll();
        return;
      }
      default: {
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          e.key !== " "
        ) {
          const items = getScopedMenuItems(panelRef.current);
          if (items.length === 0) return;

          if (typeaheadTimerRef.current !== null) {
            window.clearTimeout(typeaheadTimerRef.current);
          }
          typeaheadBufferRef.current += e.key.toLowerCase();
          typeaheadTimerRef.current = window.setTimeout(() => {
            typeaheadBufferRef.current = "";
          }, 500);

          const prefix = typeaheadBufferRef.current;
          const activeEl = document.activeElement as HTMLElement | null;
          const startIdx = activeEl ? items.indexOf(activeEl) : -1;

          for (let offset = 1; offset <= items.length; offset++) {
            const candidate = items[(startIdx + offset) % items.length];
            const label = (candidate.textContent ?? "").trim().toLowerCase();
            if (label.startsWith(prefix)) {
              e.preventDefault();
              candidate.focus({ preventScroll: true });
              candidate.scrollIntoView({ block: "nearest" });
              return;
            }
          }
        }
      }
    }
  };

  const levelValue = useMemo<MenuLevelContextValue>(
    () => ({
      levelId,
      openSubId,
      setOpenSubId,
      activeSubContentRectRef,
      activeSubTriggerRectRef,
      cancelAimGrace,
      notifyItemPointerEnter,
      focusRelativeItem,
      closeSubFromParent,
      restoreTriggerFocus,
    }),
    [
      cancelAimGrace,
      closeSubFromParent,
      focusRelativeItem,
      levelId,
      notifyItemPointerEnter,
      openSubId,
      restoreTriggerFocus,
    ]
  );

  return (
    <MenuLevelContext.Provider value={levelValue}>
      <div
        ref={mergedRef}
        role="menu"
        tabIndex={-1}
        data-menu-level={levelId}
        data-variant={rootCtx.variant}
        onPointerMove={(e) => {
          rootCtx.lastPointerRef.current = { x: e.clientX, y: e.clientY };
        }}
        onKeyDown={handlePanelKeyDown}
        className={cn(
          "flex min-w-[210px] flex-col gap-0.5 p-1.5 outline-none",
          className
        )}
        {...rest}
      >
        {children}
      </div>
    </MenuLevelContext.Provider>
  );
}

export function DropdownMenuRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  variant = "default",
  children,
}: DropdownMenuRootProps) {
  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });
  const contentId = useId();
  const anchorRef = useRef<HTMLButtonElement | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const lastPointerRef = useRef<Point | null>(null);
  const contentElsRef = useRef<Set<HTMLElement>>(new Set());

  const registerContentEl = useCallback((el: HTMLElement | null) => {
    if (!el) return () => {};
    contentElsRef.current.add(el);
    return () => {
      contentElsRef.current.delete(el);
    };
  }, []);

  const closeAll = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (anchorRef.current?.contains(target)) return;
      for (const el of contentElsRef.current) {
        if (el.contains(target)) return;
      }
      setOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open, setOpen]);

  const sharedCtx = useMemo<MenuRootSharedContextValue>(
    () => ({
      open,
      setOpen,
      closeAll,
      variant,
      triggerRef: triggerElRef,
      lastPointerRef,
      contentElsRef,
      registerContentEl,
      contentId,
    }),
    [closeAll, contentId, open, registerContentEl, setOpen, variant]
  );

  const dropdownOnly = useMemo<DropdownOnlyContextValue>(
    () => ({ anchorRef }),
    []
  );

  return (
    <MenuRootSharedContext.Provider value={sharedCtx}>
      <DropdownOnlyContext.Provider value={dropdownOnly}>
        {children}
      </DropdownOnlyContext.Provider>
    </MenuRootSharedContext.Provider>
  );
}

export function DropdownMenuTrigger({
  asChild = false,
  className,
  children,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: DropdownMenuTriggerProps) {
  const rootCtx = useMenuRootShared("DropdownMenu.Trigger");
  const dropdownCtx = useContext(DropdownOnlyContext);
  if (!dropdownCtx) {
    throw new Error(
      "DropdownMenu.Trigger must be used inside DropdownMenu.Root."
    );
  }

  const mergedRef = useMergedRefs(
    dropdownCtx.anchorRef,
    rootCtx.triggerRef as React.MutableRefObject<HTMLButtonElement | null>,
    ref
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      rootCtx.setOpen(true);
    }
  };

  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    return React.cloneElement(children, {
      ref: mergedRef,
      "aria-haspopup": "menu",
      "aria-expanded": rootCtx.open,
      "aria-controls": rootCtx.open ? rootCtx.contentId : undefined,
      "data-slot": "dropdown-menu-trigger",
      "data-state": rootCtx.open ? "open" : "closed",
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        (children.props.onClick as ((ev: React.MouseEvent<HTMLButtonElement>) => void) | undefined)?.(e);
        if (!e.defaultPrevented) {
          rootCtx.setOpen(!rootCtx.open);
        }
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
        (children.props.onKeyDown as ((ev: React.KeyboardEvent<HTMLButtonElement>) => void) | undefined)?.(e);
        handleKeyDown(e);
      },
    });
  }

  return (
    <button
      ref={mergedRef}
      type="button"
      aria-haspopup="menu"
      aria-expanded={rootCtx.open}
      aria-controls={rootCtx.open ? rootCtx.contentId : undefined}
      data-slot="dropdown-menu-trigger"
      data-state={rootCtx.open ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          rootCtx.setOpen(!rootCtx.open);
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] px-4 text-[14px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)]",
        "border border-transparent transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
        "hover:bg-[var(--ui-tab-active)] focus-visible:border-[var(--ui-focus-ring)] focus-visible:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        rootCtx.open &&
          "border-[var(--ui-focus-ring)] shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function DropdownMenuContent({
  placement = "bottom-start",
  offset = 8,
  className,
  style,
  children,
  ref,
  ...rest
}: DropdownMenuContentProps) {
  const rootCtx = useMenuRootShared("DropdownMenu.Content");
  const dropdownCtx = useContext(DropdownOnlyContext);
  if (!dropdownCtx) {
    throw new Error(
      "DropdownMenu.Content must be used inside DropdownMenu.Root."
    );
  }

  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(floatingRef, ref);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { top, left, resolvedSide, isPositioned } = useFloatingPosition({
    open: rootCtx.open,
    anchorRef: dropdownCtx.anchorRef,
    floatingRef,
    placement,
    offset,
    viewportPadding: 12,
  });

  useEffect(() => {
    if (!rootCtx.open) return;
    const raf = window.requestAnimationFrame(() => {
      floatingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [rootCtx.open]);

  if (!mounted) return null;

  const yOffset = resolvedSide === "bottom" ? -4 : 4;

  return createPortal(
    <AnimatePresence>
      {rootCtx.open ? (
        <motion.div
          ref={mergedRef}
          id={rootCtx.contentId}
          data-slot="dropdown-menu-content"
          data-side={resolvedSide}
          style={{
            position: "fixed",
            top,
            left,
            visibility: isPositioned ? "visible" : "hidden",
            ...style,
          }}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: yOffset, scale: 0.97 }
          }
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: UI_TRANSITION.overlay,
          }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: UI_TRANSITION.overlayExit }
              : {
                  opacity: 0,
                  y: yOffset,
                  scale: 0.97,
                  transition: UI_TRANSITION.overlayExit,
                }
          }
          className={cn(
            "ui-overlay-surface z-[var(--ui-z-popover)] max-h-[380px] overflow-y-auto rounded-[18px]",
            className
          )}
        >
          <MenuSurfacePanel
            restoreTriggerFocus={() =>
              dropdownCtx.anchorRef.current?.focus({ preventScroll: true })
            }
            {...rest}
          >
            {children}
          </MenuSurfacePanel>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export function MenuGroup({ className, ref, ...rest }: MenuGroupProps) {
  return (
    <div
      ref={ref}
      role="group"
      data-slot="menu-group"
      className={cn("flex flex-col gap-0.5 py-0.5", className)}
      {...rest}
    />
  );
}

export function MenuLabel({ className, ref, ...rest }: MenuLabelProps) {
  return (
    <div
      ref={ref}
      data-slot="menu-label"
      className={cn(
        "px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)] select-none",
        className
      )}
      {...rest}
    />
  );
}

export function MenuSeparator({ className, ref, ...rest }: MenuSeparatorProps) {
  return (
    <div
      ref={ref}
      role="separator"
      data-slot="menu-separator"
      className={cn("my-1 h-px w-full bg-[var(--ui-hairline)]", className)}
      {...rest}
    />
  );
}

export function MenuShortcut({
  keys,
  children,
  className,
  ref,
  ...rest
}: MenuShortcutProps) {
  const list = keys ?? (typeof children === "string" ? [children] : null);
  return (
    <span
      ref={ref}
      data-slot="menu-shortcut"
      className={cn(
        "ml-auto inline-flex items-center gap-0.5 pl-4 font-mono text-[11px] text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {list ? (
        list.map((k, idx) => (
          <kbd
            key={`${k}-${idx}`}
            className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] border border-[var(--ui-hairline-strong)] bg-[var(--ui-track)] px-1 font-mono text-[10px] font-medium leading-none text-[var(--ui-fg-secondary)]"
          >
            {k}
          </kbd>
        ))
      ) : (
        children
      )}
    </span>
  );
}

function normalizeShortcutProp(
  shortcut?: string | string[]
): string[] | undefined {
  if (!shortcut) return undefined;
  return Array.isArray(shortcut) ? shortcut : [shortcut];
}

export function MenuItem({
  disabled = false,
  destructive = false,
  icon,
  shortcut,
  closeOnSelect = true,
  onSelect,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerEnter,
  ref,
  ...rest
}: MenuItemProps) {
  const rootCtx = useMenuRootShared("MenuItem");
  const levelCtx = useContext(MenuLevelContext);
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const triggerSelect = () => {
    if (disabled) return;
    let defaultPrevented = false;
    onSelect?.({
      preventDefault: () => {
        defaultPrevented = true;
      },
    });
    if (!defaultPrevented && closeOnSelect) {
      rootCtx.closeAll();
      rootCtx.triggerRef.current?.focus({ preventScroll: true });
    }
  };

  const shortcutKeys = normalizeShortcutProp(shortcut);

  return (
    <div
      ref={mergedRef}
      role="menuitem"
      tabIndex={disabled ? undefined : -1}
      aria-disabled={disabled || undefined}
      data-slot="menu-item"
      data-destructive={destructive ? "true" : undefined}
      data-disabled={disabled ? "" : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (!disabled && itemRef.current) {
          levelCtx?.notifyItemPointerEnter(
            itemRef.current,
            e.clientX,
            e.clientY
          );
        }
      }}
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          triggerSelect();
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
          triggerSelect();
        }
      }}
      className={cn(
        "relative flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        disabled
          ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : destructive
          ? cn(
              "text-[var(--ui-fg-secondary)]",
              "hover:bg-[var(--ui-danger-tint)] hover:text-[var(--ui-status-danger)]",
              "focus:bg-[var(--ui-danger-tint)] focus:text-[var(--ui-status-danger)]"
            )
          : rootCtx.variant === "accent"
          ? cn(
              "text-[var(--ui-fg-secondary)]",
              "hover:bg-[var(--ui-accent-tint)] hover:text-[var(--ui-fg)]",
              "focus:bg-[var(--ui-accent-tint)] focus:text-[var(--ui-fg)]"
            )
          : cn(
              "text-[var(--ui-fg-secondary)]",
              "hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]",
              "focus:bg-[var(--ui-tile)] focus:text-[var(--ui-fg)]"
            ),
        className
      )}
      {...rest}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="flex h-4 w-4 shrink-0 items-center justify-center opacity-75"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcutKeys ? <MenuShortcut keys={shortcutKeys} /> : null}
    </div>
  );
}

export function MenuCheckboxItem({
  checked = false,
  onCheckedChange,
  disabled = false,
  shortcut,
  closeOnSelect = false,
  onSelect,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerEnter,
  ref,
  ...rest
}: MenuCheckboxItemProps) {
  const rootCtx = useMenuRootShared("MenuCheckboxItem");
  const levelCtx = useContext(MenuLevelContext);
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const toggle = () => {
    if (disabled) return;
    let defaultPrevented = false;
    onSelect?.({
      preventDefault: () => {
        defaultPrevented = true;
      },
    });
    if (!defaultPrevented) {
      onCheckedChange?.(!checked);
      if (closeOnSelect) {
        rootCtx.closeAll();
      }
    }
  };

  const shortcutKeys = normalizeShortcutProp(shortcut);

  return (
    <div
      ref={mergedRef}
      role="menuitemcheckbox"
      tabIndex={disabled ? undefined : -1}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      data-slot="menu-checkbox-item"
      data-checked={checked ? "true" : undefined}
      data-disabled={disabled ? "" : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (!disabled && itemRef.current) {
          levelCtx?.notifyItemPointerEnter(
            itemRef.current,
            e.clientX,
            e.clientY
          );
        }
      }}
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) toggle();
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
          toggle();
        }
      }}
      className={cn(
        "relative flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        disabled
          ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : rootCtx.variant === "accent"
          ? "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-accent-tint)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-accent-tint)] focus:text-[var(--ui-fg)]"
          : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-tile)] focus:text-[var(--ui-fg)]",
        className
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors",
          checked
            ? rootCtx.variant === "accent"
              ? "border-[var(--ui-accent-active)] bg-[var(--ui-accent-active)] text-[var(--ui-accent-fg)]"
              : "border-[var(--ui-cta-bg)] bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)]"
            : "border-[var(--ui-hairline-strong)] bg-transparent text-transparent"
        )}
      >
        <Check className="h-3 w-3" strokeWidth={2.2} />
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcutKeys ? <MenuShortcut keys={shortcutKeys} /> : null}
    </div>
  );
}

export function MenuRadioGroup({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  className,
  children,
  ref,
  ...rest
}: MenuRadioGroupProps) {
  const [value, setValue] = useControllableState<string>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const ctx = useMemo<MenuRadioGroupContextValue>(
    () => ({ value, onValueChange: setValue }),
    [setValue, value]
  );

  return (
    <MenuRadioGroupContext.Provider value={ctx}>
      <div
        ref={ref}
        role="group"
        data-slot="menu-radio-group"
        className={cn("flex flex-col gap-0.5", className)}
        {...rest}
      >
        {children}
      </div>
    </MenuRadioGroupContext.Provider>
  );
}

export function MenuRadioItem({
  value,
  disabled = false,
  shortcut,
  closeOnSelect = false,
  onSelect,
  className,
  children,
  onClick,
  onKeyDown,
  onPointerEnter,
  ref,
  ...rest
}: MenuRadioItemProps) {
  const rootCtx = useMenuRootShared("MenuRadioItem");
  const levelCtx = useContext(MenuLevelContext);
  const radioCtx = useContext(MenuRadioGroupContext);
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const checked = radioCtx?.value === value;

  const choose = () => {
    if (disabled) return;
    let defaultPrevented = false;
    onSelect?.({
      preventDefault: () => {
        defaultPrevented = true;
      },
    });
    if (!defaultPrevented) {
      radioCtx?.onValueChange(value);
      if (closeOnSelect) {
        rootCtx.closeAll();
      }
    }
  };

  const shortcutKeys = normalizeShortcutProp(shortcut);

  return (
    <div
      ref={mergedRef}
      role="menuitemradio"
      tabIndex={disabled ? undefined : -1}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      data-slot="menu-radio-item"
      data-checked={checked ? "true" : undefined}
      data-disabled={disabled ? "" : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (!disabled && itemRef.current) {
          levelCtx?.notifyItemPointerEnter(
            itemRef.current,
            e.clientX,
            e.clientY
          );
        }
      }}
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) choose();
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
          choose();
        }
      }}
      className={cn(
        "relative flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        disabled
          ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : rootCtx.variant === "accent"
          ? "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-accent-tint)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-accent-tint)] focus:text-[var(--ui-fg)]"
          : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-tile)] focus:text-[var(--ui-fg)]",
        className
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
          checked
            ? rootCtx.variant === "accent"
              ? "border-[var(--ui-accent-active)]"
              : "border-[var(--ui-fg)]"
            : "border-[var(--ui-hairline-strong)]"
        )}
      >
        {checked ? (
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              rootCtx.variant === "accent"
                ? "bg-[var(--ui-accent-active)]"
                : "bg-[var(--ui-fg)]"
            )}
          />
        ) : null}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcutKeys ? <MenuShortcut keys={shortcutKeys} /> : null}
    </div>
  );
}

export function MenuSub({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: MenuSubProps) {
  const subId = useId();
  const levelCtx = useContext(MenuLevelContext);
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const focusFirstSubItemRef = useRef(false);

  const isControlled = openProp !== undefined;
  const open = isControlled
    ? Boolean(openProp)
    : levelCtx
    ? levelCtx.openSubId === subId
    : defaultOpen;

  const setOpen = useCallback(
    (next: boolean) => {
      onOpenChange?.(next);
      if (levelCtx) {
        levelCtx.setOpenSubId(next ? subId : null);
      }
    },
    [levelCtx, onOpenChange, subId]
  );

  const subCtx = useMemo<MenuSubContextValue>(
    () => ({
      subId,
      open,
      setOpen,
      triggerRef,
      focusFirstSubItemRef,
    }),
    [open, setOpen, subId]
  );

  return (
    <MenuSubContext.Provider value={subCtx}>
      {children}
    </MenuSubContext.Provider>
  );
}

export function MenuSubTrigger({
  disabled = false,
  icon,
  className,
  children,
  onPointerEnter,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: MenuSubTriggerProps) {
  const rootCtx = useMenuRootShared("MenuSubTrigger");
  const levelCtx = useContext(MenuLevelContext);
  const subCtx = useContext(MenuSubContext);
  if (!subCtx) {
    throw new Error("SubTrigger must be used inside Sub.");
  }

  const mergedRef = useMergedRefs(subCtx.triggerRef, ref);

  return (
    <div
      ref={mergedRef}
      role="menuitem"
      tabIndex={disabled ? undefined : -1}
      aria-haspopup="menu"
      aria-expanded={subCtx.open}
      aria-disabled={disabled || undefined}
      data-slot="menu-sub-trigger"
      data-state={subCtx.open ? "open" : "closed"}
      data-disabled={disabled ? "" : undefined}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (!disabled && subCtx.triggerRef.current) {
          subCtx.focusFirstSubItemRef.current = false;
          levelCtx?.notifyItemPointerEnter(
            subCtx.triggerRef.current,
            e.clientX,
            e.clientY,
            subCtx.subId
          );
        }
      }}
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (!disabled && !e.defaultPrevented) {
          subCtx.focusFirstSubItemRef.current = false;
          if (subCtx.triggerRef.current && levelCtx) {
            levelCtx.activeSubTriggerRectRef.current =
              subCtx.triggerRef.current.getBoundingClientRect();
          }
          subCtx.setOpen(true);
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (disabled || e.defaultPrevented) return;
        if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          subCtx.focusFirstSubItemRef.current = true;
          if (subCtx.triggerRef.current && levelCtx) {
            levelCtx.activeSubTriggerRectRef.current =
              subCtx.triggerRef.current.getBoundingClientRect();
          }
          subCtx.setOpen(true);
        }
      }}
      className={cn(
        "relative flex cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] font-medium outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        disabled
          ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : subCtx.open
          ? rootCtx.variant === "accent"
            ? "bg-[var(--ui-accent-tint)] text-[var(--ui-fg)]"
            : "bg-[var(--ui-tile)] text-[var(--ui-fg)]"
          : rootCtx.variant === "accent"
          ? "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-accent-tint)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-accent-tint)] focus:text-[var(--ui-fg)]"
          : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] focus:bg-[var(--ui-tile)] focus:text-[var(--ui-fg)]",
        className
      )}
      {...rest}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="flex h-4 w-4 shrink-0 items-center justify-center opacity-75"
        >
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ChevronRight
        aria-hidden="true"
        className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--ui-fg-muted)]"
        strokeWidth={1.6}
      />
    </div>
  );
}

export function MenuSubContent({
  className,
  style,
  children,
  ref,
  ...rest
}: MenuSubContentProps) {
  const levelCtx = useContext(MenuLevelContext);
  const subCtx = useContext(MenuSubContext);
  if (!subCtx) {
    throw new Error("SubContent must be used inside Sub.");
  }

  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const subRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(subRef, ref);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    flippedX: boolean;
    ready: boolean;
  }>({ top: 0, left: 0, flippedX: false, ready: false });

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateSubPosition = useCallback(() => {
    const triggerEl = subCtx.triggerRef.current;
    const contentEl = subRef.current;
    if (!triggerEl || !contentEl) return;

    const tr = triggerEl.getBoundingClientRect();
    const cr = contentEl.getBoundingClientRect();
    const clamped = clampPointToViewport(
      tr.right + 4,
      tr.top - 6,
      cr.width,
      cr.height,
      12
    );

    let left = clamped.left;
    let flippedX = clamped.flippedX;
    if (clamped.flippedX) {
      const altLeft = tr.left - cr.width - 4;
      if (altLeft >= 12) {
        left = altLeft;
        flippedX = true;
      }
    }

    if (levelCtx) {
      levelCtx.activeSubTriggerRectRef.current = tr;
      levelCtx.activeSubContentRectRef.current = {
        left,
        top: clamped.top,
        right: left + cr.width,
        bottom: clamped.top + cr.height,
        width: cr.width,
        height: cr.height,
      };
    }

    setCoords({ top: clamped.top, left, flippedX, ready: true });
  }, [levelCtx, subCtx.triggerRef]);

  useLayoutEffect(() => {
    if (!subCtx.open) {
      if (levelCtx && levelCtx.openSubId !== subCtx.subId) {
        levelCtx.activeSubContentRectRef.current = null;
      }
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    updateSubPosition();
    const raf = window.requestAnimationFrame(updateSubPosition);
    return () => window.cancelAnimationFrame(raf);
  }, [levelCtx, subCtx.open, subCtx.subId, updateSubPosition]);

  useEffect(() => {
    if (!subCtx.open) return;

    const handleReposition = () => updateSubPosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && subRef.current) {
      observer = new ResizeObserver(handleReposition);
      observer.observe(subRef.current);
    }

    if (subCtx.focusFirstSubItemRef.current) {
      window.requestAnimationFrame(() => {
        const items = getScopedMenuItems(
          subRef.current?.querySelector<HTMLElement>("[data-menu-level]") ??
            null
        );
        if (items.length > 0) {
          items[0].focus({ preventScroll: true });
        }
      });
    }

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      observer?.disconnect();
    };
  }, [subCtx.focusFirstSubItemRef, subCtx.open, updateSubPosition]);

  if (!mounted) return null;

  const xOffset = coords.flippedX ? 4 : -4;

  return createPortal(
    <AnimatePresence>
      {subCtx.open ? (
        <motion.div
          ref={mergedRef}
          data-slot="menu-sub-content"
          onPointerEnter={() => levelCtx?.cancelAimGrace()}
          style={{
            position: "fixed",
            top: coords.top,
            left: coords.left,
            visibility: coords.ready ? "visible" : "hidden",
            ...style,
          }}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, x: xOffset, scale: 0.97 }
          }
          animate={{
            opacity: 1,
            x: 0,
            scale: 1,
            transition: { duration: 0.14, ease: UI_EASE },
          }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: UI_TRANSITION.fastExit }
              : {
                  opacity: 0,
                  x: xOffset,
                  scale: 0.97,
                  transition: UI_TRANSITION.fastExit,
                }
          }
          className={cn(
            "ui-overlay-surface z-[calc(var(--ui-z-popover)+2)] rounded-[18px]",
            className
          )}
        >
          <MenuSurfacePanel
            closeSubFromParent={() => {
              subCtx.setOpen(false);
              subCtx.triggerRef.current?.focus({ preventScroll: true });
            }}
            {...rest}
          >
            {children}
          </MenuSurfacePanel>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export const DropdownMenu = {
  Root: DropdownMenuRoot,
  Trigger: DropdownMenuTrigger,
  Content: DropdownMenuContent,
  Group: MenuGroup,
  Label: MenuLabel,
  Item: MenuItem,
  CheckboxItem: MenuCheckboxItem,
  RadioGroup: MenuRadioGroup,
  RadioItem: MenuRadioItem,
  Separator: MenuSeparator,
  Shortcut: MenuShortcut,
  Sub: MenuSub,
  SubTrigger: MenuSubTrigger,
  SubContent: MenuSubContent,
};
