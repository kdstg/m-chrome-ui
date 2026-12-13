"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { cn } from "@/lib/cn";
import { UI_EASE, UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useBodyScrollLock, useFocusTrap } from "@/hooks/use-focus-trap";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type DrawerSide = "adaptive" | "right" | "left" | "bottom" | "top";
export type ResolvedDrawerSide = "right" | "left" | "bottom" | "top";
export type DrawerVariant = "default" | "accent";

export interface DrawerRootProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: DrawerSide;
  forceSide?: ResolvedDrawerSide;
  dismissible?: boolean;
  snapPoints?: number[];
  activeSnapPoint?: number;
  defaultSnapPoint?: number;
  onSnapPointChange?: (snap: number) => void;
  nested?: boolean;
  variant?: DrawerVariant;
  children?: React.ReactNode;
}

export interface DrawerTriggerProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

export interface DrawerPortalProps {
  children?: React.ReactNode;
}

export interface DrawerOverlayProps extends React.ComponentProps<"div"> {}

export interface DrawerContentProps extends React.ComponentProps<"div"> {
  showClose?: boolean;
}

export interface DrawerHandleProps extends React.ComponentProps<"div"> {}
export interface DrawerHeaderProps extends React.ComponentProps<"div"> {}
export interface DrawerTitleProps extends React.ComponentProps<"h2"> {}
export interface DrawerDescriptionProps extends React.ComponentProps<"p"> {}
export interface DrawerBodyProps extends React.ComponentProps<"div"> {}
export interface DrawerFooterProps extends React.ComponentProps<"div"> {}

export interface DrawerCloseProps extends React.ComponentProps<"button"> {
  asChild?: boolean;
}

interface DrawerContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  resolvedSide: ResolvedDrawerSide;
  dismissible: boolean;
  snapPoints?: number[];
  activeSnapPoint?: number;
  setActiveSnapPoint: (snap: number) => void;
  maxSnap: number;
  variant: DrawerVariant;
  nestedDepth: number;
  registerChildOpen: (delta: 1 | -1) => void;
  titleId: string;
  descriptionId: string;
  triggerRef: React.MutableRefObject<HTMLElement | null>;
  panelRef: React.MutableRefObject<HTMLDivElement | null>;
  beginDragFromHandle: (e: React.PointerEvent<HTMLElement>) => void;
  inPortal: boolean;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);
const DrawerParentContext = createContext<{
  registerChildOpen: (delta: 1 | -1) => void;
} | null>(null);
const DrawerPortalFlagContext = createContext(false);

function useDrawerContext(name: string): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error(`${name} must be used within <Drawer.Root>.`);
  }
  return ctx;
}

const SPRING_PHYSICS = {
  type: "spring" as const,
  stiffness: 420,
  damping: 38,
  mass: 0.85,
};

