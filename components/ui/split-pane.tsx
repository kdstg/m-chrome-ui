"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/cn";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type SplitPaneOrientation = "horizontal" | "vertical";
export type SplitPaneVariant = "default" | "accent";

export interface SplitPaneRootProps extends React.ComponentProps<"div"> {
  orientation?: SplitPaneOrientation;
  sizes?: number[];
  defaultSizes?: number[];
  onSizesChange?: (sizes: number[]) => void;
  storageKey?: string;
  variant?: SplitPaneVariant;
}

export interface SplitPanePanelProps extends React.ComponentProps<"div"> {
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsedSize?: number;
  onCollapseChange?: (collapsed: boolean) => void;
}

export interface SplitPaneHandleProps extends React.ComponentProps<"div"> {
  withGrip?: boolean;
  disabled?: boolean;
}

interface PanelMeta {
  index: number;
  minSize: number;
  maxSize: number;
  collapsible: boolean;
  collapsedSize: number;
  onCollapseChange?: (collapsed: boolean) => void;
}

interface SplitPaneContextValue {
  orientation: SplitPaneOrientation;
  variant: SplitPaneVariant;
  sizes: number[];
  defaultSizes: number[];
  panelMetas: PanelMeta[];
  draggingHandleIndex: number | null;
  beginDrag: (handleIndex: number, e: React.PointerEvent<HTMLElement>) => void;
  stepHandle: (handleIndex: number, deltaPercent: number) => void;
  toggleCollapseAtHandle: (handleIndex: number) => void;
  resetSizes: () => void;
  jumpExtreme: (handleIndex: number, edge: "min" | "max") => void;
}

const SplitPaneContext = createContext<SplitPaneContextValue | null>(null);

function useSplitPaneContext(name: string): SplitPaneContextValue {
  const ctx = useContext(SplitPaneContext);
  if (!ctx) {
    throw new Error(`${name} must be used within <SplitPane.Root>.`);
  }
  return ctx;
}

const SplitPanelIndexContext = createContext<number>(0);
const SplitHandleIndexContext = createContext<number>(0);

function normalizeRatios(raw: number[], count: number): number[] {
  if (count <= 0) return [];
  if (raw.length !== count) {
    const equal = 100 / count;
    return Array.from({ length: count }, () => Number(equal.toFixed(2)));
  }
  const sum = raw.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) {
    const equal = 100 / count;
    return Array.from({ length: count }, () => Number(equal.toFixed(2)));
  }
  return raw.map((v) => Number(((v / sum) * 100).toFixed(2)));
}

