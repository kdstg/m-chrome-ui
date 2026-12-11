"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/cn";
import { UI_EASE, UI_TRANSITION } from "@/lib/motion";
import {
  getServerToastsSnapshot,
  getToastsSnapshot,
  subscribeToasts,
  toast,
  type ToastOptions,
  type ToastPromiseMessages,
  type ToastRecord,
  type ToastVariant,
} from "@/lib/toast-store";

export type ToastPosition =
  | "bottom-right"
  | "bottom-center"
  | "top-right"
  | "top-center";

export interface ToasterProps {
  position?: ToastPosition;
  maxVisible?: number;
  portal?: boolean;
  className?: string;
}

export type { ToastOptions, ToastPromiseMessages, ToastRecord, ToastVariant };
export { toast };

/**
 * React hook subscribing directly to live active toasts without a Context Provider.
 */
export function useToasts(): ToastRecord[] {
  return useSyncExternalStore(
    subscribeToasts,
    getToastsSnapshot,
    getServerToastsSnapshot
  );
}

const DECK_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 36,
  mass: 0.85,
};

function ToastProgressBar({ record }: { record: ToastRecord }) {
  const [ratio, setRatio] = useState(1);

  useEffect(() => {
    if (
      record.loading ||
      record.duration <= 0 ||
      !Number.isFinite(record.duration)
    ) {
      setRatio(0);
      return;
    }

    if (record.pausedAt !== null) {
      setRatio(Math.max(0, Math.min(1, record.remaining / record.duration)));
      return;
    }

    let rafId = 0;
    const tick = () => {
      const elapsed = Date.now() - record.createdAt;
      const left = Math.max(0, record.remaining - elapsed);
      setRatio(Math.max(0, Math.min(1, left / record.duration)));
      if (left > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    record.createdAt,
    record.duration,
    record.loading,
    record.pausedAt,
    record.remaining,
  ]);

  if (
    record.loading ||
    record.duration <= 0 ||
    !Number.isFinite(record.duration)
  ) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] overflow-hidden bg-[var(--ui-hairline)]"
    >
      <div
        className={cn(
          "h-full origin-left",
          record.variant === "accent"
            ? "bg-[var(--ui-accent)]"
            : record.variant === "success"
            ? "bg-[var(--ui-status-positive)]"
            : record.variant === "warning"
            ? "bg-[var(--ui-status-warning)]"
            : record.variant === "error"
            ? "bg-[var(--ui-status-danger)]"
            : "bg-[var(--ui-fg-muted)]"
        )}
        style={{ transform: `scaleX(${ratio})` }}
      />
    </div>
  );
}

interface ToastCardItemProps {
  record: ToastRecord;
  index: number;
  totalVisible: number;
  expanded: boolean;
  isTopAnchor: boolean;
  expandedOffsetY: number;
  onMeasureHeight: (id: string, height: number) => void;
}