export function DrawerRoot({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side = "adaptive",
  forceSide,
  dismissible = true,
  snapPoints: rawSnapPoints,
  activeSnapPoint: activeSnapProp,
  defaultSnapPoint,
  onSnapPointChange,
  nested = false,
  variant = "default",
  children,
}: DrawerRootProps) {
  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 768px)");
    setIsDesktop(mq.matches);
    const handler = (ev: MediaQueryListEvent) => setIsDesktop(ev.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  const resolvedSide: ResolvedDrawerSide = forceSide
    ? forceSide
    : side === "adaptive"
    ? isDesktop
      ? "right"
      : "bottom"
    : side;

  const snapPoints = useMemo(() => {
    if (!rawSnapPoints || rawSnapPoints.length === 0) return undefined;
    return [...rawSnapPoints].sort((a, b) => a - b);
  }, [rawSnapPoints]);

  const maxSnap = snapPoints ? snapPoints[snapPoints.length - 1] : 1;

  const [activeSnapPoint, setActiveSnapPoint] = useControllableState<number>({
    prop: activeSnapProp,
    defaultProp: defaultSnapPoint ?? snapPoints?.[0] ?? 1,
    onChange: onSnapPointChange,
  });

  const parentCtx = useContext(DrawerParentContext);
  const [nestedDepth, setNestedDepth] = useState(0);

  const registerChildOpen = useCallback((delta: 1 | -1) => {
    setNestedDepth((d) => Math.max(0, d + delta));
  }, []);

  useEffect(() => {
    if (!nested || !parentCtx || !open) return;
    parentCtx.registerChildOpen(1);
    return () => parentCtx.registerChildOpen(-1);
  }, [nested, open, parentCtx]);

  const titleId = useId();
  const descriptionId = useId();
  const triggerRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const beginDragRef = useRef<(e: React.PointerEvent<HTMLElement>) => void>(
    () => {}
  );

  // Reset active snap point on re-open when uncontrolled
  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (
      open &&
      !prevOpenRef.current &&
      snapPoints &&
      activeSnapProp === undefined
    ) {
      setActiveSnapPoint(defaultSnapPoint ?? snapPoints[0]);
    }
    prevOpenRef.current = open;
  }, [activeSnapProp, defaultSnapPoint, open, setActiveSnapPoint, snapPoints]);

  const beginDragFromHandle = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      beginDragRef.current(e);
    },
    []
  );

  const ctxValue = useMemo<DrawerContextValue>(
    () => ({
      open,
      setOpen,
      resolvedSide,
      dismissible,
      snapPoints,
      activeSnapPoint,
      setActiveSnapPoint,
      maxSnap,
      variant,
      nestedDepth,
      registerChildOpen,
      titleId,
      descriptionId,
      triggerRef,
      panelRef,
      beginDragFromHandle,
      inPortal: false,
    }),
    [
      activeSnapPoint,
      beginDragFromHandle,
      descriptionId,
      dismissible,
      maxSnap,
      nestedDepth,
      open,
      registerChildOpen,
      resolvedSide,
      setActiveSnapPoint,
      setOpen,
      snapPoints,
      titleId,
      variant,
    ]
  );

  const parentProvide = useMemo(
    () => ({ registerChildOpen }),
    [registerChildOpen]
  );

  // Attach beginDragRef binding through a clean context property
  (ctxValue as DrawerContextValue & { _bindDrag?: typeof beginDragRef })._bindDrag =
    beginDragRef;

  return (
    <DrawerParentContext.Provider value={parentProvide}>
      <DrawerContext.Provider value={ctxValue}>
        {children}
      </DrawerContext.Provider>
    </DrawerParentContext.Provider>
  );
}

export function DrawerTrigger({
  asChild = false,
  className,
  children,
  onClick,
  ref,
  ...rest
}: DrawerTriggerProps) {
  const ctx = useDrawerContext("Drawer.Trigger");
  const mergedRef = useMergedRefs(
    ctx.triggerRef as React.MutableRefObject<HTMLButtonElement | null>,
    ref
  );

  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    return React.cloneElement(children, {
      ref: mergedRef,
      "aria-haspopup": "dialog",
      "aria-expanded": ctx.open,
      "data-slot": "drawer-trigger",
      "data-state": ctx.open ? "open" : "closed",
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        (children.props.onClick as ((ev: React.MouseEvent<HTMLButtonElement>) => void) | undefined)?.(e);
        if (!e.defaultPrevented) {
          ctx.setOpen(true);
        }
      },
    });
  }

  return (
    <button
      ref={mergedRef}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      data-slot="drawer-trigger"
      data-state={ctx.open ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          ctx.setOpen(true);
        }
      }}
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] px-4 text-[14px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)]",
        "border border-transparent transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
        "hover:bg-[var(--ui-tab-active)] focus-visible:border-[var(--ui-focus-ring)] focus-visible:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function DrawerPortal({ children }: DrawerPortalProps) {
  const ctx = useDrawerContext("Drawer.Portal");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useBodyScrollLock(ctx.open);

  if (!mounted) return null;

  return createPortal(
    <DrawerPortalFlagContext.Provider value={true}>
      <AnimatePresence>{ctx.open ? children : null}</AnimatePresence>
    </DrawerPortalFlagContext.Provider>,
    document.body
  );
}