export function SplitPaneRoot({
  orientation = "horizontal",
  sizes: sizesProp,
  defaultSizes,
  onSizesChange,
  storageKey,
  variant = "default",
  className,
  children,
  ref,
  ...rest
}: SplitPaneRootProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(containerRef, ref);
  const [draggingHandleIndex, setDraggingHandleIndex] = useState<number | null>(
    null
  );

  // Extract direct panels and handles deterministically
  const { panelMetas, indexedChildren } = useMemo(() => {
    const metas: PanelMeta[] = [];
    const nodes: React.ReactNode[] = [];
    let pIdx = 0;
    let hIdx = 0;

    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) {
        nodes.push(child);
        return;
      }

      if (child.type === SplitPanePanel) {
        const props = child.props as SplitPanePanelProps;
        const currentIdx = pIdx++;
        metas.push({
          index: currentIdx,
          minSize: props.minSize ?? 10,
          maxSize: props.maxSize ?? 90,
          collapsible: Boolean(props.collapsible),
          collapsedSize: props.collapsedSize ?? 0,
          onCollapseChange: props.onCollapseChange,
        });
        nodes.push(
          <SplitPanelIndexContext.Provider key={`p-${currentIdx}`} value={currentIdx}>
            {child}
          </SplitPanelIndexContext.Provider>
        );
        return;
      }

      if (child.type === SplitPaneHandle) {
        const currentHandle = hIdx++;
        nodes.push(
          <SplitHandleIndexContext.Provider
            key={`h-${currentHandle}`}
            value={currentHandle}
          >
            {child}
          </SplitHandleIndexContext.Provider>
        );
        return;
      }

      nodes.push(child);
    });

    return { panelMetas: metas, indexedChildren: nodes };
  }, [children]);

  const panelCount = panelMetas.length;
  const resolvedDefaults = useMemo(
    () => normalizeRatios(defaultSizes ?? [], panelCount),
    [defaultSizes, panelCount]
  );

  const [sizes, setSizesState] = useControllableState<number[]>({
    prop: sizesProp,
    defaultProp: resolvedDefaults,
    onChange: onSizesChange,
  });

  const normalizedSizes = useMemo(
    () => normalizeRatios(sizes, panelCount),
    [panelCount, sizes]
  );

  // Hydrate persisted sizes safely after client mount
  const hydratedStorageRef = useRef(false);
  useEffect(() => {
    if (!storageKey || sizesProp !== undefined || hydratedStorageRef.current) {
      return;
    }
    hydratedStorageRef.current = true;
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (
        Array.isArray(parsed) &&
        parsed.length === panelCount &&
        parsed.every((n) => typeof n === "number" && Number.isFinite(n))
      ) {
        setSizesState(normalizeRatios(parsed, panelCount));
      }
    } catch {
      // ignore invalid storage payload
    }
  }, [panelCount, setSizesState, sizesProp, storageKey]);

  const lastCollapsedRef = useRef<Record<number, boolean>>({});

  const commitSizes = useCallback(
    (next: number[]) => {
      const cleaned = next.map((v) => Number(v.toFixed(2)));
      setSizesState(cleaned);

      panelMetas.forEach((meta, idx) => {
        if (!meta.collapsible || !meta.onCollapseChange) return;
        const isNowCollapsed = cleaned[idx] <= meta.collapsedSize + 0.5;
        if (lastCollapsedRef.current[idx] !== isNowCollapsed) {
          lastCollapsedRef.current[idx] = isNowCollapsed;
          meta.onCollapseChange(isNowCollapsed);
        }
      });

      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(cleaned));
        } catch {
          // ignore storage quota errors
        }
      }
    },
    [panelMetas, setSizesState, storageKey]
  );

  const adjustPair = useCallback(
    (
      baseSizes: number[],
      handleIndex: number,
      targetA: number
    ) => {
      const idxA = handleIndex;
      const idxB = handleIndex + 1;
      const metaA = panelMetas[idxA];
      const metaB = panelMetas[idxB];
      if (!metaA || !metaB) return;

      const pairTotal = (baseSizes[idxA] ?? 50) + (baseSizes[idxB] ?? 50);

      let nextA = targetA;
      let nextB = pairTotal - nextA;

      // Snap-to-collapse check on left/top panel A
      if (metaA.collapsible && nextA < metaA.minSize / 2) {
        nextA = metaA.collapsedSize;
        nextB = pairTotal - nextA;
      } else if (metaB.collapsible && nextB < metaB.minSize / 2) {
        nextB = metaB.collapsedSize;
        nextA = pairTotal - nextB;
      } else {
        const minA = metaA.minSize;
        const maxA = Math.min(metaA.maxSize, pairTotal - metaB.minSize);
        const minB = metaB.minSize;
        const maxB = Math.min(metaB.maxSize, pairTotal - metaA.minSize);

        if (maxA >= minA) {
          nextA = Math.min(Math.max(nextA, minA), maxA);
          nextB = pairTotal - nextA;
        }
        if (maxB >= minB) {
          nextB = Math.min(Math.max(nextB, minB), maxB);
          nextA = pairTotal - nextB;
        }
      }

      const nextSizes = [...baseSizes];
      nextSizes[idxA] = Number(nextA.toFixed(2));
      nextSizes[idxB] = Number(nextB.toFixed(2));
      commitSizes(nextSizes);
    },
    [commitSizes, panelMetas]
  );

  const sizesRef = useRef(normalizedSizes);
  sizesRef.current = normalizedSizes;

  const beginDrag = useCallback(
    (handleIndex: number, e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const container = containerRef.current;
      if (!container) return;

      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture issues
      }

      const rect = container.getBoundingClientRect();
      const totalPx =
        orientation === "horizontal" ? rect.width : rect.height;
      if (totalPx <= 0) return;

      const startCoord = orientation === "horizontal" ? e.clientX : e.clientY;
      const startSizes = [...sizesRef.current];
      setDraggingHandleIndex(handleIndex);

      const onMove = (ev: PointerEvent) => {
        const curCoord = orientation === "horizontal" ? ev.clientX : ev.clientY;
        const deltaPct = ((curCoord - startCoord) / totalPx) * 100;
        adjustPair(startSizes, handleIndex, startSizes[handleIndex] + deltaPct);
      };

      const onUp = () => {
        setDraggingHandleIndex(null);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [adjustPair, orientation]
  );

  const stepHandle = useCallback(
    (handleIndex: number, deltaPercent: number) => {
      const current = sizesRef.current;
      adjustPair(
        current,
        handleIndex,
        (current[handleIndex] ?? 50) + deltaPercent
      );
    },
    [adjustPair]
  );

  const toggleCollapseAtHandle = useCallback(
    (handleIndex: number) => {
      const current = sizesRef.current;
      const metaA = panelMetas[handleIndex];
      const metaB = panelMetas[handleIndex + 1];
      if (!metaA || !metaB) return;

      if (metaA.collapsible) {
        const isCollapsed = current[handleIndex] <= metaA.collapsedSize + 0.5;
        const restoreTarget =
          resolvedDefaults[handleIndex] >= metaA.minSize
            ? resolvedDefaults[handleIndex]
            : Math.max(metaA.minSize, 24);
        adjustPair(
          current,
          handleIndex,
          isCollapsed ? restoreTarget : metaA.collapsedSize
        );
        return;
      }

      if (metaB.collapsible) {
        const pairTotal = current[handleIndex] + current[handleIndex + 1];
        const isCollapsed =
          current[handleIndex + 1] <= metaB.collapsedSize + 0.5;
        const restoreB =
          resolvedDefaults[handleIndex + 1] >= metaB.minSize
            ? resolvedDefaults[handleIndex + 1]
            : Math.max(metaB.minSize, 24);
        adjustPair(
          current,
          handleIndex,
          isCollapsed ? pairTotal - restoreB : pairTotal - metaB.collapsedSize
        );
        return;
      }

      commitSizes(resolvedDefaults);
    },
    [adjustPair, commitSizes, panelMetas, resolvedDefaults]
  );

  const jumpExtreme = useCallback(
    (handleIndex: number, edge: "min" | "max") => {
      const current = sizesRef.current;
      const metaA = panelMetas[handleIndex];
      const metaB = panelMetas[handleIndex + 1];
      if (!metaA || !metaB) return;
      const pairTotal = current[handleIndex] + current[handleIndex + 1];

      if (edge === "min") {
        adjustPair(
          current,
          handleIndex,
          metaA.collapsible ? metaA.collapsedSize : metaA.minSize
        );
      } else {
        adjustPair(
          current,
          handleIndex,
          pairTotal - (metaB.collapsible ? metaB.collapsedSize : metaB.minSize)
        );
      }
    },
    [adjustPair, panelMetas]
  );

  const resetSizes = useCallback(() => {
    commitSizes(resolvedDefaults);
  }, [commitSizes, resolvedDefaults]);

  const ctx = useMemo<SplitPaneContextValue>(
    () => ({
      orientation,
      variant,
      sizes: normalizedSizes,
      defaultSizes: resolvedDefaults,
      panelMetas,
      draggingHandleIndex,
      beginDrag,
      stepHandle,
      toggleCollapseAtHandle,
      resetSizes,
      jumpExtreme,
    }),
    [
      beginDrag,
      draggingHandleIndex,
      jumpExtreme,
      normalizedSizes,
      orientation,
      panelMetas,
      resetSizes,
      resolvedDefaults,
      stepHandle,
      toggleCollapseAtHandle,
      variant,
    ]
  );

  return (
    <SplitPaneContext.Provider value={ctx}>
      <div
        ref={mergedRef}
        data-slot="split-pane-root"
        data-orientation={orientation}
        data-variant={variant}
        data-dragging={draggingHandleIndex !== null ? "true" : undefined}
        className={cn(
          "flex h-full w-full overflow-hidden",
          orientation === "horizontal" ? "flex-row" : "flex-col",
          draggingHandleIndex !== null && "select-none",
          className
        )}
        {...rest}
      >
        {indexedChildren}
      </div>
    </SplitPaneContext.Provider>
  );
}

