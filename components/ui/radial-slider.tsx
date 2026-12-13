"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  clamp,
  describeArc,
  polarToCartesian,
  snapToStep,
} from "@/lib/math";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";

export type RadialSliderVariant = "monochrome" | "accent";

export interface RadialSliderRootProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "value"
  > {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: number;
  strokeWidth?: number;
  startAngle?: number;
  endAngle?: number;
  ticks?: number;
  variant?: RadialSliderVariant;
  disabled?: boolean;
  readOnly?: boolean;
  formatValue?: (value: number) => string;
  label?: string;
  name?: string;
}

export interface RadialSliderCenterProps extends React.ComponentProps<"div"> {}
export interface RadialSliderValueProps
  extends Omit<React.ComponentProps<"output">, "children"> {
  children?: (value: number, formatted: string) => React.ReactNode;
}
export interface RadialSliderLabelProps extends React.ComponentProps<"span"> {}

interface RadialSliderContextValue {
  value: number;
  formattedValue: string;
  min: number;
  max: number;
  step: number;
  variant: RadialSliderVariant;
  disabled: boolean;
  readOnly: boolean;
  isDragging: boolean;
  label?: string;
}

const RadialSliderContext = createContext<RadialSliderContextValue | null>(
  null
);

function useRadialSliderContext(component: string): RadialSliderContextValue {
  const ctx = useContext(RadialSliderContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <RadialSlider.Root>`);
  }
  return ctx;
}

function defaultFormatValue(value: number): string {
  return String(value);
}

/**
 * Normalizes signed difference (degA - degB) into [-180, 180].
 */
function shortestAngleDelta(degA: number, degB: number): number {
  return (((degA - degB + 540) % 360) + 360) % 360 - 180;
}

export function RadialSliderRoot({
  value,
  defaultValue = 0,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  size = 188,
  strokeWidth = 6,
  startAngle = -135,
  endAngle = 135,
  ticks = 25,
  variant = "monochrome",
  disabled = false,
  readOnly = false,
  formatValue = defaultFormatValue,
  label,
  name,
  className,
  children,
  ref,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...rest
}: RadialSliderRootProps) {
  const shouldReduceMotion = useReducedMotion();
  const safeMax = max < min ? min : max;
  const safeStep = step > 0 ? step : 1;
  const sweep = Math.max(1, endAngle - startAngle);
  const midAngle = (startAngle + endAngle) / 2;

  const [rawValue, setRawValue] = useControllableState<number>({
    prop:
      value !== undefined
        ? snapToStep(value, min, safeMax, safeStep)
        : undefined,
    defaultProp: snapToStep(defaultValue, min, safeMax, safeStep),
    onChange: onValueChange,
  });

  const currentValue = useMemo(
    () => snapToStep(rawValue, min, safeMax, safeStep),
    [rawValue, min, safeMax, safeStep]
  );

  const currentValueRef = useRef(currentValue);
  currentValueRef.current = currentValue;

  const onValueCommitRef = useRef(onValueCommit);
  onValueCommitRef.current = onValueCommit;

  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const dialRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastProgressRef = useRef<number>(
    safeMax === min ? 0 : clamp((currentValue - min) / (safeMax - min), 0, 1)
  );

  const progress =
    safeMax === min ? 0 : clamp((currentValue - min) / (safeMax - min), 0, 1);

  if (!isDragging) {
    lastProgressRef.current = progress;
  }

  const labelId = useId();
  const formattedValue = useMemo(
    () => formatValue(currentValue),
    [formatValue, currentValue]
  );

  const updateValue = useCallback(
    (nextRaw: number, commit = false) => {
      if (disabled || readOnly) return;
      const snapped = snapToStep(nextRaw, min, safeMax, safeStep);
      const changed = !Object.is(snapped, currentValueRef.current);
      if (changed) {
        currentValueRef.current = snapped;
        setRawValue(snapped);
      }
      if (commit) {
        onValueCommitRef.current?.(changed ? snapped : currentValueRef.current);
      }
    },
    [disabled, readOnly, min, safeMax, safeStep, setRawValue]
  );

  const pointerToProgress = useCallback(
    (clientX: number, clientY: number, isInitialPress: boolean): number => {
      const el = dialRef.current;
      if (!el) return lastProgressRef.current;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;

      if (Math.hypot(dx, dy) < 4) {
        return lastProgressRef.current;
      }

      const rawDeg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      const deltaFromMid = shortestAngleDelta(rawDeg, midAngle);
      const halfSweep = sweep / 2;
      const prevProgress = lastProgressRef.current;

      if (sweep < 360 && Math.abs(deltaFromMid) > halfSweep) {
        if (isInitialPress) {
          return deltaFromMid > 0 ? 1 : 0;
        }
        return prevProgress >= 0.5 ? 1 : 0;
      }

      const candidateProgress = clamp(
        (deltaFromMid + halfSweep) / sweep,
        0,
        1
      );

      if (!isInitialPress && Math.abs(candidateProgress - prevProgress) > 0.55) {
        return prevProgress >= 0.5 ? 1 : 0;
      }

      return candidateProgress;
    },
    [midAngle, sweep]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || disabled || readOnly) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    activePointerIdRef.current = e.pointerId;
    setIsDragging(true);

    const nextProgress = pointerToProgress(e.clientX, e.clientY, true);
    lastProgressRef.current = nextProgress;
    updateValue(min + nextProgress * (safeMax - min), false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (activePointerIdRef.current !== e.pointerId) return;

    const nextProgress = pointerToProgress(e.clientX, e.clientY, false);
    lastProgressRef.current = nextProgress;
    updateValue(min + nextProgress * (safeMax - min), false);
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointerIdRef.current = null;
    setIsDragging(false);
    onValueCommitRef.current?.(currentValueRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(e);
    finishPointer(e);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(e);
    finishPointer(e);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || disabled || readOnly) return;

    const largeStep = safeStep * 10;
    let nextValue: number | null = null;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextValue = currentValue + (e.shiftKey ? largeStep : safeStep);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        nextValue = currentValue - (e.shiftKey ? largeStep : safeStep);
        break;
      case "PageUp":
        nextValue = currentValue + largeStep;
        break;
      case "PageDown":
        nextValue = currentValue - largeStep;
        break;
      case "Home":
        nextValue = min;
        break;
      case "End":
        nextValue = safeMax;
        break;
      default:
        return;
    }

    e.preventDefault();
    updateValue(nextValue, true);
  };

  // Concentric Geometry Calculations (strictly bounded inside size × size)
  const cx = size / 2;
  const cy = size / 2;
  const hasTicks = ticks > 1;
  const outerTickR = size / 2 - 4;
  const innerTickR = size / 2 - 10;
  const trackRadius = size / 2 - 19;
  const knobSize = Math.round(size * 0.62);

  const currentAngle = startAngle + progress * sweep;
  const trackPath = describeArc(cx, cy, trackRadius, startAngle, endAngle);
  const activePath = describeArc(cx, cy, trackRadius, startAngle, currentAngle);
  const thumbPoint = polarToCartesian(cx, cy, trackRadius, currentAngle);
  const pipRadius = Math.max(10, knobSize / 2 - 10);
  const pipPoint = polarToCartesian(knobSize / 2, knobSize / 2, pipRadius, currentAngle);

  const tickNodes = useMemo(() => {
    if (!hasTicks) return [];
    const list: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      active: boolean;
    }> = [];
    for (let i = 0; i < ticks; i++) {
      const ratio = i / (ticks - 1);
      const angle = startAngle + ratio * sweep;
      const p1 = polarToCartesian(cx, cy, innerTickR, angle);
      const p2 = polarToCartesian(cx, cy, outerTickR, angle);
      list.push({
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        active: ratio <= progress + 0.0001,
      });
    }
    return list;
  }, [
    hasTicks,
    ticks,
    startAngle,
    sweep,
    cx,
    cy,
    innerTickR,
    outerTickR,
    progress,
  ]);

  const activeStroke = "var(--ui-accent)";
  const tickStroke =
    variant === "accent" ? "var(--ui-accent)" : "var(--ui-cta-bg)";

  const contextValue = useMemo<RadialSliderContextValue>(
    () => ({
      value: currentValue,
      formattedValue,
      min,
      max: safeMax,
      step: safeStep,
      variant,
      disabled,
      readOnly,
      isDragging,
      label,
    }),
    [
      currentValue,
      formattedValue,
      min,
      safeMax,
      safeStep,
      variant,
      disabled,
      readOnly,
      isDragging,
      label,
    ]
  );

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      dialRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as { current: HTMLDivElement | null }).current = node;
      }
    },
    [ref]
  );

  const knobScale = shouldReduceMotion
    ? 1
    : isDragging
      ? 0.985
      : isHovered
        ? 1.01
        : 1;

  return (
    <RadialSliderContext.Provider value={contextValue}>
      <div
        ref={setMergedRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        data-slot="radial-slider-root"
        data-state={isDragging ? "active" : "idle"}
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        aria-valuemin={min}
        aria-valuemax={safeMax}
        aria-valuenow={currentValue}
        aria-valuetext={formattedValue}
        aria-label={label}
        aria-labelledby={!label && children ? labelId : undefined}
        aria-disabled={disabled || undefined}
        aria-readonly={readOnly || undefined}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        style={{ width: size, height: size }}
        className={cn(
          "group/dial relative isolate inline-flex shrink-0 items-center justify-center rounded-full select-none touch-none outline-none",
          "focus-visible:shadow-[0_0_0_2px_var(--ui-tile),0_0_0_4px_var(--ui-focus-ring)]",
          disabled
            ? "opacity-50 cursor-not-allowed"
            : readOnly
              ? "cursor-default"
              : isDragging
                ? "cursor-grabbing"
                : "cursor-grab",
          className
        )}
        {...rest}
      >
        {/* Concentric SVG Ticks, Arc Track, Value Fill & Edge Indicator */}
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
          className="pointer-events-none block overflow-visible"
        >
          {tickNodes.map((t, i) => (
            <line
              key={i}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.active ? tickStroke : "var(--ui-hairline-strong)"}
              strokeWidth={i % 4 === 0 ? 1.5 : 1}
              strokeLinecap="round"
              style={{
                opacity: t.active ? 0.9 : 0.45,
                transition: isDragging
                  ? "none"
                  : "stroke var(--ui-dur-fast) var(--ui-ease), opacity var(--ui-dur-fast) var(--ui-ease)",
              }}
            />
          ))}

          {trackPath ? (
            <path
              d={trackPath}
              fill="none"
              stroke="var(--ui-slider-rail)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          ) : null}

          {activePath ? (
            <path
              d={activePath}
              fill="none"
              stroke={activeStroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          ) : null}

          <circle
            cx={thumbPoint.x}
            cy={thumbPoint.y}
            r={6.5}
            fill="var(--ui-slider-thumb-bg)"
            stroke={isDragging ? "var(--ui-accent)" : "var(--ui-hairline-strong)"}
            strokeWidth={isDragging ? 1.75 : 1}
          />
        </svg>

        {/* Central Milled Knob (strictly centered) */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <motion.div
            aria-hidden="true"
            animate={{ scale: knobScale }}
            transition={UI_TRANSITION.fast}
            style={{
              width: knobSize,
              height: knobSize,
              background: "var(--ui-dial-knob-bg)",
              boxShadow: "var(--ui-dial-knob-shadow)",
            }}
            className="relative rounded-full"
          >
            <span
              style={{
                left: pipPoint.x,
                top: pipPoint.y,
                backgroundColor: activeStroke,
              }}
              className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-80"
            />
          </motion.div>
        </div>

        {/* Center Readout Slot */}
        <div
          id={labelId}
          className="pointer-events-none absolute inset-0 z-[2] flex flex-col items-center justify-center px-6 text-center"
        >
          {children ?? (
            <RadialSliderCenter>
              <RadialSliderValue />
              {label ? <RadialSliderLabel>{label}</RadialSliderLabel> : null}
            </RadialSliderCenter>
          )}
        </div>

        {name ? (
          <input
            type="hidden"
            name={name}
            value={currentValue}
            disabled={disabled}
          />
        ) : null}
      </div>
    </RadialSliderContext.Provider>
  );
}

export function RadialSliderCenter({
  className,
  ref,
  ...rest
}: RadialSliderCenterProps) {
  return (
    <div
      ref={ref}
      data-slot="radial-slider-center"
      className={cn("flex flex-col items-center justify-center", className)}
      {...rest}
    />
  );
}

export function RadialSliderValue({
  children,
  className,
  ref,
  ...rest
}: RadialSliderValueProps) {
  const ctx = useRadialSliderContext("RadialSlider.Value");

  return (
    <output
      ref={ref}
      data-slot="radial-slider-value"
      aria-live="off"
      className={cn(
        "font-mono text-[18px] font-medium leading-none text-[var(--ui-fg)] tabular-nums whitespace-nowrap",
        ctx.disabled && "text-[var(--ui-fg-disabled)]",
        className
      )}
      {...rest}
    >
      {children ? children(ctx.value, ctx.formattedValue) : ctx.formattedValue}
    </output>
  );
}

export function RadialSliderLabel({
  className,
  children,
  ref,
  ...rest
}: RadialSliderLabelProps) {
  const ctx = useRadialSliderContext("RadialSlider.Label");

  return (
    <span
      ref={ref}
      data-slot="radial-slider-label"
      className={cn(
        "mt-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)] whitespace-nowrap",
        ctx.disabled && "text-[var(--ui-fg-disabled)]",
        className
      )}
      {...rest}
    >
      {children ?? ctx.label}
    </span>
  );
}

export const RadialSlider = {
  Root: RadialSliderRoot,
  Center: RadialSliderCenter,
  Value: RadialSliderValue,
  Label: RadialSliderLabel,
};