export function DrawerOverlay({
  className,
  onPointerDown,
  ...rest
}: DrawerOverlayProps) {
  const ctx = useDrawerContext("Drawer.Overlay");

  return (
    <motion.div
      data-slot="drawer-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
      exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented && e.target === e.currentTarget && ctx.dismissible) {
          ctx.setOpen(false);
        }
      }}
      className={cn(
        "fixed inset-0 z-[var(--ui-z-drawer)] bg-[var(--ui-scrim)] backdrop-blur-[4px]",
        className
      )}
      {...(rest as Record<string, unknown>)}
    />
  );
}

function computeSnapRestOffset(
  snapPoints: number[] | undefined,
  activeSnap: number | undefined,
  side: ResolvedDrawerSide,
  viewportHeight: number
): number {
  if (side !== "bottom" || !snapPoints || snapPoints.length === 0) {
    return 0;
  }
  const maxSnap = snapPoints[snapPoints.length - 1];
  const currentSnap = activeSnap ?? snapPoints[0];
  return Math.max(0, (maxSnap - currentSnap) * viewportHeight);
}

function DrawerContentInner({
  showClose = true,
  className,
  style,
  children,
  onKeyDown,
  ref,
  ...rest
}: DrawerContentProps) {
  const ctx = useDrawerContext("Drawer.Content");
  const shouldReduceMotion = useReducedMotion();
  const localRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(ctx.panelRef, localRef, ref);

  const side = ctx.resolvedSide;
  const isHorizontal = side === "left" || side === "right";
  const isTopDrawer = ctx.nestedDepth === 0;

  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  const getVh = () =>
    typeof window !== "undefined" ? window.innerHeight : 800;

  // Animate rest offset smoothly whenever snap point changes
  useEffect(() => {
    if (!ctx.open) return;
    if (side === "bottom" && ctx.snapPoints) {
      const targetY = computeSnapRestOffset(
        ctx.snapPoints,
        ctx.activeSnapPoint,
        side,
        getVh()
      );
      if (shouldReduceMotion) {
        dragY.set(targetY);
      } else {
        const ctrl = animate(dragY, targetY, SPRING_PHYSICS);
        return () => ctrl.stop();
      }
    } else {
      dragX.set(0);
      dragY.set(0);
    }
  }, [ctx.activeSnapPoint, ctx.open, ctx.snapPoints, dragX, dragY, shouldReduceMotion, side]);

  const handleDragStart = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (!ctx.dismissible && !(side === "bottom" && ctx.snapPoints)) return;

      e.preventDefault();
      const targetEl = e.currentTarget;
      try {
        targetEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic pointer capture failure
      }

      const startX = e.clientX;
      const startY = e.clientY;
      const startDragX = dragX.get();
      const startDragY = dragY.get();

      const samples: Array<{ t: number; v: number }> = [
        { t: performance.now(), v: isHorizontal ? startX : startY },
      ];

      const onMove = (ev: PointerEvent) => {
        const now = performance.now();
        const curAxis = isHorizontal ? ev.clientX : ev.clientY;
        samples.push({ t: now, v: curAxis });
        while (samples.length > 2 && now - samples[0].t > 110) {
          samples.shift();
        }

        if (side === "right") {
          const delta = ev.clientX - startX + startDragX;
          dragX.set(delta < 0 ? delta * 0.18 : delta);
        } else if (side === "left") {
          const delta = ev.clientX - startX + startDragX;
          dragX.set(delta > 0 ? delta * 0.18 : delta);
        } else if (side === "bottom") {
          const delta = ev.clientY - startY + startDragY;
          dragY.set(delta < 0 ? delta * 0.18 : delta);
        } else if (side === "top") {
          const delta = ev.clientY - startY + startDragY;
          dragY.set(delta > 0 ? delta * 0.18 : delta);
        }
      };

      const finish = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", finish);
        window.removeEventListener("pointercancel", finish);

        let velocity = 0;
        if (samples.length >= 2) {
          const first = samples[0];
          const last = samples[samples.length - 1];
          const dt = Math.max(1, last.t - first.t) / 1000;
          velocity = (last.v - first.v) / dt;
        }

        const panelRect = localRef.current?.getBoundingClientRect();
        const vh = getVh();

        if (side === "bottom" && ctx.snapPoints && ctx.snapPoints.length > 0) {
          const currentY = dragY.get();
          const maxSnap = ctx.snapPoints[ctx.snapPoints.length - 1];
          const minSnap = ctx.snapPoints[0];
          const lowestRestY = (maxSnap - minSnap) * vh;

          if (
            ctx.dismissible &&
            ((velocity > 550 && currentY > lowestRestY - 24) ||
              currentY > lowestRestY + 120)
          ) {
            ctx.setOpen(false);
            return;
          }

          const projectedY = currentY + velocity * 0.12;
          let bestSnap = ctx.snapPoints[0];
          let bestDist = Infinity;
          for (const snap of ctx.snapPoints) {
            const rest = (maxSnap - snap) * vh;
            const dist = Math.abs(projectedY - rest);
            if (dist < bestDist) {
              bestDist = dist;
              bestSnap = snap;
            }
          }

          ctx.setActiveSnapPoint(bestSnap);
          const targetRest = (maxSnap - bestSnap) * vh;
          void animate(dragY, targetRest, SPRING_PHYSICS);
          return;
        }

        if (side === "right") {
          const offset = dragX.get();
          const width = panelRect?.width ?? 400;
          if (ctx.dismissible && (offset > width * 0.32 || velocity > 550)) {
            ctx.setOpen(false);
            return;
          }
          void animate(dragX, 0, SPRING_PHYSICS);
        } else if (side === "left") {
          const offset = dragX.get();
          const width = panelRect?.width ?? 400;
          if (ctx.dismissible && (offset < -width * 0.32 || velocity < -550)) {
            ctx.setOpen(false);
            return;
          }
          void animate(dragX, 0, SPRING_PHYSICS);
        } else if (side === "bottom") {
          const offset = dragY.get();
          const height = panelRect?.height ?? 360;
          if (ctx.dismissible && (offset > height * 0.32 || velocity > 550)) {
            ctx.setOpen(false);
            return;
          }
          void animate(dragY, 0, SPRING_PHYSICS);
        } else if (side === "top") {
          const offset = dragY.get();
          const height = panelRect?.height ?? 320;
          if (ctx.dismissible && (offset < -height * 0.32 || velocity < -550)) {
            ctx.setOpen(false);
            return;
          }
          void animate(dragY, 0, SPRING_PHYSICS);
        }
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", finish);
      window.addEventListener("pointercancel", finish);
    },
    [ctx, dragX, dragY, isHorizontal, side]
  );

  // Bind handle callback cleanly
  const bindSlot = (
    ctx as DrawerContextValue & {
      _bindDrag?: React.MutableRefObject<(e: React.PointerEvent<HTMLElement>) => void>;
    }
  )._bindDrag;
  if (bindSlot) {
    bindSlot.current = handleDragStart;
  }

  useFocusTrap(localRef, {
    active: ctx.open && isTopDrawer,
    returnFocus: true,
  });

  const initialRestY =
    side === "bottom" && ctx.snapPoints
      ? computeSnapRestOffset(ctx.snapPoints, ctx.activeSnapPoint, side, getVh())
      : 0;

  const initialPos = shouldReduceMotion
    ? { opacity: 0 }
    : side === "right"
    ? { x: "100%", opacity: 0.9 }
    : side === "left"
    ? { x: "-100%", opacity: 0.9 }
    : side === "top"
    ? { y: "-100%", opacity: 0.9 }
    : { y: "100%", opacity: 0.9 };

  const exitPos = shouldReduceMotion
    ? { opacity: 0, transition: UI_TRANSITION.overlayExit }
    : side === "right"
    ? { x: "100%", opacity: 0.9, transition: UI_TRANSITION.overlayExit }
    : side === "left"
    ? { x: "-100%", opacity: 0.9, transition: UI_TRANSITION.overlayExit }
    : side === "top"
    ? { y: "-100%", opacity: 0.9, transition: UI_TRANSITION.overlayExit }
    : { y: "100%", opacity: 0.9, transition: UI_TRANSITION.overlayExit };

  const recessScale =
    ctx.nestedDepth > 0 ? Math.max(0.94, 1 - ctx.nestedDepth * 0.03) : 1;
  const recessX =
    ctx.nestedDepth > 0 && side === "right"
      ? -16 * ctx.nestedDepth
      : ctx.nestedDepth > 0 && side === "left"
      ? 16 * ctx.nestedDepth
      : 0;
  const recessY =
    ctx.nestedDepth > 0 && side === "bottom" ? 12 * ctx.nestedDepth : 0;

  const sideClass =
    side === "right"
      ? "inset-y-3 right-3 w-[calc(100vw-24px)] max-w-[440px] rounded-[var(--ui-radius-card)]"
      : side === "left"
      ? "inset-y-3 left-3 w-[calc(100vw-24px)] max-w-[440px] rounded-[var(--ui-radius-card)]"
      : side === "top"
      ? "inset-x-3 top-3 mx-auto max-h-[82vh] max-w-[640px] rounded-[var(--ui-radius-card)]"
      : "inset-x-0 bottom-0 mx-auto max-w-[640px] rounded-t-[24px] rounded-b-none border-b-0";

  const heightStyle: React.CSSProperties =
    side === "bottom" && ctx.snapPoints
      ? { height: `${Math.round(ctx.maxSnap * 100)}vh` }
      : side === "bottom"
      ? { maxHeight: "88vh" }
      : {};

  return (
    <motion.div
      ref={mergedRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={ctx.titleId}
      aria-describedby={ctx.descriptionId}
      data-slot="drawer-content"
      data-side={side}
      data-variant={ctx.variant}
      style={{
        ...(isHorizontal ? { x: dragX } : { y: dragY }),
        ...heightStyle,
        ...style,
      }}
      initial={initialPos}
      animate={{
        x: recessX,
        y: ctx.nestedDepth > 0 ? recessY : initialRestY,
        scale: recessScale,
        opacity: 1,
        transition: shouldReduceMotion
          ? UI_TRANSITION.fast
          : SPRING_PHYSICS,
      }}
      exit={exitPos}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented && e.key === "Escape" && isTopDrawer && ctx.dismissible) {
          e.preventDefault();
          e.stopPropagation();
          ctx.setOpen(false);
        }
      }}
      className={cn(
        "ui-overlay-surface fixed z-[var(--ui-z-drawer)] flex flex-col overflow-hidden outline-none",
        sideClass,
        className
      )}
      {...(rest as Record<string, unknown>)}
    >
      {showClose && side !== "bottom" ? (
        <button
          type="button"
          aria-label="Close drawer"
          onClick={() => ctx.setOpen(false)}
          className={cn(
            "absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors outline-none",
            "hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]",
            "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
          )}
        >
          <X className="h-4 w-4" strokeWidth={1.6} />
        </button>
      ) : null}
      {children}
    </motion.div>
  );
}

