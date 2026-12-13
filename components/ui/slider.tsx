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
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  clamp,
  getDecimalPrecision,
  snapToStep,
  valueToPercent,
} from "@/lib/math";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type SliderOrientation = "horizontal" | "vertical";
export type SliderVariant = "monochrome" | "accent";
export type SliderTooltipVisibility = "auto" | "dragging" | "always";

export interface SliderRootProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "value"
  > {
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  onValueCommit?: (value: number[]) => void;
  min?: number;
  max?: number;
  step?: number;
  minStepsBetweenThumbs?: number;
  orientation?: SliderOrientation;
  variant?: SliderVariant;
  disabled?: boolean;
  readOnly?: boolean;
  inverted?: boolean;
  name?: string;
  formatValue?: (value: number) => string;
}

export interface SliderHeaderProps extends React.ComponentProps<"div"> {}
export interface SliderLabelProps extends React.ComponentProps<"label"> {}
export interface SliderValueProps
  extends Omit<React.ComponentProps<"output">, "children"> {
  separator?: string;
  children?: (values: number[], formatted: string[]) => React.ReactNode;
}
export interface SliderControlProps extends React.ComponentProps<"div"> {}
export interface SliderTrackProps extends React.ComponentProps<"div"> {}
export interface SliderRangeProps extends React.ComponentProps<"div"> {}
export interface SliderThumbProps extends React.ComponentProps<"div"> {
  index?: number;
}
export interface SliderTooltipProps extends React.ComponentProps<"div"> {
  visibility?: SliderTooltipVisibility;
}
export interface SliderTicksProps extends React.ComponentProps<"div"> {
  marks?: number[];
  count?: number;
  showLabels?: boolean;
  interactive?: boolean;
}
export interface SliderInputsProps extends React.ComponentProps<"div"> {
  labels?: string[];
  prefix?: string;
  suffix?: string;
}

interface SliderContextValue {
  values: number[];
  min: number;
  max: number;
  step: number;
  minStepsBetweenThumbs: number;
  orientation: SliderOrientation;
  variant: SliderVariant;
  disabled: boolean;
  readOnly: boolean;
  inverted: boolean;
  formatValue: (value: number) => string;
  labelId: string;
  hasLabel: boolean;
  setHasLabel: (has: boolean) => void;
  isDragging: boolean;
  activeThumbIndex: number | null;
  lastInteractedIndex: number;
  setActiveThumbIndex: (idx: number | null) => void;
  setLastInteractedIndex: (idx: number) => void;
  setIsDragging: (dragging: boolean) => void;
  updateThumbValue: (index: number, rawValue: number, commit?: boolean) => void;
  commitCurrentValues: () => void;
  getThumbBounds: (index: number) => [number, number];
  jumpClosestThumbTo: (rawValue: number, commit?: boolean) => number;
  axisRef: React.RefObject<HTMLDivElement | null>;
}

interface SliderThumbContextValue {
  index: number;
  value: number;
  formattedValue: string;
  isHovered: boolean;
  isFocused: boolean;
  isDragging: boolean;
}

const SliderContext = createContext<SliderContextValue | null>(null);
const SliderThumbContext = createContext<SliderThumbContextValue | null>(null);

