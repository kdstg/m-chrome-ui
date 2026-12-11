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
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { clampPointToViewport, type Point } from "@/lib/geometry";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuRootSharedContext,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuSurfacePanel,
  useMenuRootShared,
  type MenuCheckboxItemProps,
  type MenuGroupProps,
  type MenuItemProps,
  type MenuLabelProps,
  type MenuRadioGroupProps,
  type MenuRadioItemProps,
  type MenuRootSharedContextValue,
  type MenuSeparatorProps,
  type MenuShortcutProps,
  type MenuSubContentProps,
  type MenuSubProps,
  type MenuSubTriggerProps,
  type MenuVariant,
} from "./dropdown-menu";

export interface ContextMenuRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  variant?: MenuVariant;
  children?: React.ReactNode;
}

export interface ContextMenuTriggerProps extends React.ComponentProps<"div"> {}
export interface ContextMenuContentProps extends React.ComponentProps<"div"> {}

export type ContextMenuGroupProps = MenuGroupProps;
export type ContextMenuLabelProps = MenuLabelProps;
export type ContextMenuSeparatorProps = MenuSeparatorProps;
export type ContextMenuShortcutProps = MenuShortcutProps;
export type ContextMenuItemProps = MenuItemProps;
export type ContextMenuCheckboxItemProps = MenuCheckboxItemProps;
export type ContextMenuRadioGroupProps = MenuRadioGroupProps;
export type ContextMenuRadioItemProps = MenuRadioItemProps;
export type ContextMenuSubProps = MenuSubProps;
export type ContextMenuSubTriggerProps = MenuSubTriggerProps;
export type ContextMenuSubContentProps = MenuSubContentProps;

interface ContextOnlyContextValue {
  anchorPoint: Point;
  setAnchorPoint: (pt: Point) => void;
  areaRef: React.MutableRefObject<HTMLDivElement | null>;
}

const ContextOnlyContext = createContext<ContextOnlyContextValue | null>(null);

export function ContextMenuRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  variant = "default",
  children,
}: ContextMenuRootProps) {
  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const contentId = useId();
  const areaRef = useRef<HTMLDivElement | null>(null);
  const triggerElRef = useRef<HTMLElement | null>(null);
  const lastPointerRef = useRef<Point | null>(null);
  const contentElsRef = useRef<Set<HTMLElement>>(new Set());
  const [anchorPoint, setAnchorPoint] = useState<Point>({ x: 0, y: 0 });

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

  const contextOnly = useMemo<ContextOnlyContextValue>(
    () => ({ anchorPoint, setAnchorPoint, areaRef }),
    [anchorPoint]
  );

  return (
    <MenuRootSharedContext.Provider value={sharedCtx}>
      <ContextOnlyContext.Provider value={contextOnly}>
        {children}
      </ContextOnlyContext.Provider>
    </MenuRootSharedContext.Provider>
  );
}

export function ContextMenuTrigger({
  className,
  children,
  onContextMenu,
  onKeyDown,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  ref,
  ...rest
}: ContextMenuTriggerProps) {
  const rootCtx = useMenuRootShared("ContextMenu.Trigger");
  const ctxOnly = useContext(ContextOnlyContext);
  if (!ctxOnly) {
    throw new Error("ContextMenu.Trigger must be used within ContextMenu.Root.");
  }

  const mergedRef = useMergedRefs(
    ctxOnly.areaRef,
    rootCtx.triggerRef as React.MutableRefObject<HTMLDivElement | null>,
    ref
  );

  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const openAt = (x: number, y: number) => {
    ctxOnly.setAnchorPoint({ x, y });
    rootCtx.setOpen(true);
  };

  return (
    <div
      ref={mergedRef}
      tabIndex={0}
      data-slot="context-menu-trigger"
      data-state={rootCtx.open ? "open" : "closed"}
      onContextMenu={(e) => {
        onContextMenu?.(e);
        if (e.defaultPrevented) return;
        e.preventDefault();
        openAt(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          const rect = ctxOnly.areaRef.current?.getBoundingClientRect();
          if (rect) {
            openAt(rect.left + rect.width / 2, rect.top + rect.height / 2);
          }
        }
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.pointerType !== "mouse") {
          const x = e.clientX;
          const y = e.clientY;
          if (longPressTimerRef.current !== null) {
            window.clearTimeout(longPressTimerRef.current);
          }
          longPressTimerRef.current = window.setTimeout(() => {
            openAt(x, y);
          }, 520);
        }
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        if (longPressTimerRef.current !== null) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        if (longPressTimerRef.current !== null) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      }}
      className={cn(
        "outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function ContextMenuContent({
  className,
  style,
  children,
  ref,
  ...rest
}: ContextMenuContentProps) {
  const rootCtx = useMenuRootShared("ContextMenu.Content");
  const ctxOnly = useContext(ContextOnlyContext);
  if (!ctxOnly) {
    throw new Error("ContextMenu.Content must be used within ContextMenu.Root.");
  }

  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(contentRef, ref);
  const [coords, setCoords] = useState<{
    left: number;
    top: number;
    flippedX: boolean;
    flippedY: boolean;
    ready: boolean;
  }>({ left: 0, top: 0, flippedX: false, flippedY: false, ready: false });

  useEffect(() => {
    setMounted(true);
  }, []);

  const updateCoords = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clamped = clampPointToViewport(
      ctxOnly.anchorPoint.x,
      ctxOnly.anchorPoint.y,
      rect.width,
      rect.height,
      12
    );
    setCoords({ ...clamped, ready: true });
  }, [ctxOnly.anchorPoint.x, ctxOnly.anchorPoint.y]);

  useLayoutEffect(() => {
    if (!rootCtx.open) {
      setCoords((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }

    updateCoords();
    const raf = window.requestAnimationFrame(updateCoords);
    return () => window.cancelAnimationFrame(raf);
  }, [rootCtx.open, updateCoords]);

  useEffect(() => {
    if (!rootCtx.open) return;

    const handleReposition = () => updateCoords();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && contentRef.current) {
      observer = new ResizeObserver(handleReposition);
      observer.observe(contentRef.current);
    }

    window.requestAnimationFrame(() => {
      contentRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      observer?.disconnect();
    };
  }, [rootCtx.open, updateCoords]);

  if (!mounted) return null;

  const yOffset = coords.flippedY ? 4 : -4;

  return createPortal(
    <AnimatePresence>
      {rootCtx.open ? (
        <motion.div
          ref={mergedRef}
          id={rootCtx.contentId}
          data-slot="context-menu-content"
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
              : { opacity: 0, y: yOffset, scale: 0.96 }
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
                  scale: 0.96,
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
              ctxOnly.areaRef.current?.focus({ preventScroll: true })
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

export const ContextMenu = {
  Root: ContextMenuRoot,
  Trigger: ContextMenuTrigger,
  Content: ContextMenuContent,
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