export function DrawerContent(props: DrawerContentProps) {
  const ctx = useDrawerContext("Drawer.Content");
  const insideExplicitPortal = useContext(DrawerPortalFlagContext);

  if (insideExplicitPortal) {
    return <DrawerContentInner {...props} />;
  }

  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerContentInner {...props} />
    </DrawerPortal>
  );
}

export function DrawerHandle({
  className,
  onPointerDown,
  ref,
  ...rest
}: DrawerHandleProps) {
  const ctx = useDrawerContext("Drawer.Handle");
  const isBottom = ctx.resolvedSide === "bottom";
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isDragging) return;
    const stop = () => setIsDragging(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [isDragging]);

  return (
    <div
      ref={ref}
      data-slot="drawer-handle"
      data-dragging={isDragging ? "true" : undefined}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) {
          setIsDragging(true);
          ctx.beginDragFromHandle(e);
        }
      }}
      className={cn(
        "group/handle flex w-full shrink-0 touch-none items-center justify-center pt-3 pb-2 select-none",
        isBottom ? "cursor-grab active:cursor-grabbing" : "cursor-grab active:cursor-grabbing",
        className
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-1.5 w-11 rounded-full transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          isDragging
            ? "bg-[var(--ui-accent)]"
            : "bg-[var(--ui-hairline-strong)] group-hover/handle:bg-[var(--ui-accent)]"
        )}
      />
    </div>
  );
}