function useSliderContext(component: string): SliderContextValue {
  const ctx = useContext(SliderContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Slider.Root>`);
  }
  return ctx;
}

function defaultFormatValue(value: number): string {
  return String(value);
}

function arraysEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

function normalizeValues(
  input: number[] | undefined,
  min: number,
  max: number,
  step: number,
  minStepsBetweenThumbs: number
): number[] {
  const raw = input && input.length > 0 ? input : [min];
  const minGap = Math.max(0, minStepsBetweenThumbs) * (step > 0 ? step : 1);
  const precision = Math.max(getDecimalPrecision(step), getDecimalPrecision(min));

  const sorted = raw
    .map((v) => snapToStep(v, min, max, step))
    .sort((a, b) => a - b);

  if (sorted.length <= 1 || minGap <= 0) {
    return sorted;
  }

  const out = [...sorted];
  for (let i = 1; i < out.length; i++) {
    const lowerBound = Number((out[i - 1] + minGap).toFixed(precision));
    if (out[i] < lowerBound) {
      out[i] = snapToStep(lowerBound, min, max, step);
    }
  }
  for (let i = out.length - 2; i >= 0; i--) {
    const upperBound = Number((out[i + 1] - minGap).toFixed(precision));
    if (out[i] > upperBound) {
      out[i] = snapToStep(upperBound, min, max, step);
    }
  }
  return out;
}

export function SliderRoot({
  value,
  defaultValue = [0],
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  minStepsBetweenThumbs = 0,
  orientation = "horizontal",
  variant = "monochrome",
  disabled = false,
  readOnly = false,
  inverted = false,
  name,
  formatValue = defaultFormatValue,
  className,
  children,
  ref,
  ...rest
}: SliderRootProps) {
  const safeMax = max < min ? min : max;
  const safeStep = step > 0 ? step : 1;

  const normalizedDefault = useMemo(
    () => normalizeValues(defaultValue, min, safeMax, safeStep, minStepsBetweenThumbs),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const normalizedProp = useMemo(
    () =>
      value !== undefined
        ? normalizeValues(value, min, safeMax, safeStep, minStepsBetweenThumbs)
        : undefined,
    [value, min, safeMax, safeStep, minStepsBetweenThumbs]
  );

  const [rawValues, setRawValues] = useControllableState<number[]>({
    prop: normalizedProp,
    defaultProp: normalizedDefault,
    onChange: onValueChange,
  });

  const values = useMemo(
    () => normalizeValues(rawValues, min, safeMax, safeStep, minStepsBetweenThumbs),
    [rawValues, min, safeMax, safeStep, minStepsBetweenThumbs]
  );

  const valuesRef = useRef(values);
  valuesRef.current = values;

  const onValueCommitRef = useRef(onValueCommit);
  onValueCommitRef.current = onValueCommit;

  const [isDragging, setIsDragging] = useState(false);
  const [activeThumbIndex, setActiveThumbIndex] = useState<number | null>(null);
  const [lastInteractedIndex, setLastInteractedIndex] = useState(0);
  const [hasLabel, setHasLabel] = useState(false);

  const labelId = useId();
  const axisRef = useRef<HTMLDivElement | null>(null);

  const minGap = useMemo(
    () => Math.max(0, minStepsBetweenThumbs) * safeStep,
    [minStepsBetweenThumbs, safeStep]
  );

  const getThumbBounds = useCallback(
    (index: number): [number, number] => {
      const current = valuesRef.current;
      const precision = Math.max(
        getDecimalPrecision(safeStep),
        getDecimalPrecision(min)
      );
      const lower =
        index > 0
          ? Number((current[index - 1] + minGap).toFixed(precision))
          : min;
      const upper =
        index < current.length - 1
          ? Number((current[index + 1] - minGap).toFixed(precision))
          : safeMax;

      return [clamp(lower, min, safeMax), clamp(upper, min, safeMax)];
    },
    [min, safeMax, safeStep, minGap]
  );

  const commitCurrentValues = useCallback(() => {
    onValueCommitRef.current?.([...valuesRef.current]);
  }, []);

  const updateThumbValue = useCallback(
    (index: number, rawValue: number, commit = false) => {
      if (disabled || readOnly) return;
      const current = valuesRef.current;
      if (index < 0 || index >= current.length) return;

      const [lower, upper] = getThumbBounds(index);
      const clampedRaw = clamp(rawValue, lower, upper);
      const snapped = clamp(snapToStep(clampedRaw, min, safeMax, safeStep), lower, upper);

      const next = [...current];
      next[index] = snapped;

      const changed = !arraysEqual(current, next);
      if (changed) {
        valuesRef.current = next;
        setRawValues(next);
      }

      if (commit) {
        onValueCommitRef.current?.(changed ? next : [...current]);
      }
    },
    [disabled, readOnly, getThumbBounds, min, safeMax, safeStep, setRawValues]
  );

  const jumpClosestThumbTo = useCallback(
    (rawValue: number, commit = false): number => {
      const current = valuesRef.current;
      const snappedTarget = snapToStep(rawValue, min, safeMax, safeStep);

      let bestIndex = 0;
      let bestDistance = Infinity;

      for (let i = 0; i < current.length; i++) {
        const dist = Math.abs(current[i] - snappedTarget);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestIndex = i;
        } else if (Math.abs(dist - bestDistance) < 1e-9) {
          if (snappedTarget >= current[i]) {
            bestIndex = i;
          }
        }
      }

      if (!disabled && !readOnly) {
        updateThumbValue(bestIndex, rawValue, commit);
      }
      return bestIndex;
    },
    [disabled, readOnly, min, safeMax, safeStep, updateThumbValue]
  );

  const contextValue = useMemo<SliderContextValue>(
    () => ({
      values,
      min,
      max: safeMax,
      step: safeStep,
      minStepsBetweenThumbs,
      orientation,
      variant,
      disabled,
      readOnly,
      inverted,
      formatValue,
      labelId,
      hasLabel,
      setHasLabel,
      isDragging,
      activeThumbIndex,
      lastInteractedIndex,
      setActiveThumbIndex,
      setLastInteractedIndex,
      setIsDragging,
      updateThumbValue,
      commitCurrentValues,
      getThumbBounds,
      jumpClosestThumbTo,
      axisRef,
    }),
    [
      values,
      min,
      safeMax,
      safeStep,
      minStepsBetweenThumbs,
      orientation,
      variant,
      disabled,
      readOnly,
      inverted,
      formatValue,
      labelId,
      hasLabel,
      isDragging,
      activeThumbIndex,
      lastInteractedIndex,
      updateThumbValue,
      commitCurrentValues,
      getThumbBounds,
      jumpClosestThumbTo,
    ]
  );

  return (
    <SliderContext.Provider value={contextValue}>
      <div
        ref={ref}
        data-slot="slider-root"
        data-orientation={orientation}
        data-state={isDragging ? "active" : "idle"}
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        className={cn(
          "relative flex flex-col gap-3",
          orientation === "vertical" && "items-center",
          disabled && "opacity-50 cursor-not-allowed",
          className
        )}
        {...rest}
      >
        {children}
        {name
          ? values.map((val, idx) => (
              <input
                key={idx}
                type="hidden"
                name={values.length > 1 ? `${name}[]` : name}
                value={val}
                disabled={disabled}
              />
            ))
          : null}
      </div>
    </SliderContext.Provider>
  );
}

export function SliderHeader({
  className,
  ref,
  ...rest
}: SliderHeaderProps) {
  return (
    <div
      ref={ref}
      data-slot="slider-header"
      className={cn("flex w-full items-baseline justify-between gap-3", className)}
      {...rest}
    />
  );
}

export function SliderLabel({
  className,
  id,
  ref,
  ...rest
}: SliderLabelProps) {
  const ctx = useSliderContext("Slider.Label");
  const resolvedId = id ?? ctx.labelId;

  useEffect(() => {
    ctx.setHasLabel(true);
    return () => ctx.setHasLabel(false);
  }, [ctx]);

  return (
    <label
      ref={ref}
      id={resolvedId}
      data-slot="slider-label"
      data-disabled={ctx.disabled ? "" : undefined}
      className={cn(
        "text-[14px] font-medium leading-none text-[var(--ui-fg-secondary)] select-none",
        ctx.disabled && "text-[var(--ui-fg-disabled)]",
        className
      )}
      {...rest}
    />
  );
}

export function SliderValue({
  separator = " – ",
  children,
  className,
  ref,
  ...rest
}: SliderValueProps) {
  const ctx = useSliderContext("Slider.Value");
  const formatted = useMemo(
    () => ctx.values.map((v) => ctx.formatValue(v)),
    [ctx.values, ctx.formatValue]
  );

  return (
    <output
      ref={ref}
      data-slot="slider-value"
      aria-live="off"
      className={cn(
        "font-mono text-[14px] font-medium leading-none text-[var(--ui-fg)] tabular-nums",
        ctx.disabled && "text-[var(--ui-fg-disabled)]",
        className
      )}
      {...rest}
    >
      {children ? children(ctx.values, formatted) : formatted.join(separator)}
    </output>
  );
}

export function SliderControl({
  className,
  children,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...rest
}: SliderControlProps) {
  const ctx = useSliderContext("Slider.Control");
  const localRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(localRef, ref);

  const dragStateRef = useRef<{
    pointerId: number | null;
    thumbIndex: number;
    tiedIndices: number[] | null;
    startClientPos: number;
  } | null>(null);

  const getValueFromClientPoint = useCallback(
    (clientX: number, clientY: number): number => {
      const el = ctx.axisRef.current ?? localRef.current;
      if (!el) return ctx.min;
      const rect = el.getBoundingClientRect();

      let ratio: number;
      if (ctx.orientation === "vertical") {
        const height = rect.height || 1;
        ratio = (rect.bottom - clientY) / height;
      } else {
        const width = rect.width || 1;
        ratio = (clientX - rect.left) / width;
      }

      if (ctx.inverted) {
        ratio = 1 - ratio;
      }

      const clampedRatio = clamp(ratio, 0, 1);
      return ctx.min + clampedRatio * (ctx.max - ctx.min);
    },
    [ctx.axisRef, ctx.orientation, ctx.inverted, ctx.min, ctx.max]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || ctx.disabled || ctx.readOnly) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    const target = e.target as HTMLElement | null;
    const thumbEl = target?.closest<HTMLElement>('[data-slot="slider-thumb"]');

    e.currentTarget.setPointerCapture(e.pointerId);
    const clientPos =
      ctx.orientation === "vertical" ? e.clientY : e.clientX;

    if (thumbEl && thumbEl.dataset.thumbIndex !== undefined) {
      const idx = parseInt(thumbEl.dataset.thumbIndex, 10);
      const val = ctx.values[idx];
      const tiedIndices: number[] = [];
      for (let i = 0; i < ctx.values.length; i++) {
        if (Math.abs(ctx.values[i] - val) < 1e-9) {
          tiedIndices.push(i);
        }
      }

      dragStateRef.current = {
        pointerId: e.pointerId,
        thumbIndex: idx,
        tiedIndices: tiedIndices.length > 1 ? tiedIndices : null,
        startClientPos: clientPos,
      };
      ctx.setActiveThumbIndex(idx);
      ctx.setLastInteractedIndex(idx);
      ctx.setIsDragging(true);
      thumbEl.focus({ preventScroll: true });
    } else {
      const pointerVal = getValueFromClientPoint(e.clientX, e.clientY);
      const chosenIdx = ctx.jumpClosestThumbTo(pointerVal, false);
      dragStateRef.current = {
        pointerId: e.pointerId,
        thumbIndex: chosenIdx,
        tiedIndices: null,
        startClientPos: clientPos,
      };
      ctx.setActiveThumbIndex(chosenIdx);
      ctx.setLastInteractedIndex(chosenIdx);
      ctx.setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const currentPos =
      ctx.orientation === "vertical" ? e.clientY : e.clientX;

    if (drag.tiedIndices && drag.tiedIndices.length > 1) {
      const deltaPx = currentPos - drag.startClientPos;
      if (Math.abs(deltaPx) < 1) {
        return;
      }

      const movingPositiveAxis =
        ctx.orientation === "vertical" ? deltaPx < 0 : deltaPx > 0;
      const movingTowardHigherValue = ctx.inverted
        ? !movingPositiveAxis
        : movingPositiveAxis;

      const resolvedIdx = movingTowardHigherValue
        ? drag.tiedIndices[drag.tiedIndices.length - 1]
        : drag.tiedIndices[0];

      drag.thumbIndex = resolvedIdx;
      drag.tiedIndices = null;
      ctx.setActiveThumbIndex(resolvedIdx);
      ctx.setLastInteractedIndex(resolvedIdx);
    }

    const pointerVal = getValueFromClientPoint(e.clientX, e.clientY);
    ctx.updateThumbValue(drag.thumbIndex, pointerVal, false);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    dragStateRef.current = null;
    ctx.setActiveThumbIndex(null);
    ctx.setIsDragging(false);
    ctx.commitCurrentValues();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(e);
    finishDrag(e);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerCancel?.(e);
    finishDrag(e);
  };

  return (
    <div
      ref={mergedRef}
      data-slot="slider-control"
      data-orientation={ctx.orientation}
      data-state={ctx.isDragging ? "active" : "idle"}
      data-disabled={ctx.disabled ? "" : undefined}
      data-readonly={ctx.readOnly ? "" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      className={cn(
        "relative isolate flex items-center touch-none select-none",
        ctx.orientation === "horizontal"
          ? "w-full h-7 px-[10px] [@media(pointer:coarse)]:h-11"
          : "h-48 w-7 py-[10px] [@media(pointer:coarse)]:w-11 flex-col justify-center",
        ctx.disabled ? "cursor-not-allowed" : ctx.readOnly ? "cursor-default" : "cursor-pointer",
        className
      )}
      {...rest}
    >
      <div
        ref={ctx.axisRef}
        className={cn(
          "relative flex items-center",
          ctx.orientation === "horizontal"
            ? "h-full w-full"
            : "h-full w-full flex-col justify-center"
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function SliderTrack({
  className,
  children,
  ref,
  ...rest
}: SliderTrackProps) {
  const ctx = useSliderContext("Slider.Track");

  return (
    <div
      ref={ref}
      data-slot="slider-track"
      data-orientation={ctx.orientation}
      data-disabled={ctx.disabled ? "" : undefined}
      className={cn(
        "relative overflow-hidden rounded-[var(--ui-radius-pill)] bg-[var(--ui-slider-rail)]",
        ctx.orientation === "horizontal" ? "h-1.5 w-full" : "w-1.5 h-full",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function SliderRange({
  className,
  style,
  ref,
  ...rest
}: SliderRangeProps) {
  const ctx = useSliderContext("Slider.Range");

  const startPercent =
    ctx.values.length > 1
      ? valueToPercent(ctx.values[0], ctx.min, ctx.max)
      : 0;
  const endPercent = valueToPercent(
    ctx.values[ctx.values.length - 1],
    ctx.min,
    ctx.max
  );

  const rangeStyle: React.CSSProperties =
    ctx.orientation === "horizontal"
      ? ctx.inverted
        ? {
            right: `${startPercent}%`,
            width: `${Math.max(0, endPercent - startPercent)}%`,
          }
        : {
            left: `${startPercent}%`,
            width: `${Math.max(0, endPercent - startPercent)}%`,
          }
      : ctx.inverted
        ? {
            top: `${startPercent}%`,
            height: `${Math.max(0, endPercent - startPercent)}%`,
          }
        : {
            bottom: `${startPercent}%`,
            height: `${Math.max(0, endPercent - startPercent)}%`,
          };

  return (
    <div
      ref={ref}
      data-slot="slider-range"
      data-orientation={ctx.orientation}
      data-variant={ctx.variant}
      data-state={ctx.isDragging ? "active" : "idle"}
      style={{ ...rangeStyle, ...style }}
      className={cn(
        "absolute rounded-[var(--ui-radius-pill)]",
        ctx.orientation === "horizontal" ? "inset-y-0" : "inset-x-0",
        "bg-[var(--ui-accent)]",
        ctx.isDragging
          ? "transition-none"
          : "transition-[left,right,top,bottom,width,height] duration-[var(--ui-dur-base)] ease-[var(--ui-ease)]",
        className
      )}
      {...rest}
    />
  );
}

export function SliderThumb({
  index = 0,
  className,
  style,
  children,
  ref,
  onKeyDown,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: SliderThumbProps) {
  const ctx = useSliderContext("Slider.Thumb");
  const shouldReduceMotion = useReducedMotion();

  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const currentValue = ctx.values[index] ?? ctx.min;
  const [effectiveMin, effectiveMax] = ctx.getThumbBounds(index);
  const percent = valueToPercent(currentValue, ctx.min, ctx.max);
  const isThisDragging = ctx.isDragging && ctx.activeThumbIndex === index;

  // Strictly scoped local z-index inside isolated Slider.Control
  const zIndexClass = isThisDragging
    ? "z-[3]"
    : ctx.lastInteractedIndex === index
      ? "z-[2]"
      : "z-[1]";

  const posStyle: React.CSSProperties =
    ctx.orientation === "horizontal"
      ? ctx.inverted
        ? { right: `${percent}%`, transform: "translate(50%, -50%)" }
        : { left: `${percent}%`, transform: "translate(-50%, -50%)" }
      : ctx.inverted
        ? { top: `${percent}%`, transform: "translate(-50%, -50%)" }
        : { bottom: `${percent}%`, transform: "translate(-50%, 50%)" };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || ctx.disabled || ctx.readOnly) return;

    const dirMultiplier = ctx.inverted ? -1 : 1;
    const largeStep = ctx.step * 10;
    let nextValue: number | null = null;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        nextValue =
          currentValue + (e.shiftKey ? largeStep : ctx.step) * dirMultiplier;
        break;
      case "ArrowLeft":
      case "ArrowDown":
        nextValue =
          currentValue - (e.shiftKey ? largeStep : ctx.step) * dirMultiplier;
        break;
      case "PageUp":
        nextValue = currentValue + largeStep * dirMultiplier;
        break;
      case "PageDown":
        nextValue = currentValue - largeStep * dirMultiplier;
        break;
      case "Home":
        nextValue = effectiveMin;
        break;
      case "End":
        nextValue = effectiveMax;
        break;
      default:
        return;
    }

    e.preventDefault();
    ctx.setLastInteractedIndex(index);
    ctx.updateThumbValue(index, nextValue, true);
  };

  const thumbContextValue = useMemo<SliderThumbContextValue>(
    () => ({
      index,
      value: currentValue,
      formattedValue: ctx.formatValue(currentValue),
      isHovered,
      isFocused,
      isDragging: isThisDragging,
    }),
    [index, currentValue, ctx, isHovered, isFocused, isThisDragging]
  );

  const targetScale = shouldReduceMotion
    ? 1
    : isThisDragging
      ? 1.12
      : isHovered
        ? 1.06
        : 1;

  return (
    <SliderThumbContext.Provider value={thumbContextValue}>
      <div
        ref={ref}
        role="slider"
        tabIndex={ctx.disabled ? -1 : 0}
        data-slot="slider-thumb"
        data-thumb-index={index}
        data-orientation={ctx.orientation}
        data-state={isThisDragging ? "active" : "idle"}
        data-variant={ctx.variant}
        data-disabled={ctx.disabled ? "" : undefined}
        data-readonly={ctx.readOnly ? "" : undefined}
        aria-valuemin={effectiveMin}
        aria-valuemax={effectiveMax}
        aria-valuenow={currentValue}
        aria-valuetext={ctx.formatValue(currentValue)}
        aria-orientation={ctx.orientation}
        aria-disabled={ctx.disabled || undefined}
        aria-readonly={ctx.readOnly || undefined}
        aria-labelledby={ctx.hasLabel ? ctx.labelId : undefined}
        style={{ ...posStyle, ...style }}
        onKeyDown={handleKeyDown}
        onFocus={(e) => {
          onFocus?.(e);
          setIsFocused(true);
          ctx.setLastInteractedIndex(index);
        }}
        onBlur={(e) => {
          onBlur?.(e);
          setIsFocused(false);
        }}
        onPointerEnter={(e) => {
          onPointerEnter?.(e);
          setIsHovered(true);
        }}
        onPointerLeave={(e) => {
          onPointerLeave?.(e);
          setIsHovered(false);
        }}
        className={cn(
          "group/thumb absolute flex items-center justify-center rounded-full outline-none",
          "before:content-[''] before:absolute before:-inset-[10px] before:rounded-full",
          ctx.orientation === "horizontal" ? "top-1/2" : "left-1/2",
          zIndexClass,
          ctx.isDragging
            ? "transition-none"
            : "transition-[left,right,top,bottom] duration-[var(--ui-dur-base)] ease-[var(--ui-ease)]",
          ctx.disabled
            ? "cursor-not-allowed"
            : isThisDragging
              ? "cursor-grabbing"
              : "cursor-grab",
          className
        )}
        {...rest}
      >
        <motion.span
          aria-hidden="true"
          animate={{ scale: targetScale }}
          transition={UI_TRANSITION.fast}
          className={cn(
            "block size-5 rounded-full transition-shadow duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            "bg-[var(--ui-slider-thumb-bg)]",
            isThisDragging || isFocused
              ? "shadow-[var(--ui-slider-thumb-shadow),inset_0_0_0_2px_var(--ui-accent)]"
              : "shadow-[var(--ui-slider-thumb-shadow)]",
            "group-focus-visible/thumb:shadow-[0_0_0_2px_var(--ui-tile),0_0_0_4px_var(--ui-focus-ring)]"
          )}
        />
        {children}
      </div>
    </SliderThumbContext.Provider>
  );
}

export function SliderTooltip({
  visibility = "auto",
  className,
  children,
  ref,
  ...rest
}: SliderTooltipProps) {
  const sliderCtx = useSliderContext("Slider.Tooltip");
  const thumbCtx = useContext(SliderThumbContext);
  const shouldReduceMotion = useReducedMotion();

  if (!thumbCtx) {
    throw new Error("<Slider.Tooltip> must be rendered inside <Slider.Thumb>");
  }

  const isVisible =
    visibility === "always" ||
    (visibility === "dragging" && thumbCtx.isDragging) ||
    (visibility === "auto" &&
      (thumbCtx.isDragging || thumbCtx.isHovered || thumbCtx.isFocused));

  const isVertical = sliderCtx.orientation === "vertical";

  const initialAnim = shouldReduceMotion
    ? { opacity: 0 }
    : isVertical
      ? { opacity: 0, x: -4, scale: 0.96 }
      : { opacity: 0, y: 4, scale: 0.96 };

  const enterAnim = shouldReduceMotion
    ? { opacity: 1 }
    : isVertical
      ? { opacity: 1, x: 0, scale: 1 }
      : { opacity: 1, y: 0, scale: 1 };

  const exitAnim = shouldReduceMotion
    ? { opacity: 0 }
    : isVertical
      ? { opacity: 0, x: -4, scale: 0.96 }
      : { opacity: 0, y: 4, scale: 0.96 };

  const posWrapClass = isVertical
    ? "right-full mr-3 top-1/2 -translate-y-1/2"
    : "bottom-full mb-2.5 left-1/2 -translate-x-1/2";

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-[var(--ui-z-tooltip)]",
        posWrapClass
      )}
    >
      <AnimatePresence>
        {isVisible ? (
          <motion.div
            ref={ref}
            data-slot="slider-tooltip"
            initial={initialAnim}
            animate={{ ...enterAnim, transition: UI_TRANSITION.base }}
            exit={{ ...exitAnim, transition: UI_TRANSITION.baseExit }}
            className={cn(
              "whitespace-nowrap",
              "rounded-[var(--ui-radius-sm)] border border-[var(--ui-hairline-strong)]",
              "bg-[var(--ui-overlay)] px-2.5 py-1 text-[11px] font-medium leading-none",
              "font-mono text-[var(--ui-fg)] tabular-nums",
              "shadow-[var(--ui-overlay-shadow)] backdrop-blur-md",
              className
            )}
            {...(rest as Record<string, unknown>)}
          >
            {children ?? thumbCtx.formattedValue}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SliderTicks({
  marks,
  count = 5,
  showLabels = true,
  interactive = true,
  className,
  ref,
  ...rest
}: SliderTicksProps) {
  const ctx = useSliderContext("Slider.Ticks");

  const tickValues = useMemo(() => {
    if (marks && marks.length > 0) {
      return marks;
    }
    const safeCount = Math.max(2, count);
    const arr: number[] = [];
    for (let i = 0; i < safeCount; i++) {
      const raw = ctx.min + ((ctx.max - ctx.min) * i) / (safeCount - 1);
      arr.push(snapToStep(raw, ctx.min, ctx.max, ctx.step));
    }
    return arr;
  }, [marks, count, ctx.min, ctx.max, ctx.step]);

  const minActive = ctx.values.length > 1 ? ctx.values[0] : ctx.min;
  const maxActive = ctx.values[ctx.values.length - 1];
  const isHorizontal = ctx.orientation === "horizontal";

  return (
    <div
      ref={ref}
      data-slot="slider-ticks"
      data-orientation={ctx.orientation}
      className={cn(
        "select-none",
        isHorizontal ? "w-full px-[10px]" : "h-48 py-[10px] ml-1",
        className
      )}
      {...rest}
    >
      <div className={cn("relative", isHorizontal ? "w-full h-6" : "h-full w-10")}>
        {tickValues.map((mark, idx) => {
          const percent = valueToPercent(mark, ctx.min, ctx.max);
          const isFirst = idx === 0;
          const isLast = idx === tickValues.length - 1;
          const inRange = mark >= minActive - 1e-9 && mark <= maxActive + 1e-9;

          const posStyle: React.CSSProperties = isHorizontal
            ? ctx.inverted
              ? { right: `${percent}%` }
              : { left: `${percent}%` }
            : ctx.inverted
              ? { top: `${percent}%` }
              : { bottom: `${percent}%` };

          const labelAlignClass = isHorizontal
            ? isFirst
              ? ctx.inverted
                ? "-translate-x-full"
                : "translate-x-0"
              : isLast
                ? ctx.inverted
                  ? "translate-x-0"
                  : "-translate-x-full"
                : "-translate-x-1/2"
            : ctx.inverted
              ? "-translate-y-1/2"
              : "translate-y-1/2";

          const notchAlignClass = isHorizontal
            ? isFirst
              ? "translate-x-0"
              : isLast
                ? "-translate-x-full"
                : "-translate-x-1/2"
            : ctx.inverted
              ? "-translate-y-1/2"
              : "translate-y-1/2";

          const canClick = interactive && !ctx.disabled && !ctx.readOnly;

          return (
            <button
              key={`${mark}-${idx}`}
              type="button"
              disabled={!canClick}
              tabIndex={-1}
              onClick={() => {
                if (!canClick) return;
                const chosenIdx = ctx.jumpClosestThumbTo(mark, true);
                ctx.setLastInteractedIndex(chosenIdx);
              }}
              style={posStyle}
              className={cn(
                "group/tick absolute flex flex-col items-start p-0 border-0 bg-transparent outline-none",
                isHorizontal ? "top-0" : "left-0 flex-row items-center gap-1.5",
                canClick ? "cursor-pointer" : "cursor-default"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "block transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                  isHorizontal ? "w-px h-1.5" : "h-px w-1.5",
                  notchAlignClass,
                  inRange
                    ? ctx.variant === "accent"
                      ? "bg-[var(--ui-accent-active)]"
                      : "bg-[var(--ui-cta-bg)]"
                    : "bg-[var(--ui-hairline-strong)]"
                )}
              />
              {showLabels ? (
                <span
                  className={cn(
                    "font-mono text-[11px] leading-none tabular-nums whitespace-nowrap",
                    "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                    isHorizontal ? "mt-1.5" : "",
                    labelAlignClass,
                    inRange
                      ? "text-[var(--ui-fg-secondary)]"
                      : "text-[var(--ui-fg-muted)]",
                    canClick && "group-hover/tick:text-[var(--ui-fg)]"
                  )}
                >
                  {ctx.formatValue(mark)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SyncedNumericFieldProps {
  index: number;
  value: number;
  label?: string;
  prefix?: string;
  suffix?: string;
  disabled: boolean;
  readOnly: boolean;
  onCommitValue: (index: number, raw: number) => void;
}

function SyncedNumericField({
  index,
  value,
  label,
  prefix,
  suffix,
  disabled,
  readOnly,
  onCommitValue,
}: SyncedNumericFieldProps) {
  const [draft, setDraft] = useState(String(value));
  const [isEditing, setIsEditing] = useState(false);
  const inputId = useId();

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(value));
    }
  }, [value, isEditing]);

  const commitDraft = () => {
    const cleaned = draft.replace(/,/g, "").trim();
    const parsed = Number(cleaned);
    if (cleaned !== "" && Number.isFinite(parsed)) {
      onCommitValue(index, parsed);
    } else {
      setDraft(String(value));
    }
    setIsEditing(false);
  };

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "flex h-[48px] items-center justify-between gap-2 px-4",
        "rounded-[var(--ui-radius-control)] bg-[var(--ui-card)]",
        "border border-transparent shadow-[var(--ui-input-shadow)]",
        "transition-[border-color,box-shadow] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        "focus-within:border-[var(--ui-focus-ring)] focus-within:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-text"
      )}
    >
      {label ? (
        <span className="shrink-0 text-[12px] font-medium text-[var(--ui-fg-muted)] select-none">
          {label}
        </span>
      ) : null}

      <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
        {prefix ? (
          <span className="font-mono text-[13px] text-[var(--ui-fg-muted)] select-none">
            {prefix}
          </span>
        ) : null}
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          readOnly={readOnly}
          value={isEditing ? draft : String(value)}
          onFocus={(e) => {
            setIsEditing(true);
            setDraft(String(value));
            e.currentTarget.select();
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitDraft();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              e.preventDefault();
              setDraft(String(value));
              setIsEditing(false);
              e.currentTarget.blur();
            }
          }}
          className={cn(
            "w-full min-w-0 bg-transparent text-right font-mono text-[14px] font-medium text-[var(--ui-fg)] tabular-nums outline-none",
            disabled && "cursor-not-allowed"
          )}
        />
        {suffix ? (
          <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] select-none">
            {suffix}
          </span>
        ) : null}
      </div>
    </label>
  );
}

export function SliderInputs({
  labels,
  prefix,
  suffix,
  className,
  ref,
  ...rest
}: SliderInputsProps) {
  const ctx = useSliderContext("Slider.Inputs");

  const handleCommit = useCallback(
    (index: number, raw: number) => {
      ctx.setLastInteractedIndex(index);
      ctx.updateThumbValue(index, raw, true);
    },
    [ctx]
  );

  const gridColsClass =
    ctx.values.length === 1
      ? "grid-cols-1 max-w-[200px]"
      : ctx.values.length === 2
        ? "grid-cols-2 max-w-[360px]"
        : "grid-cols-1 sm:grid-cols-3 max-w-[520px]";

  return (
    <div
      ref={ref}
      data-slot="slider-inputs"
      className={cn("grid w-full gap-3", gridColsClass, className)}
      {...rest}
    >
      {ctx.values.map((val, idx) => (
        <SyncedNumericField
          key={idx}
          index={idx}
          value={val}
          label={labels?.[idx] ?? (ctx.values.length > 1 ? `Value ${idx + 1}` : undefined)}
          prefix={prefix}
          suffix={suffix}
          disabled={ctx.disabled}
          readOnly={ctx.readOnly}
          onCommitValue={handleCommit}
        />
      ))}
    </div>
  );
}

export const Slider = {
  Root: SliderRoot,
  Header: SliderHeader,
  Label: SliderLabel,
  Value: SliderValue,
  Control: SliderControl,
  Track: SliderTrack,
  Range: SliderRange,
  Thumb: SliderThumb,
  Tooltip: SliderTooltip,
  Ticks: SliderTicks,
  Inputs: SliderInputs,
};