export function SplitPanePanel({
  minSize: _minSize,
  maxSize: _maxSize,
  collapsible: _collapsible,
  collapsedSize: _collapsedSize,
  onCollapseChange: _onCollapseChange,
  className,
  style,
  children,
  ref,
  ...rest
}: SplitPanePanelProps) {
  void _minSize;
  void _maxSize;
  void _collapsible;
  void _collapsedSize;
  void _onCollapseChange;

  const ctx = useSplitPaneContext("SplitPane.Panel");
  const panelIndex = useContext(SplitPanelIndexContext);
  const size = ctx.sizes[panelIndex] ?? 50;
  const meta = ctx.panelMetas[panelIndex];
  const isCollapsed = Boolean(meta?.collapsible && size <= (meta.collapsedSize ?? 0) + 0.5);

  return (
    <div
      ref={ref}
      data-slot="split-pane-panel"
      data-collapsed={isCollapsed ? "true" : undefined}
      style={{
        flexBasis: `${size}%`,
        flexGrow: 0,
        flexShrink: 0,
        ...style,
      }}
      className={cn(
        "min-h-0 min-w-0 overflow-hidden",
        ctx.draggingHandleIndex === null &&
          "transition-[flex-basis] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SplitPaneHandle({
  withGrip = true,
  disabled = false,
  className,
  onPointerDown,
  onDoubleClick,
  onKeyDown,
  ref,
  ...rest
}: SplitPaneHandleProps) {
  const ctx = useSplitPaneContext("SplitPane.Handle");
  const handleIndex = useContext(SplitHandleIndexContext);
  const isHorizontal = ctx.orientation === "horizontal";
  const isDragging = ctx.draggingHandleIndex === handleIndex;

  const prevSize = Math.round(ctx.sizes[handleIndex] ?? 50);
  const prevMeta = ctx.panelMetas[handleIndex];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (disabled || e.defaultPrevented) return;

    const step = e.shiftKey ? 10 : 2;
    if (isHorizontal) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        ctx.stepHandle(handleIndex, -step);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        ctx.stepHandle(handleIndex, step);
      }
    } else {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        ctx.stepHandle(handleIndex, -step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        ctx.stepHandle(handleIndex, step);
      }
    }

    if (e.key === "Home") {
      e.preventDefault();
      ctx.jumpExtreme(handleIndex, "min");
    } else if (e.key === "End") {
      e.preventDefault();
      ctx.jumpExtreme(handleIndex, "max");
    } else if (e.key === "Enter") {
      e.preventDefault();
      ctx.toggleCollapseAtHandle(handleIndex);
    }
  };

  return (
    <div
      ref={ref}
      role="separator"
      tabIndex={disabled ? -1 : 0}
      aria-orientation={isHorizontal ? "vertical" : "horizontal"}
      aria-valuenow={prevSize}
      aria-valuemin={prevMeta?.collapsible ? prevMeta.collapsedSize : prevMeta?.minSize ?? 10}
      aria-valuemax={prevMeta?.maxSize ?? 90}
      aria-disabled={disabled || undefined}
      data-slot="split-pane-handle"
      data-dragging={isDragging ? "true" : undefined}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!disabled && !e.defaultPrevented) {
          ctx.beginDrag(handleIndex, e);
        }
      }}
      onDoubleClick={(e) => {
        onDoubleClick?.(e);
        if (!disabled && !e.defaultPrevented) {
          ctx.resetSizes();
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "group/handle relative flex shrink-0 touch-none items-center justify-center outline-none select-none",
        isHorizontal
          ? "w-2.5 h-full cursor-col-resize"
          : "h-2.5 w-full cursor-row-resize",
        disabled && "opacity-40 cursor-not-allowed",
        className
      )}
      {...rest}
    >
      {/* Centered Hairline Seam */}
      <span
        aria-hidden="true"
        className={cn(
          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          isHorizontal ? "h-full w-px" : "w-full h-px",
          isDragging
            ? ctx.variant === "accent"
              ? "bg-[var(--ui-accent)]"
              : "bg-[var(--ui-fg)]"
            : ctx.variant === "accent"
            ? "bg-[var(--ui-hairline)] group-hover/handle:bg-[var(--ui-accent)] group-focus-visible/handle:bg-[var(--ui-accent)]"
            : "bg-[var(--ui-hairline)] group-hover/handle:bg-[var(--ui-hairline-strong)] group-focus-visible/handle:bg-[var(--ui-focus-ring)]"
        )}
      />

      {/* Tactile Milled Handle Pill */}
      {withGrip ? (
        <span
          aria-hidden="true"
          className={cn(
            "absolute rounded-full transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            isHorizontal ? "h-7 w-1" : "h-1 w-7",
            isDragging
              ? ctx.variant === "accent"
                ? "bg-[var(--ui-accent)]"
                : "bg-[var(--ui-fg)]"
              : ctx.variant === "accent"
              ? "bg-[var(--ui-hairline-strong)] group-hover/handle:bg-[var(--ui-accent)] group-focus-visible/handle:bg-[var(--ui-accent)]"
              : "bg-[var(--ui-hairline-strong)] group-hover/handle:bg-[var(--ui-fg-secondary)] group-focus-visible/handle:bg-[var(--ui-focus-ring)]"
          )}
        />
      ) : null}
    </div>
  );
}

export const SplitPane = {
  Root: SplitPaneRoot,
  Panel: SplitPanePanel,
  Handle: SplitPaneHandle,
};
