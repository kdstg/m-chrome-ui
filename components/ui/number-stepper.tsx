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
import { ChevronDown, ChevronUp, Minus, MoveHorizontal, Plus } from "lucide-react";
import { motion, useAnimate, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_EASE } from "@/lib/motion";
import {
  clampValue,
  formatNumber,
  getStepPrecision,
  parseNumberInput,
  roundToPrecision,
  snapToStep,
  stepValue,
} from "@/lib/number";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type NumberStepperLayout = "split" | "stacked";
export type NumberStepperSize = "sm" | "md" | "lg";
export type NumberStepperVariant = "default" | "accent";
export type NumberStepperSurface = "recessed" | "elevated";
export type NumberStepperAccelerationTier = 0 | 1 | 2 | 3;

export interface NumberStepperRootProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  formatValue?: (value: number) => string;
  parseValue?: (raw: string) => number | null;
  layout?: NumberStepperLayout;
  size?: NumberStepperSize;
  variant?: NumberStepperVariant;
  surface?: NumberStepperSurface;
  accelerate?: boolean;
  scrub?: boolean;
  pixelsPerStep?: number;
  allowWheel?: boolean;
  onAccelerationTierChange?: (tier: NumberStepperAccelerationTier) => void;
}

export interface NumberStepperLabelProps extends React.ComponentProps<"label"> {
  scrub?: boolean;
  pixelsPerStep?: number;
}

export interface NumberStepperGroupProps extends React.ComponentProps<"div"> {}

export interface NumberStepperButtonProps
  extends React.ComponentProps<"button"> {}

export interface NumberStepperInputProps
  extends Omit<
    React.ComponentProps<"input">,
    "value" | "defaultValue" | "onChange" | "type" | "size"
  > {
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}

export interface NumberStepperAffixProps extends React.ComponentProps<"span"> {}

interface NumberStepperContextValue {
  value: number;
  formatted: string;
  min?: number;
  max?: number;
  step: number;
  precision?: number;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  layout: NumberStepperLayout;
  size: NumberStepperSize;
  variant: NumberStepperVariant;
  surface: NumberStepperSurface;
  accelerate: boolean;
  scrub: boolean;
  pixelsPerStep: number;
  allowWheel: boolean;
  inputId: string;
  stepVersion: number;
  isScrubbing: boolean;
  setIsScrubbing: (scrubbing: boolean) => void;
  latestValueRef: React.MutableRefObject<number>;
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  groupScopeRef: React.RefObject<HTMLDivElement | null>;
  triggerBoundaryNudge: (direction: 1 | -1) => void;
  commitNumericValue: (nextRaw: number, source?: "external" | "step" | "commit") => number;
  stepBy: (direction: 1 | -1, multiplier?: number, explicitStep?: number) => boolean;
  jumpToBoundary: (target: "min" | "max") => void;
  parseInputString: (raw: string) => number | null;
  formatNumericValue: (val: number) => string;
  getFineStep: () => number;
  setAccelerationTier: (tier: NumberStepperAccelerationTier) => void;
  atMin: boolean;
  atMax: boolean;
}

const NumberStepperContext = createContext<NumberStepperContextValue | null>(
  null
);

function useNumberStepperContext(componentName: string): NumberStepperContextValue {
  const ctx = useContext(NumberStepperContext);
  if (!ctx) {
    throw new Error(
      `${componentName} must be used within <NumberStepper.Root>.`
    );
  }
  return ctx;
}