export function DrawerHeader({
  className,
  children,
  onPointerDown,
  ref,
  ...rest
}: DrawerHeaderProps) {
  const ctx = useDrawerContext("Drawer.Header");
  return (
    <div
      ref={ref}
      data-slot="drawer-header"
      onPointerDown={(e) => {
        onPointerDown?.(e);
        const target = e.target as HTMLElement | null;
        if (target?.closest("button, input, a")) return;
        if (ctx.resolvedSide === "bottom" && !e.defaultPrevented) {
          ctx.beginDragFromHandle(e);
        }
      }}
      className={cn(
        "flex flex-col gap-1.5 border-b border-[var(--ui-hairline)] px-6 py-5 pr-12",
        ctx.resolvedSide === "bottom" && "touch-none",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function DrawerTitle({
  className,
  children,
  ref,
  ...rest
}: DrawerTitleProps) {
  const ctx = useDrawerContext("Drawer.Title");
  return (
    <h2
      ref={ref}
      id={ctx.titleId}
      data-slot="drawer-title"
      className={cn(
        "text-[20px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]",
        className
      )}
      {...rest}
    >
      {children}
    </h2>
  );
}

export function DrawerDescription({
  className,
  children,
  ref,
  ...rest
}: DrawerDescriptionProps) {
  const ctx = useDrawerContext("Drawer.Description");
  return (
    <p
      ref={ref}
      id={ctx.descriptionId}
      data-slot="drawer-description"
      className={cn(
        "text-[14px] leading-[1.5] text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {children}
    </p>
  );
}

export function DrawerBody({
  className,
  children,
  ref,
  ...rest
}: DrawerBodyProps) {
  return (
    <div
      ref={ref}
      data-slot="drawer-body"
      className={cn("flex-1 overflow-y-auto px-6 py-5", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function DrawerFooter({
  className,
  children,
  ref,
  ...rest
}: DrawerFooterProps) {
  return (
    <div
      ref={ref}
      data-slot="drawer-footer"
      className={cn(
        "flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--ui-hairline)] px-6 py-4",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function DrawerClose({
  asChild = false,
  className,
  children,
  onClick,
  ref,
  ...rest
}: DrawerCloseProps) {
  const ctx = useDrawerContext("Drawer.Close");

  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    return React.cloneElement(children, {
      ref,
      "data-slot": "drawer-close",
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        (children.props.onClick as ((ev: React.MouseEvent<HTMLButtonElement>) => void) | undefined)?.(e);
        if (!e.defaultPrevented) {
          ctx.setOpen(false);
        }
      },
    });
  }

  return (
    <button
      ref={ref}
      type="button"
      data-slot="drawer-close"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          ctx.setOpen(false);
        }
      }}
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-[100px] bg-[var(--ui-tile)] px-4 text-[13px] font-medium text-[var(--ui-fg)]",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] outline-none",
        "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Portal: DrawerPortal,
  Overlay: DrawerOverlay,
  Content: DrawerContent,
  Handle: DrawerHandle,
  Header: DrawerHeader,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Close: DrawerClose,
};

export const AdaptiveDrawer = Drawer;
