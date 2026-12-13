"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_EASE } from "@/lib/motion";
import {
  buildAreaPath,
  buildLinearPath,
  buildSmoothPath,
  scaleSeries,
} from "@/lib/svg-path";

export type SparklineType = "line" | "area" | "bar";
export type SparklineCurve = "smooth" | "linear";
export type SparklineVariant = "default" | "accent";

export type SparklineDatum = number | { value: number; label?: string };

export interface SparklineProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  data: SparklineDatum[];
  type?: SparklineType;
  curve?: SparklineCurve;
  variant?: SparklineVariant;
  height?: number;
  strokeWidth?: number;
  interactive?: boolean;
  showTooltip?: boolean;
  showEndDot?: boolean;
  showMinMaxDots?: boolean;
  referenceLine?: number | "mean" | "median";
  formatValue?: (value: number) => string;
  formatLabel?: (label: string | undefined, index: number) => string;
  onActiveIndexChange?: (index: number | null) => void;
  animate?: boolean;
  ariaLabel?: string;
}

function getDatumValue(d: SparklineDatum): number {
  return typeof d === "number" ? d : d.value;
}

function getDatumLabel(d: SparklineDatum): string | undefined {
  return typeof d === "number" ? undefined : d.label;
}

function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export function Sparkline({
  data,
  type = "area",
  curve = "smooth",
  variant = "default",
  height = 48,
  strokeWidth = 1.75,
  interactive = true,
  showTooltip = true,
  showEndDot = true,
  showMinMaxDots = false,
  referenceLine,
  formatValue,
  formatLabel,
  onActiveIndexChange,
  animate = true,
  ariaLabel = "Sparkline trend chart",
  className,
  onPointerMove,
  onPointerLeave,
  onKeyDown,
  ...rest
}: SparklineProps) {
  const gradId = useId().replace(/:/g, "");
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(240);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const nextW = Math.round(el.getBoundingClientRect().width);
      if (nextW > 0) setWidth(nextW);
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const values = useMemo(() => data.map(getDatumValue), [data]);

  const padding = useMemo(
    () => ({ top: 8, right: 6, bottom: 6, left: 6 }),
    []
  );

  const scaled = useMemo(
    () =>
      scaleSeries(
        values,
        width,
        height,
        padding,
        type === "bar" ? Math.min(0, ...values) : undefined
      ),
    [height, padding, type, values, width]
  );

  const linePath = useMemo(() => {
    if (type === "bar" || scaled.points.length === 0) return "";
    return curve === "smooth"
      ? buildSmoothPath(scaled.points)
      : buildLinearPath(scaled.points);
  }, [curve, scaled.points, type]);

  const areaPath = useMemo(() => {
    if (type !== "area" || !linePath) return "";
    return buildAreaPath(linePath, scaled.points, scaled.baselineY);
  }, [linePath, scaled.baselineY, scaled.points, type]);

  const refLineY = useMemo(() => {
    if (referenceLine === undefined || values.length === 0) return null;
    const refVal =
      referenceLine === "mean"
        ? values.reduce((acc, v) => acc + v, 0) / values.length
        : referenceLine === "median"
        ? computeMedian(values)
        : referenceLine;

    const span = scaled.max - scaled.min;
    const norm = span === 0 ? 0.5 : (refVal - scaled.min) / span;
    const plotH = Math.max(1, height - padding.top - padding.bottom);
    return Number(
      (padding.top + (1 - Math.min(Math.max(norm, 0), 1)) * plotH).toFixed(2)
    );
  }, [height, padding.bottom, padding.top, referenceLine, scaled.max, scaled.min, values]);

  const { minIdx, maxIdx } = useMemo(() => {
    if (values.length === 0) return { minIdx: -1, maxIdx: -1 };
    let lo = 0;
    let hi = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i] < values[lo]) lo = i;
      if (values[i] > values[hi]) hi = i;
    }
    return { minIdx: lo, maxIdx: hi };
  }, [values]);

  const updateActiveIndex = (nextIdx: number | null) => {
    setActiveIndex(nextIdx);
    onActiveIndexChange?.(nextIdx);
  };

  const resolveNearestIndex = (clientX: number): number | null => {
    const el = containerRef.current;
    if (!el || scaled.points.length === 0) return null;
    const rect = el.getBoundingClientRect();
    const relX = clientX - rect.left;

    if (type === "bar") {
      const plotW = Math.max(1, width - padding.left - padding.right);
      const step = plotW / scaled.points.length;
      const idx = Math.floor((relX - padding.left) / step);
      return Math.min(Math.max(idx, 0), scaled.points.length - 1);
    }

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < scaled.points.length; i++) {
      const dist = Math.abs(scaled.points[i].x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const strokeColor =
    variant === "accent" ? "var(--ui-accent)" : "var(--ui-fg)";
  const activeSignalColor = "var(--ui-accent)";

  const activePoint =
    activeIndex !== null ? scaled.points[activeIndex] ?? null : null;
  const activeValue =
    activeIndex !== null ? values[activeIndex] ?? null : null;
  const activeLabel =
    activeIndex !== null && data[activeIndex] !== undefined
      ? formatLabel
        ? formatLabel(getDatumLabel(data[activeIndex]), activeIndex)
        : getDatumLabel(data[activeIndex])
      : undefined;

  // Bar geometry when type === "bar"
  const plotW = Math.max(1, width - padding.left - padding.right);
  const slotW = values.length > 0 ? plotW / values.length : plotW;
  const barW = Math.max(3, Math.min(18, slotW * 0.62));

  // Smart horizontal + vertical placement strictly inside chart bounds (zero header collisions)
  const resolvedAnchorX =
    type === "bar" && activeIndex !== null
      ? padding.left + (activeIndex + 0.5) * slotW
      : activePoint?.x ?? 0;

  const tooltipAlignStyle: React.CSSProperties = activePoint
    ? (() => {
        const flipBelow = activePoint.y < height * 0.45;
        const clampedTop = flipBelow
          ? Math.min(Math.max(4, height - 26), activePoint.y + 10)
          : Math.max(4, activePoint.y - 30);

        if (resolvedAnchorX > width * 0.68) {
          return {
            left: Math.max(4, Math.min(resolvedAnchorX - 10, width - 4)),
            top: clampedTop,
            transform: "translateX(-100%)",
          };
        }
        if (resolvedAnchorX < width * 0.24) {
          return {
            left: Math.max(4, resolvedAnchorX + 10),
            top: clampedTop,
            transform: "translateX(0%)",
          };
        }
        return {
          left: Math.min(Math.max(48, resolvedAnchorX), Math.max(48, width - 48)),
          top: clampedTop,
          transform: "translateX(-50%)",
        };
      })()
    : {};

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      tabIndex={interactive && values.length > 0 ? 0 : undefined}
      data-slot="sparkline"
      data-type={type}
      data-variant={variant}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (!interactive || values.length === 0) return;
        const idx = resolveNearestIndex(e.clientX);
        if (idx !== activeIndex) updateActiveIndex(idx);
      }}
      onPointerDown={(e) => {
        if (!interactive || values.length === 0) return;
        const idx = resolveNearestIndex(e.clientX);
        if (idx !== activeIndex) updateActiveIndex(idx);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        if (interactive && activeIndex !== null) {
          updateActiveIndex(null);
        }
      }}
      onBlur={() => {
        if (interactive && activeIndex !== null) {
          updateActiveIndex(null);
        }
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!interactive || values.length === 0 || e.defaultPrevented) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          const next =
            activeIndex === null
              ? 0
              : Math.min(values.length - 1, activeIndex + 1);
          updateActiveIndex(next);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          const next =
            activeIndex === null
              ? values.length - 1
              : Math.max(0, activeIndex - 1);
          updateActiveIndex(next);
        } else if (e.key === "Escape") {
          updateActiveIndex(null);
        }
      }}
      style={{ height }}
      className={cn(
        "relative w-full min-w-0 select-none touch-pan-y outline-none rounded-[10px]",
        interactive &&
          "cursor-crosshair focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
        className
      )}
      {...rest}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={`${gradId}-fill`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
            <stop offset="100%" stopColor={strokeColor} stopOpacity={0.01} />
          </linearGradient>
        </defs>

        {/* Reference Mean / Median / Target Hairline */}
        {refLineY !== null ? (
          <line
            x1={padding.left}
            y1={refLineY}
            x2={width - padding.right}
            y2={refLineY}
            stroke="var(--ui-hairline-strong)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        ) : null}

        {/* Area Fill */}
        {type === "area" && areaPath ? (
          <path d={areaPath} fill={`url(#${gradId}-fill)`} />
        ) : null}

        {/* Line / Area Stroke */}
        {type !== "bar" && linePath ? (
          animate && !shouldReduceMotion ? (
            <motion.path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{
                pathLength: 1,
                opacity: 1,
                transition: { duration: 0.55, ease: UI_EASE },
              }}
            />
          ) : (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        ) : null}

        {/* Crisp Bar Series */}
        {type === "bar"
          ? scaled.points.map((pt, idx) => {
              const barCenterX = padding.left + (idx + 0.5) * slotW;
              const barX = Number((barCenterX - barW / 2).toFixed(2));
              const barH = Math.max(2, scaled.baselineY - pt.y);
              const isBarActive = activeIndex === idx;

              return (
                <rect
                  key={idx}
                  x={barX}
                  y={pt.y}
                  width={barW}
                  height={barH}
                  rx={Math.min(3, barW / 2)}
                  fill={isBarActive ? activeSignalColor : strokeColor}
                  fillOpacity={
                    activeIndex === null
                      ? idx === values.length - 1
                        ? 0.9
                        : 0.42
                      : isBarActive
                      ? 1
                      : 0.25
                  }
                />
              );
            })
          : null}

        {/* Min / Max Benchmark Dots */}
        {showMinMaxDots && type !== "bar" && scaled.points.length > 1 ? (
          <>
            {minIdx >= 0 ? (
              <circle
                cx={scaled.points[minIdx].x}
                cy={scaled.points[minIdx].y}
                r={2.5}
                fill="var(--ui-card)"
                stroke="var(--ui-fg-muted)"
                strokeWidth={1.5}
              />
            ) : null}
            {maxIdx >= 0 ? (
              <circle
                cx={scaled.points[maxIdx].x}
                cy={scaled.points[maxIdx].y}
                r={2.5}
                fill="var(--ui-card)"
                stroke={strokeColor}
                strokeWidth={1.5}
              />
            ) : null}
          </>
        ) : null}

        {/* End Cap Dot (when not scrubbing) */}
        {showEndDot &&
        type !== "bar" &&
        activeIndex === null &&
        scaled.points.length > 0 ? (
          <circle
            cx={scaled.points[scaled.points.length - 1].x}
            cy={scaled.points[scaled.points.length - 1].y}
            r={3}
            fill={strokeColor}
          />
        ) : null}

        {/* Interactive Scrub Crosshair */}
        {activePoint && type !== "bar" ? (
          <g pointerEvents="none">
            <line
              x1={activePoint.x}
              y1={padding.top - 2}
              x2={activePoint.x}
              y2={height - padding.bottom}
              stroke="var(--ui-hairline-strong)"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={activePoint.x}
              cy={padding.top - 2}
              r={1.75}
              fill={activeSignalColor}
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={6}
              fill={activeSignalColor}
              fillOpacity={0.22}
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r={3}
              fill={activeSignalColor}
              stroke="var(--ui-card)"
              strokeWidth={1.5}
            />
          </g>
        ) : activePoint && type === "bar" && activeIndex !== null ? (
          <g pointerEvents="none">
            <line
              x1={padding.left + (activeIndex + 0.5) * slotW}
              y1={padding.top - 2}
              x2={padding.left + (activeIndex + 0.5) * slotW}
              y2={height - padding.bottom}
              stroke="var(--ui-hairline-strong)"
              strokeWidth={1}
              strokeDasharray="2 2"
            />
            <circle
              cx={padding.left + (activeIndex + 0.5) * slotW}
              cy={padding.top - 2}
              r={2}
              fill={activeSignalColor}
            />
          </g>
        ) : null}
      </svg>

      {/* Bounds-Clamped Floating Scrub Pill Tooltip */}
      {showTooltip && activePoint && activeValue !== null ? (
        <div
          pointer-events-none="true"
          data-slot="sparkline-tooltip"
          style={tooltipAlignStyle}
          className="ui-overlay-surface pointer-events-none absolute z-20 whitespace-nowrap rounded-[10px] px-2 py-1 font-mono text-[11px] font-medium text-[var(--ui-fg)] tabular-nums"
        >
          <span>{formatValue ? formatValue(activeValue) : activeValue}</span>
          {activeLabel ? (
            <span className="ml-1.5 text-[var(--ui-fg-muted)]">
              {activeLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