export function NumberStepperRoot({
  value: valueProp,
  defaultValue,
  onValueChange,
  min,
  max,
  step = 1,
  precision,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  formatOptions,
  locale,
  formatValue,
  parseValue,
  layout = "split",
  size = "md",
  variant = "default",
  surface = "recessed",
  accelerate = true,
  scrub = false,
  pixelsPerStep = 6,
  allowWheel = true,
  onAccelerationTierChange,
  className,
  children,
  ref,
  ...rest
}: NumberStepperRootProps) {
  const inputId = useId();
  const shouldReduceMotion = useReducedMotion();
  const [groupScope, animateGroup] = useAnimate<HTMLDivElement>();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [stepVersion, setStepVersion] = useState(0);
  const lastTierRef = useRef<NumberStepperAccelerationTier>(0);

  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const fallbackInitial = clampValue(
    typeof defaultValue === "number" && Number.isFinite(defaultValue)
      ? defaultValue
      : typeof min === "number" && Number.isFinite(min)
      ? min
      : 0,
    min,
    max
  );

  const [rawValue, setRawValue] = useControllableState<number>({
    prop: valueProp,
    defaultProp: fallbackInitial,
    onChange: onValueChange,
  });

  const effectivePrecision = useMemo(() => {
    if (typeof precision === "number") {
      return Math.max(0, Math.min(12, Math.trunc(precision)));
    }
    return undefined;
  }, [precision]);

  const value = useMemo(() => {
    const p =
      effectivePrecision ??
      Math.max(
        getStepPrecision(safeStep),
        typeof min === "number" && Number.isFinite(min)
          ? getStepPrecision(min)
          : 0
      );
    return roundToPrecision(clampValue(rawValue, min, max), p);
  }, [rawValue, min, max, safeStep, effectivePrecision]);

  const latestValueRef = useRef<number>(value);
  latestValueRef.current = value;

  const formatNumericValue = useCallback(
    (num: number) =>
      formatNumber(num, {
        precision: effectivePrecision,
        formatOptions,
        locale,
        formatValue,
      }),
    [effectivePrecision, formatOptions, locale, formatValue]
  );

  const formatted = useMemo(
    () => formatNumericValue(value),
    [formatNumericValue, value]
  );

  const setAccelerationTier = useCallback(
    (tier: NumberStepperAccelerationTier) => {
      if (lastTierRef.current === tier) return;
      lastTierRef.current = tier;
      onAccelerationTierChange?.(tier);
    },
    [onAccelerationTierChange]
  );

  const triggerBoundaryNudge = useCallback(
    (direction: 1 | -1) => {
      if (shouldReduceMotion || !groupScope.current) return;
      const keyframes =
        direction === -1 ? [0, -3, 1.5, 0] : [0, 3, -1.5, 0];
      void animateGroup(
        groupScope.current,
        { x: keyframes },
        { duration: 0.22, ease: UI_EASE }
      );
    },
    [animateGroup, groupScope, shouldReduceMotion]
  );

  const commitNumericValue = useCallback(
    (
      nextRaw: number,
      source: "external" | "step" | "commit" = "commit"
    ): number => {
      const snapped = snapToStep(nextRaw, safeStep, min, effectivePrecision);
      const clamped = clampValue(snapped, min, max);
      const p =
        effectivePrecision ??
        Math.max(
          getStepPrecision(safeStep),
          getStepPrecision(clamped),
          typeof min === "number" && Number.isFinite(min)
            ? getStepPrecision(min)
            : 0
        );
      const finalVal = roundToPrecision(clamped, p);
      latestValueRef.current = finalVal;
      setRawValue(finalVal);
      if (source === "step" || source === "commit") {
        setStepVersion((v) => v + 1);
      }
      return finalVal;
    },
    [effectivePrecision, max, min, safeStep, setRawValue]
  );

  const stepBy = useCallback(
    (
      direction: 1 | -1,
      multiplier = 1,
      explicitStep?: number
    ): boolean => {
      if (disabled || readOnly) return false;
      const usedStep =
        typeof explicitStep === "number" && explicitStep > 0
          ? explicitStep
          : safeStep;
      const res = stepValue(
        latestValueRef.current,
        direction,
        usedStep,
        multiplier,
        min,
        max,
        effectivePrecision ??
          Math.max(
            getStepPrecision(usedStep * multiplier),
            getStepPrecision(safeStep),
            getStepPrecision(latestValueRef.current)
          )
      );

      if (res.hitBoundary) {
        triggerBoundaryNudge(direction);
        return false;
      }

      latestValueRef.current = res.value;
      setRawValue(res.value);
      setStepVersion((v) => v + 1);
      return true;
    },
    [
      disabled,
      effectivePrecision,
      max,
      min,
      readOnly,
      safeStep,
      setRawValue,
      triggerBoundaryNudge,
    ]
  );

  const jumpToBoundary = useCallback(
    (target: "min" | "max") => {
      if (disabled || readOnly) return;
      if (target === "min" && typeof min === "number" && Number.isFinite(min)) {
        if (latestValueRef.current <= min) {
          triggerBoundaryNudge(-1);
          return;
        }
        commitNumericValue(min, "step");
      } else if (
        target === "max" &&
        typeof max === "number" &&
        Number.isFinite(max)
      ) {
        if (latestValueRef.current >= max) {
          triggerBoundaryNudge(1);
          return;
        }
        commitNumericValue(max, "step");
      }
    },
    [commitNumericValue, disabled, max, min, readOnly, triggerBoundaryNudge]
  );

  const parseInputString = useCallback(
    (raw: string): number | null => {
      if (parseValue) return parseValue(raw);
      return parseNumberInput(raw);
    },
    [parseValue]
  );

  const getFineStep = useCallback((): number => {
    if (typeof effectivePrecision === "number") {
      if (effectivePrecision <= 0) return safeStep;
      const minUnit = 10 ** -effectivePrecision;
      return roundToPrecision(
        Math.max(safeStep * 0.1, minUnit),
        effectivePrecision
      );
    }
    const basePrecision = getStepPrecision(safeStep);
    if (basePrecision <= 0) return safeStep;
    const fine = safeStep * 0.1;
    return roundToPrecision(fine, Math.max(basePrecision + 1, getStepPrecision(fine)));
  }, [effectivePrecision, safeStep]);

  const atMin =
    typeof min === "number" && Number.isFinite(min) && value <= min;
  const atMax =
    typeof max === "number" && Number.isFinite(max) && value >= max;

  const contextValue = useMemo<NumberStepperContextValue>(
    () => ({
      value,
      formatted,
      min,
      max,
      step: safeStep,
      precision: effectivePrecision,
      disabled,
      readOnly,
      required,
      layout,
      size,
      variant,
      surface,
      accelerate,
      scrub,
      pixelsPerStep,
      allowWheel,
      inputId,
      stepVersion,
      isScrubbing,
      setIsScrubbing,
      latestValueRef,
      inputRef,
      groupScopeRef: groupScope,
      triggerBoundaryNudge,
      commitNumericValue,
      stepBy,
      jumpToBoundary,
      parseInputString,
      formatNumericValue,
      getFineStep,
      setAccelerationTier,
      atMin,
      atMax,
    }),
    [
      accelerate,
      allowWheel,
      atMax,
      atMin,
      commitNumericValue,
      disabled,
      effectivePrecision,
      formatNumericValue,
      formatted,
      getFineStep,
      groupScope,
      inputId,
      isScrubbing,
      jumpToBoundary,
      layout,
      max,
      min,
      parseInputString,
      pixelsPerStep,
      readOnly,
      required,
      safeStep,
      scrub,
      setAccelerationTier,
      size,
      stepBy,
      stepVersion,
      surface,
      triggerBoundaryNudge,
      value,
      variant,
    ]
  );

  return (
    <NumberStepperContext.Provider value={contextValue}>
      <div
        ref={ref}
        data-slot="number-stepper-root"
        data-layout={layout}
        data-size={size}
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        className={cn("flex w-full flex-col gap-2", className)}
        {...rest}
      >
        {children}
        {name ? (
          <input
            type="hidden"
            name={name}
            value={String(value)}
            disabled={disabled}
          />
        ) : null}
      </div>
    </NumberStepperContext.Provider>
  );
}