function ToastCardItem({
  record,
  index,
  totalVisible,
  expanded,
  isTopAnchor,
  expandedOffsetY,
  onMeasureHeight,
}: ToastCardItemProps) {
  const shouldReduceMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const swipeX = useMotionValue(0);
  const swipeOpacity = useTransform(swipeX, [-150, 0, 150], [0.2, 1, 0.2]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    onMeasureHeight(record.id, el.offsetHeight);

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      onMeasureHeight(record.id, el.offsetHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onMeasureHeight, record.description, record.id, record.title]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!record.dismissible) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    const startX = e.clientX;
    const samples: Array<{ t: number; x: number }> = [
      { t: performance.now(), x: startX },
    ];

    const onMove = (ev: PointerEvent) => {
      const now = performance.now();
      samples.push({ t: now, x: ev.clientX });
      while (samples.length > 2 && now - samples[0].t > 100) {
        samples.shift();
      }
      swipeX.set(ev.clientX - startX);
    };

    const finish = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);

      let velocityX = 0;
      if (samples.length >= 2) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = Math.max(1, last.t - first.t) / 1000;
        velocityX = (last.x - first.x) / dt;
      }

      const currentX = swipeX.get();
      if (Math.abs(currentX) > 80 || Math.abs(velocityX) > 400) {
        const exitTarget = currentX >= 0 ? 240 : -240;
        void animate(swipeX, exitTarget, {
          duration: 0.16,
          ease: UI_EASE,
          onComplete: () => toast.dismiss(record.id),
        });
      } else {
        void animate(swipeX, 0, DECK_SPRING);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  };

  const collapsedY = (isTopAnchor ? 1 : -1) * index * 10;
  const targetY = expanded
    ? (isTopAnchor ? 1 : -1) * expandedOffsetY
    : collapsedY;
  const targetScale = expanded ? 1 : Math.max(0.86, 1 - index * 0.05);
  const targetOpacity = expanded ? 1 : Math.max(0.45, 1 - index * 0.22);

  const initialEnterY = isTopAnchor ? -20 : 20;

  return (
    <motion.div
      ref={cardRef}
      role={record.variant === "error" ? "alert" : "status"}
      data-slot="toast-card"
      data-variant={record.variant}
      onPointerDown={handlePointerDown}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        ...(isTopAnchor ? { top: 0 } : { bottom: 0 }),
        zIndex: totalVisible - index,
        x: swipeX,
        opacity: swipeOpacity,
        transformOrigin: isTopAnchor ? "top center" : "bottom center",
      }}
      initial={
        shouldReduceMotion
          ? { opacity: 0 }
          : { opacity: 0, y: initialEnterY, scale: 0.94 }
      }
      animate={{
        opacity: targetOpacity,
        y: targetY,
        scale: targetScale,
        transition: shouldReduceMotion ? UI_TRANSITION.fast : DECK_SPRING,
      }}
      exit={
        shouldReduceMotion
          ? { opacity: 0, transition: UI_TRANSITION.fastExit }
          : {
              opacity: 0,
              y: isTopAnchor ? -16 : 16,
              scale: 0.94,
              transition: UI_TRANSITION.overlayExit,
            }
      }
      className={cn(
        "ui-overlay-surface pointer-events-auto relative overflow-hidden rounded-[18px] px-4 py-3.5 select-none",
        record.dismissible && "cursor-grab active:cursor-grabbing",
        record.variant === "accent" && "border-[var(--ui-accent-border)]"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Status Indicator Slot */}
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center"
        >
          {record.loading ? (
            <Loader2
              className="h-4 w-4 animate-spin text-[var(--ui-fg-secondary)]"
              strokeWidth={1.75}
            />
          ) : record.variant === "success" ? (
            <Check
              className="h-4 w-4 text-[var(--ui-status-positive)]"
              strokeWidth={2}
            />
          ) : record.variant === "warning" ? (
            <AlertTriangle
              className="h-4 w-4 text-[var(--ui-status-warning)]"
              strokeWidth={1.8}
            />
          ) : record.variant === "error" ? (
            <XCircle
              className="h-4 w-4 text-[var(--ui-status-danger)]"
              strokeWidth={1.8}
            />
          ) : record.variant === "accent" ? (
            <span className="h-2 w-2 rounded-full bg-[var(--ui-accent)]" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--ui-fg-secondary)]" />
          )}
        </span>

        {/* Message Body */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium leading-[1.35] text-[var(--ui-fg)]">
              {record.title}
            </p>
            {record.dismissible ? (
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => toast.dismiss(record.id)}
                className="-mr-1 -mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
              >
                <X className="h-3 w-3" strokeWidth={1.75} />
              </button>
            ) : null}
          </div>

          {record.description ? (
            <p className="text-[12px] leading-[1.45] text-[var(--ui-fg-muted)]">
              {record.description}
            </p>
          ) : null}

          {record.action || record.cancel ? (
            <div className="mt-1.5 flex items-center gap-2">
              {record.action ? (
                <button
                  type="button"
                  onClick={() => {
                    record.action?.onClick();
                    toast.dismiss(record.id);
                  }}
                  className={cn(
                    "inline-flex h-7 items-center rounded-[100px] px-3 text-[12px] font-medium transition-colors outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                    record.variant === "accent"
                      ? "bg-[var(--ui-accent-active)] text-[var(--ui-accent-fg)]"
                      : "bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)] hover:bg-[var(--ui-cta-bg-hover)]"
                  )}
                >
                  {record.action.label}
                </button>
              ) : null}

              {record.cancel ? (
                <button
                  type="button"
                  onClick={() => {
                    record.cancel?.onClick?.();
                    toast.dismiss(record.id);
                  }}
                  className="inline-flex h-7 items-center rounded-[100px] bg-[var(--ui-tile)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] outline-none"
                >
                  {record.cancel.label}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <ToastProgressBar record={record} />
    </motion.div>
  );
}

const POSITION_CLASSES: Record<ToastPosition, string> = {
  "bottom-right": "bottom-5 right-5 items-end",
  "bottom-center": "bottom-5 left-1/2 -translate-x-1/2 items-center",
  "top-right": "top-5 right-5 items-end",
  "top-center": "top-5 left-1/2 -translate-x-1/2 items-center",
};

export function Toaster({
  position = "bottom-right",
  maxVisible = 3,
  portal = true,
  className,
}: ToasterProps) {
  const allToasts = useToasts();
  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [heightsMap, setHeightsMap] = useState<Record<string, number>>({});
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const visibleToasts = useMemo(
    () => allToasts.slice(0, maxVisible),
    [allToasts, maxVisible]
  );

  // Clean collapse if stack clears while hovered
  useEffect(() => {
    if (visibleToasts.length === 0 && expanded) {
      setExpanded(false);
      toast.resumeAll();
    }
  }, [expanded, visibleToasts.length]);

  const handleMeasureHeight = useCallback((id: string, height: number) => {
    setHeightsMap((prev) =>
      prev[id] === height ? prev : { ...prev, [id]: height }
    );
  }, []);

  const isTopAnchor = position.startsWith("top");
  const gapPx = 10;

  // Compute cumulative Y offsets for fanned-out stack and total hover hitbox height
  const { offsets, totalExpandedHeight, frontHeight } = useMemo(() => {
    const out: number[] = [];
    let running = 0;
    visibleToasts.forEach((t, i) => {
      out.push(running);
      const h = heightsMap[t.id] ?? 72;
      running += h + (i < visibleToasts.length - 1 ? gapPx : 0);
    });
    const front = visibleToasts[0] ? heightsMap[visibleToasts[0].id] ?? 72 : 0;
    return {
      offsets: out,
      totalExpandedHeight: Math.max(front, running),
      frontHeight: front,
    };
  }, [heightsMap, visibleToasts]);

  const stackHeight = expanded
    ? totalExpandedHeight
    : frontHeight + Math.max(0, visibleToasts.length - 1) * 10;

  const content = (
    <div
      ref={containerRef}
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      data-slot="toast-stack"
      data-position={position}
      data-expanded={expanded ? "true" : undefined}
      onMouseEnter={() => {
        if (visibleToasts.length > 0) {
          setExpanded(true);
          toast.pauseAll();
        }
      }}
      onMouseLeave={() => {
        setExpanded(false);
        toast.resumeAll();
      }}
      onFocusCapture={() => {
        if (visibleToasts.length > 0) {
          setExpanded(true);
          toast.pauseAll();
        }
      }}
      onBlurCapture={(e) => {
        const nextFocus = e.relatedTarget as Node | null;
        if (!containerRef.current?.contains(nextFocus)) {
          setExpanded(false);
          toast.resumeAll();
        }
      }}
      style={{ height: visibleToasts.length > 0 ? stackHeight : 0 }}
      className={cn(
        portal ? "fixed z-[var(--ui-z-toast)]" : "relative",
        "pointer-events-auto w-[360px] max-w-[calc(100vw-24px)] transition-[height] duration-200",
        portal && POSITION_CLASSES[position],
        visibleToasts.length === 0 && "pointer-events-none",
        className
      )}
    >
      <AnimatePresence initial={false}>
        {visibleToasts.map((record, index) => (
          <ToastCardItem
            key={record.id}
            record={record}
            index={index}
            totalVisible={visibleToasts.length}
            expanded={expanded}
            isTopAnchor={isTopAnchor}
            expandedOffsetY={offsets[index] ?? 0}
            onMeasureHeight={handleMeasureHeight}
          />
        ))}
      </AnimatePresence>
    </div>
  );

  if (!portal) {
    return content;
  }

  if (!mounted) return null;
  return createPortal(content, document.body);
}