export function NumberStepperLabel({
  scrub: scrubProp,
  pixelsPerStep: pixelsProp,
  className,
  children,
  onPointerDown,
  onClick,
  ref,
  ...rest
}: NumberStepperLabelProps) {
  const ctx = useNumberStepperContext("NumberStepper.Label");
  const canScrub = (scrubProp ?? ctx.scrub) && !ctx.disabled && !ctx.readOnly;
  const pxPerStep = Math.max(2, pixelsProp ?? ctx.pixelsPerStep);

  const scrubRef = useRef<{
    active: boolean;
    pointerId: number;
    anchorX: number;
    anchorValue: number;
    lastAppliedDeltaSteps: number;
    mod: "default" | "shift" | "alt";
    moved: boolean;
    hitWallDir: -1 | 0 | 1;
  } | null>(null);

  const getModifier = (e: PointerEvent | React.PointerEvent): "default" | "shift" | "alt" => {
    if (e.shiftKey) return "shift";
    if (e.altKey) return "alt";
    return "default";
  };

  const setIsScrubbingRef = useRef(ctx.setIsScrubbing);
  setIsScrubbingRef.current = ctx.setIsScrubbing;

  useEffect(() => {
    return () => {
      setIsScrubbingRef.current(false);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLLabelElement>) => {
    onPointerDown?.(e);
    if (e.defaultPrevented || !canScrub || e.button !== 0) return;
    e.preventDefault();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }

    scrubRef.current = {
      active: true,
      pointerId: e.pointerId,
      anchorX: e.clientX,
      anchorValue: ctx.latestValueRef.current,
      lastAppliedDeltaSteps: 0,
      mod: getModifier(e),
      moved: false,
      hitWallDir: 0,
    };
    ctx.setIsScrubbing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLLabelElement>) => {
    const state = scrubRef.current;
    if (!state || !state.active || state.pointerId !== e.pointerId) return;

    const dxFromAnchor = e.clientX - state.anchorX;
    if (!state.moved && Math.abs(dxFromAnchor) >= 2) {
      state.moved = true;
    }

    const currentMod = getModifier(e);
    if (currentMod !== state.mod) {
      state.mod = currentMod;
      state.anchorX = e.clientX;
      state.anchorValue = ctx.latestValueRef.current;
      state.lastAppliedDeltaSteps = 0;
      return;
    }

    const deltaSteps = Math.trunc(dxFromAnchor / pxPerStep);
    if (deltaSteps === state.lastAppliedDeltaSteps) return;

    const stepDiff = deltaSteps - state.lastAppliedDeltaSteps;
    state.lastAppliedDeltaSteps = deltaSteps;

    const direction: 1 | -1 = stepDiff > 0 ? 1 : -1;
    const count = Math.abs(stepDiff);

    if (state.hitWallDir === direction) {
      return;
    }

    let movedAny = false;
    if (currentMod === "shift") {
      for (let i = 0; i < count; i++) {
        if (ctx.stepBy(direction, 10)) {
          movedAny = true;
        } else {
          state.hitWallDir = direction;
          break;
        }
      }
    } else if (currentMod === "alt") {
      const fine = ctx.getFineStep();
      for (let i = 0; i < count; i++) {
        if (ctx.stepBy(direction, 1, fine)) {
          movedAny = true;
        } else {
          state.hitWallDir = direction;
          break;
        }
      }
    } else {
      for (let i = 0; i < count; i++) {
        if (ctx.stepBy(direction, 1)) {
          movedAny = true;
        } else {
          state.hitWallDir = direction;
          break;
        }
      }
    }

    if (movedAny) {
      state.hitWallDir = 0;
    }
  };

  const finishScrub = (e: React.PointerEvent<HTMLLabelElement>) => {
    const state = scrubRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const wasMoved = state.moved;
    scrubRef.current = null;
    ctx.setIsScrubbing(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (!wasMoved) {
      ctx.inputRef.current?.focus({ preventScroll: true });
    }
  };

  return (
    <label
      ref={ref}
      htmlFor={ctx.inputId}
      data-slot="number-stepper-label"
      data-scrub={canScrub ? "true" : undefined}
      data-scrubbing={ctx.isScrubbing ? "true" : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishScrub}
      onPointerCancel={finishScrub}
      onClick={(e) => {
        onClick?.(e);
        if (canScrub) {
          e.preventDefault();
        }
      }}
      className={cn(
        "group/label inline-flex w-fit items-center gap-1.5 text-[13px] font-medium select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        ctx.disabled
          ? "cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : canScrub
          ? cn(
              "cursor-ew-resize",
              ctx.isScrubbing
                ? ctx.variant === "accent"
                  ? "text-[var(--ui-accent)]"
                  : "text-[var(--ui-fg)]"
                : "text-[var(--ui-fg-secondary)] hover:text-[var(--ui-fg)]"
            )
          : "text-[var(--ui-fg-secondary)]",
        className
      )}
      {...rest}
    >
      <span>{children}</span>
      {canScrub ? (
        <MoveHorizontal
          aria-hidden="true"
          className={cn(
            "h-3.5 w-3.5 shrink-0 transition-opacity duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            ctx.isScrubbing
              ? ctx.variant === "accent"
                ? "opacity-100 text-[var(--ui-accent)]"
                : "opacity-100 text-[var(--ui-fg)]"
              : "opacity-55 text-[var(--ui-fg-muted)] group-hover/label:opacity-100"
          )}
          strokeWidth={1.5}
        />
      ) : null}
    </label>
  );
}

const GROUP_SIZE_CLASS: Record<NumberStepperSize, string> = {
  sm: "h-9 rounded-[12px]",
  md: "h-11 rounded-[var(--ui-radius-control)]",
  lg: "h-[52px] rounded-[var(--ui-radius-control)]",
};

const STACKED_RAIL_WIDTH: Record<NumberStepperSize, string> = {
  sm: "w-7",
  md: "w-8",
  lg: "w-9",
};

function isStepperButtonKind(
  node: React.ReactNode,
  target: React.ElementType,
  slotName: string
): boolean {
  if (!React.isValidElement<{ "data-slot"?: string }>(node)) return false;
  return node.type === target || node.props?.["data-slot"] === slotName;
}

export function NumberStepperGroup({
  className,
  children,
  ref,
  ...rest
}: NumberStepperGroupProps) {
  const ctx = useNumberStepperContext("NumberStepper.Group");
  const mergedRef = useMergedRefs(ctx.groupScopeRef, ref);

  const surfaceClass =
    ctx.surface === "elevated"
      ? "bg-[var(--ui-tile)] ui-bento-surface"
      : "bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]";

  let content = children;

  if (ctx.layout === "stacked") {
    const mainNodes: React.ReactNode[] = [];
    let incNode: React.ReactNode = null;
    let decNode: React.ReactNode = null;

    React.Children.forEach(children, (child) => {
      if (isStepperButtonKind(child, NumberStepperIncrement, "number-stepper-increment")) {
        incNode = child;
      } else if (
        isStepperButtonKind(child, NumberStepperDecrement, "number-stepper-decrement")
      ) {
        decNode = child;
      } else if (
        child !== null &&
        child !== undefined &&
        typeof child !== "boolean"
      ) {
        mainNodes.push(child);
      }
    });

    content = (
      <>
        <div className="flex min-w-0 flex-1 items-center">
          {React.Children.toArray(mainNodes)}
        </div>
        {incNode || decNode ? (
          <div
            data-slot="number-stepper-rail"
            className={cn(
              "flex h-full shrink-0 flex-col border-l border-[var(--ui-hairline)]",
              STACKED_RAIL_WIDTH[ctx.size]
            )}
          >
            {incNode}
            {decNode}
          </div>
        ) : null}
      </>
    );
  }

  return (
    <motion.div
      ref={mergedRef}
      data-slot="number-stepper-group"
      data-layout={ctx.layout}
      data-size={ctx.size}
      data-variant={ctx.variant}
      data-scrubbing={ctx.isScrubbing ? "true" : undefined}
      className={cn(
        "flex w-full items-center overflow-hidden border border-transparent",
        GROUP_SIZE_CLASS[ctx.size],
        surfaceClass,
        "transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        "focus-within:border-[var(--ui-focus-ring)] focus-within:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        ctx.isScrubbing &&
          (ctx.variant === "accent"
            ? "border-[var(--ui-accent)] shadow-[0_0_0_3px_var(--ui-accent-tint)]"
            : "border-[var(--ui-hairline-strong)]"),
        ctx.disabled && "opacity-50 cursor-not-allowed",
        className
      )}
      {...(rest as Record<string, unknown>)}
    >
      {content}
    </motion.div>
  );
}

function useHoldStepperButton(direction: 1 | -1) {
  const ctx = useNumberStepperContext(
    direction === 1 ? "NumberStepper.Increment" : "NumberStepper.Decrement"
  );
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const [isPressed, setIsPressed] = useState(false);

  const timersRef = useRef<{
    detentTimer: number | null;
    loopTimer: number | null;
    active: boolean;
    startTime: number;
  }>({
    detentTimer: null,
    loopTimer: null,
    active: false,
    startTime: 0,
  });

  const clearTimers = useCallback(() => {
    const state = timersRef.current;
    state.active = false;
    if (state.detentTimer !== null) {
      window.clearTimeout(state.detentTimer);
      state.detentTimer = null;
    }
    if (state.loopTimer !== null) {
      window.clearTimeout(state.loopTimer);
      state.loopTimer = null;
    }
    setIsPressed(false);
    ctxRef.current.setAccelerationTier(0);
  }, []);

  useEffect(() => {
    const handleWindowBlur = () => {
      if (timersRef.current.active) {
        clearTimers();
      }
    };
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
      clearTimers();
    };
  }, [clearTimers]);

  const startHold = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const current = ctxRef.current;
      if (e.button !== 0 || current.disabled || current.readOnly) return;
      e.preventDefault();
      clearTimers();

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic capture issues
      }

      setIsPressed(true);
      const advanced = current.stepBy(direction, 1);
      if (!advanced) {
        return;
      }

      const atTargetWall =
        (direction === 1 &&
          typeof current.max === "number" &&
          Number.isFinite(current.max) &&
          current.latestValueRef.current >= current.max) ||
        (direction === -1 &&
          typeof current.min === "number" &&
          Number.isFinite(current.min) &&
          current.latestValueRef.current <= current.min);

      if (!current.accelerate || atTargetWall) {
        return;
      }

      const state = timersRef.current;
      state.active = true;

      const runLoop = () => {
        if (!state.active) return;
        const latest = ctxRef.current;
        if (latest.disabled || latest.readOnly || !latest.accelerate) {
          clearTimers();
          return;
        }

        const hasFiniteRange =
          typeof latest.min === "number" &&
          Number.isFinite(latest.min) &&
          typeof latest.max === "number" &&
          Number.isFinite(latest.max);
        const span = hasFiniteRange
          ? (latest.max as number) - (latest.min as number)
          : Infinity;

        const elapsedAfterDetent = performance.now() - state.startTime;

        let delay = 115;
        let multiplier = 1;
        let tier: NumberStepperAccelerationTier = 1;

        if (elapsedAfterDetent > 1400) {
          delay = 36;
          multiplier = span >= latest.step * 100 ? 10 : 1;
          tier = 3;
        } else if (elapsedAfterDetent > 650) {
          delay = 65;
          multiplier = span >= latest.step * 40 ? 5 : 1;
          tier = 2;
        }

        latest.setAccelerationTier(tier);
        const ok = latest.stepBy(direction, multiplier);

        const hitWallAfterTick =
          !ok ||
          (direction === 1 &&
            typeof latest.max === "number" &&
            Number.isFinite(latest.max) &&
            latest.latestValueRef.current >= latest.max) ||
          (direction === -1 &&
            typeof latest.min === "number" &&
            Number.isFinite(latest.min) &&
            latest.latestValueRef.current <= latest.min);

        if (hitWallAfterTick) {
          clearTimers();
          return;
        }

        state.loopTimer = window.setTimeout(runLoop, delay);
      };

      state.detentTimer = window.setTimeout(() => {
        if (!state.active) return;
        state.startTime = performance.now();
        ctxRef.current.setAccelerationTier(1);
        runLoop();
      }, 340);
    },
    [clearTimers, direction]
  );

  const stopHold = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      clearTimers();
    },
    [clearTimers]
  );

  return { ctx, isPressed, startHold, stopHold };
}

const SPLIT_BTN_WIDTH: Record<NumberStepperSize, string> = {
  sm: "w-9",
  md: "w-11",
  lg: "w-[52px]",
};

export function NumberStepperDecrement({
  className,
  children,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  ref,
  ...rest
}: NumberStepperButtonProps) {
  const { ctx, isPressed, startHold, stopHold } = useHoldStepperButton(-1);
  const iconSize = ctx.size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5";
  const isStacked = ctx.layout === "stacked";

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      disabled={ctx.disabled}
      aria-disabled={ctx.disabled || ctx.readOnly || ctx.atMin || undefined}
      aria-label="Decrease value"
      data-slot="number-stepper-decrement"
      data-pressed={isPressed ? "true" : undefined}
      data-at-boundary={ctx.atMin ? "true" : undefined}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) startHold(e);
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        stopHold(e);
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        stopHold(e);
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        stopHold(e);
      }}
      className={cn(
        "flex shrink-0 items-center justify-center outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        isStacked
          ? "h-1/2 w-full border-t border-[var(--ui-hairline)]"
          : cn("h-full border-r border-[var(--ui-hairline)]", SPLIT_BTN_WIDTH[ctx.size]),
        ctx.disabled || ctx.readOnly
          ? "cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : ctx.atMin
          ? "text-[var(--ui-fg-disabled)] hover:bg-[var(--ui-track)]"
          : cn(
              "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]",
              ctx.variant === "accent"
                ? isPressed
                  ? "bg-[var(--ui-accent-tint)] text-[var(--ui-accent)]"
                  : "active:bg-[var(--ui-accent-tint)] active:text-[var(--ui-accent)]"
                : isPressed
                ? "bg-[var(--ui-track)] text-[var(--ui-fg)]"
                : "active:bg-[var(--ui-track)]"
            ),
        className
      )}
      {...rest}
    >
      {children ??
        (isStacked ? (
          <ChevronDown className="h-3 w-3" strokeWidth={1.75} />
        ) : (
          <Minus className={iconSize} strokeWidth={1.75} />
        ))}
    </button>
  );
}

export function NumberStepperIncrement({
  className,
  children,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  ref,
  ...rest
}: NumberStepperButtonProps) {
  const { ctx, isPressed, startHold, stopHold } = useHoldStepperButton(1);
  const iconSize = ctx.size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5";
  const isStacked = ctx.layout === "stacked";

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      disabled={ctx.disabled}
      aria-disabled={ctx.disabled || ctx.readOnly || ctx.atMax || undefined}
      aria-label="Increase value"
      data-slot="number-stepper-increment"
      data-pressed={isPressed ? "true" : undefined}
      data-at-boundary={ctx.atMax ? "true" : undefined}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) startHold(e);
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        stopHold(e);
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        stopHold(e);
      }}
      onLostPointerCapture={(e) => {
        onLostPointerCapture?.(e);
        stopHold(e);
      }}
      className={cn(
        "flex shrink-0 items-center justify-center outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        isStacked
          ? "h-1/2 w-full"
          : cn("h-full border-l border-[var(--ui-hairline)]", SPLIT_BTN_WIDTH[ctx.size]),
        ctx.disabled || ctx.readOnly
          ? "cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : ctx.atMax
          ? "text-[var(--ui-fg-disabled)] hover:bg-[var(--ui-track)]"
          : cn(
              "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]",
              ctx.variant === "accent"
                ? isPressed
                  ? "bg-[var(--ui-accent-tint)] text-[var(--ui-accent)]"
                  : "active:bg-[var(--ui-accent-tint)] active:text-[var(--ui-accent)]"
                : isPressed
                ? "bg-[var(--ui-track)] text-[var(--ui-fg)]"
                : "active:bg-[var(--ui-track)]"
            ),
        className
      )}
      {...rest}
    >
      {children ??
        (isStacked ? (
          <ChevronUp className="h-3 w-3" strokeWidth={1.75} />
        ) : (
          <Plus className={iconSize} strokeWidth={1.75} />
        ))}
    </button>
  );
}

const INPUT_SIZE_CLASS: Record<NumberStepperSize, string> = {
  sm: "text-[13px]",
  md: "text-[15px]",
  lg: "text-[17px]",
};

export function NumberStepperInput({
  id,
  className,
  onFocus,
  onBlur,
  onChange,
  onKeyDown,
  ref,
  ...rest
}: NumberStepperInputProps) {
  const ctx = useNumberStepperContext("NumberStepper.Input");
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const localRef = useRef<HTMLInputElement | null>(null);
  const mergedRef = useMergedRefs(ctx.inputRef, localRef, ref);
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState<string>(ctx.formatted);

  // Sync draft when stepped externally (buttons, wheel, keyboard arrows, label scrub)
  useEffect(() => {
    if (isFocused) {
      setDraft(ctxRef.current.formatted);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.stepVersion]);

  useEffect(() => {
    const el = localRef.current;
    if (!el || !ctx.allowWheel) return;

    const handleWheel = (e: WheelEvent) => {
      const current = ctxRef.current;
      if (
        document.activeElement !== el ||
        current.disabled ||
        current.readOnly ||
        !current.allowWheel
      ) {
        return;
      }
      e.preventDefault();
      if (e.deltaY === 0) return;
      const dir: 1 | -1 = e.deltaY < 0 ? 1 : -1;
      const mult = e.shiftKey ? 10 : 1;
      if (e.altKey) {
        current.stepBy(dir, 1, current.getFineStep());
      } else {
        current.stepBy(dir, mult);
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [ctx.allowWheel]);

  const commitDraft = useCallback(() => {
    const parsed = ctx.parseInputString(draft);
    if (parsed === null) {
      setDraft(ctx.formatted);
      return;
    }
    const nextVal = ctx.commitNumericValue(parsed, "commit");
    setDraft(ctx.formatNumericValue(nextVal));
  }, [ctx, draft]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || ctx.disabled || ctx.readOnly) return;

    switch (e.key) {
      case "ArrowUp": {
        e.preventDefault();
        if (e.shiftKey) {
          ctx.stepBy(1, 10);
        } else if (e.altKey) {
          ctx.stepBy(1, 1, ctx.getFineStep());
        } else {
          ctx.stepBy(1, 1);
        }
        return;
      }
      case "ArrowDown": {
        e.preventDefault();
        if (e.shiftKey) {
          ctx.stepBy(-1, 10);
        } else if (e.altKey) {
          ctx.stepBy(-1, 1, ctx.getFineStep());
        } else {
          ctx.stepBy(-1, 1);
        }
        return;
      }
      case "PageUp": {
        e.preventDefault();
        ctx.stepBy(1, 10);
        return;
      }
      case "PageDown": {
        e.preventDefault();
        ctx.stepBy(-1, 10);
        return;
      }
      case "Home": {
        if (typeof ctx.min === "number" && Number.isFinite(ctx.min)) {
          e.preventDefault();
          ctx.jumpToBoundary("min");
        }
        return;
      }
      case "End": {
        if (typeof ctx.max === "number" && Number.isFinite(ctx.max)) {
          e.preventDefault();
          ctx.jumpToBoundary("max");
        }
        return;
      }
      case "Enter": {
        e.preventDefault();
        commitDraft();
        return;
      }
      case "Escape": {
        e.preventDefault();
        setDraft(ctx.formatted);
        return;
      }
    }
  };

  return (
    <input
      ref={mergedRef}
      id={id ?? ctx.inputId}
      type="text"
      role="spinbutton"
      inputMode="decimal"
      autoComplete="off"
      disabled={ctx.disabled}
      readOnly={ctx.readOnly}
      required={ctx.required || undefined}
      aria-valuenow={ctx.value}
      aria-valuemin={
        typeof ctx.min === "number" && Number.isFinite(ctx.min)
          ? ctx.min
          : undefined
      }
      aria-valuemax={
        typeof ctx.max === "number" && Number.isFinite(ctx.max)
          ? ctx.max
          : undefined
      }
      aria-valuetext={ctx.formatted}
      aria-disabled={ctx.disabled || undefined}
      aria-readonly={ctx.readOnly || undefined}
      data-slot="number-stepper-input"
      value={isFocused ? draft : ctx.formatted}
      onFocus={(e) => {
        onFocus?.(e);
        setIsFocused(true);
        setDraft(ctx.formatted);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        setIsFocused(false);
        commitDraft();
      }}
      onChange={(e) => {
        onChange?.(e);
        setDraft(e.target.value);
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "h-full min-w-0 flex-1 bg-transparent font-medium text-[var(--ui-fg)] tabular-nums outline-none",
        ctx.layout === "stacked" ? "pl-3 pr-2 text-left" : "px-3 text-center",
        INPUT_SIZE_CLASS[ctx.size],
        ctx.disabled && "cursor-not-allowed",
        className
      )}
      {...rest}
    />
  );
}

export function NumberStepperPrefix({
  className,
  children,
  ref,
  ...rest
}: NumberStepperAffixProps) {
  const ctx = useNumberStepperContext("NumberStepper.Prefix");
  return (
    <span
      ref={ref}
      data-slot="number-stepper-prefix"
      className={cn(
        "shrink-0 select-none font-mono text-[12px] text-[var(--ui-fg-muted)]",
        ctx.layout === "stacked" ? "pl-3" : "pl-3",
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

export function NumberStepperSuffix({
  className,
  children,
  ref,
  ...rest
}: NumberStepperAffixProps) {
  const ctx = useNumberStepperContext("NumberStepper.Suffix");
  return (
    <span
      ref={ref}
      data-slot="number-stepper-suffix"
      className={cn(
        "shrink-0 select-none font-mono text-[12px] text-[var(--ui-fg-muted)]",
        ctx.layout === "stacked" ? "pr-2.5" : "pr-3",
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

export const NumberStepper = {
  Root: NumberStepperRoot,
  Label: NumberStepperLabel,
  Group: NumberStepperGroup,
  Decrement: NumberStepperDecrement,
  Increment: NumberStepperIncrement,
  Input: NumberStepperInput,
  Prefix: NumberStepperPrefix,
  Suffix: NumberStepperSuffix,
};
