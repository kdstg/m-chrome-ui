"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
} from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { formatTimeMinutes, toISOTimeString } from "@/lib/date";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";

export type TimeSlotFormat = "12h" | "24h";
export type TimeSlotVariant = "monochrome" | "accent";
export type TimeSlotInterval = 15 | 30 | 60;

export interface TimeSlotPickerRootProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "value"
  > {
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (minutes: number | null) => void;
  startMinutes?: number;
  endMinutes?: number;
  interval?: TimeSlotInterval;
  timeFormat?: TimeSlotFormat;
  defaultTimeFormat?: TimeSlotFormat;
  onTimeFormatChange?: (format: TimeSlotFormat) => void;
  disabledSlots?: number[];
  grouped?: boolean;
  variant?: TimeSlotVariant;
  timezone?: string;
  disabled?: boolean;
  name?: string;
}

export interface TimeSlotPickerHeaderProps extends React.ComponentProps<"div"> {
  title?: string;
}

export interface TimeSlotPickerFormatToggleProps
  extends React.ComponentProps<"div"> {}

export interface TimeSlotPickerGridProps extends React.ComponentProps<"div"> {}

export interface TimeSlotPickerSlotProps
  extends Omit<React.ComponentProps<"button">, "value"> {
  minutes: number;
}

interface TimeSlotGroup {
  label: string;
  slots: number[];
}

interface TimeSlotPickerContextValue {
  value: number | null;
  setValue: (minutes: number | null) => void;
  timeFormat: TimeSlotFormat;
  setTimeFormat: (format: TimeSlotFormat) => void;
  slots: number[];
  enabledSlots: number[];
  disabledSet: Set<number>;
  grouped: boolean;
  groups: TimeSlotGroup[];
  variant: TimeSlotVariant;
  timezone?: string;
  disabled: boolean;
  focusableSlot: number | null;
  gridRef: React.RefObject<HTMLDivElement | null>;
  instanceId: string;
}

const TimeSlotPickerContext =
  createContext<TimeSlotPickerContextValue | null>(null);

function useTimeSlotPickerContext(
  component: string
): TimeSlotPickerContextValue {
  const ctx = useContext(TimeSlotPickerContext);
  if (!ctx) {
    throw new Error(
      `<${component}> must be used inside <TimeSlotPicker.Root>`
    );
  }
  return ctx;
}

function getTimePeriodLabel(minutes: number): string {
  if (minutes < 720) return "Morning";
  if (minutes < 1020) return "Afternoon";
  return "Evening";
}

export function TimeSlotPickerRoot({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  startMinutes = 540,
  endMinutes = 1050,
  interval = 30,
  timeFormat: timeFormatProp,
  defaultTimeFormat = "12h",
  onTimeFormatChange,
  disabledSlots = [],
  grouped = true,
  variant = "monochrome",
  timezone,
  disabled = false,
  name,
  className,
  children,
  ref,
  ...rest
}: TimeSlotPickerRootProps) {
  const instanceId = useId();
  const gridRef = useRef<HTMLDivElement | null>(null);

  const [value, setValue] = useControllableState<number | null>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const [timeFormat, setTimeFormat] = useControllableState<TimeSlotFormat>({
    prop: timeFormatProp,
    defaultProp: defaultTimeFormat,
    onChange: onTimeFormatChange,
  });

  const disabledSet = useMemo(() => new Set(disabledSlots), [disabledSlots]);

  const slots = useMemo(() => {
    const safeStart = Math.max(0, startMinutes);
    const safeEnd = Math.min(1439, Math.max(safeStart, endMinutes));
    const list: number[] = [];
    for (let m = safeStart; m <= safeEnd; m += interval) {
      list.push(m);
    }
    return list;
  }, [startMinutes, endMinutes, interval]);

  const enabledSlots = useMemo(
    () => (disabled ? [] : slots.filter((m) => !disabledSet.has(m))),
    [disabled, slots, disabledSet]
  );

  const groups = useMemo<TimeSlotGroup[]>(() => {
    if (!grouped) {
      return [{ label: "Available", slots }];
    }
    const map = new Map<string, number[]>();
    for (const m of slots) {
      const period = getTimePeriodLabel(m);
      const bucket = map.get(period);
      if (bucket) {
        bucket.push(m);
      } else {
        map.set(period, [m]);
      }
    }
    return Array.from(map.entries()).map(([label, groupSlots]) => ({
      label,
      slots: groupSlots,
    }));
  }, [grouped, slots]);

  const focusableSlot = useMemo(() => {
    if (disabled || enabledSlots.length === 0) return null;
    if (value !== null && enabledSlots.includes(value)) return value;
    return enabledSlots[0];
  }, [disabled, enabledSlots, value]);

  const contextValue = useMemo<TimeSlotPickerContextValue>(
    () => ({
      value,
      setValue,
      timeFormat,
      setTimeFormat,
      slots,
      enabledSlots,
      disabledSet,
      grouped,
      groups,
      variant,
      timezone,
      disabled,
      focusableSlot,
      gridRef,
      instanceId,
    }),
    [
      value,
      setValue,
      timeFormat,
      setTimeFormat,
      slots,
      enabledSlots,
      disabledSet,
      grouped,
      groups,
      variant,
      timezone,
      disabled,
      focusableSlot,
      instanceId,
    ]
  );

  return (
    <TimeSlotPickerContext.Provider value={contextValue}>
      <div
        ref={ref}
        data-slot="time-slot-picker-root"
        data-variant={variant}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "flex flex-col gap-4",
          disabled && "opacity-50",
          className
        )}
        {...rest}
      >
        {children}
        {name ? (
          <input
            type="hidden"
            name={name}
            value={value !== null ? toISOTimeString(value) : ""}
            disabled={disabled}
          />
        ) : null}
      </div>
    </TimeSlotPickerContext.Provider>
  );
}

export function TimeSlotPickerHeader({
  title = "Available Times",
  className,
  children,
  ref,
  ...rest
}: TimeSlotPickerHeaderProps) {
  const ctx = useTimeSlotPickerContext("TimeSlotPicker.Header");

  return (
    <div
      ref={ref}
      data-slot="time-slot-picker-header"
      className={cn("flex flex-wrap items-center justify-between gap-3", className)}
      {...rest}
    >
      <div className="flex items-baseline gap-2.5">
        <span className="text-[14px] font-medium text-[var(--ui-fg)]">
          {title}
        </span>
        {ctx.timezone ? (
          <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
            {ctx.timezone}
          </span>
        ) : null}
      </div>

      {children ?? <TimeSlotPickerFormatToggle />}
    </div>
  );
}

export function TimeSlotPickerFormatToggle({
  className,
  ref,
  ...rest
}: TimeSlotPickerFormatToggleProps) {
  const ctx = useTimeSlotPickerContext("TimeSlotPicker.FormatToggle");

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Time format"
      data-slot="time-slot-format-toggle"
      className={cn(
        "relative flex items-center rounded-[100px] bg-[var(--ui-track)] p-[3px]",
        className
      )}
      {...rest}
    >
      {(["12h", "24h"] as const).map((fmt) => {
        const active = ctx.timeFormat === fmt;
        return (
          <button
            key={fmt}
            type="button"
            disabled={ctx.disabled}
            aria-pressed={active}
            onClick={() => ctx.setTimeFormat(fmt)}
            className={cn(
              "relative z-10 flex h-7 items-center rounded-[100px] px-2.5 font-mono text-[12px] font-medium",
              "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
              "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
              active
                ? "text-[var(--ui-fg)]"
                : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
            )}
          >
            {active ? (
              <motion.span
                layoutId={`time-fmt-${ctx.instanceId}`}
                transition={UI_TRANSITION.base}
                className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
              />
            ) : null}
            {fmt}
          </button>
        );
      })}
    </div>
  );
}

export function TimeSlotPickerSlot({
  minutes,
  className,
  onKeyDown,
  ref,
  ...rest
}: TimeSlotPickerSlotProps) {
  const ctx = useTimeSlotPickerContext("TimeSlotPicker.Slot");
  const isSlotDisabled = ctx.disabled || ctx.disabledSet.has(minutes);
  const isSelected = ctx.value === minutes;
  const isFocusable = ctx.focusableSlot === minutes;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || ctx.disabled || ctx.enabledSlots.length === 0) {
      return;
    }

    const currentIdx = ctx.enabledSlots.indexOf(minutes);
    if (currentIdx === -1) return;

    let targetMinutes: number | null = null;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown": {
        const nextIdx = (currentIdx + 1) % ctx.enabledSlots.length;
        targetMinutes = ctx.enabledSlots[nextIdx];
        break;
      }
      case "ArrowLeft":
      case "ArrowUp": {
        const prevIdx =
          (currentIdx - 1 + ctx.enabledSlots.length) % ctx.enabledSlots.length;
        targetMinutes = ctx.enabledSlots[prevIdx];
        break;
      }
      case "Home":
        targetMinutes = ctx.enabledSlots[0];
        break;
      case "End":
        targetMinutes = ctx.enabledSlots[ctx.enabledSlots.length - 1];
        break;
      default:
        return;
    }

    if (targetMinutes !== null) {
      e.preventDefault();
      ctx.setValue(targetMinutes);
      const nextBtn = ctx.gridRef.current?.querySelector<HTMLButtonElement>(
        `[data-slot="time-slot"][data-minutes="${targetMinutes}"]`
      );
      nextBtn?.focus({ preventScroll: true });
    }
  };

  const selectedClass =
    ctx.variant === "accent"
      ? "bg-[var(--ui-accent)] text-[var(--ui-accent-fg)] border-[var(--ui-accent)]"
      : "bg-[color-mix(in_srgb,var(--ui-accent)_10%,var(--ui-card))] text-[var(--ui-fg)] border-[var(--ui-accent)]";

  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      tabIndex={isFocusable ? 0 : -1}
      disabled={isSlotDisabled}
      aria-checked={isSelected}
      aria-disabled={isSlotDisabled || undefined}
      data-slot="time-slot"
      data-minutes={minutes}
      data-state={isSelected ? "selected" : "idle"}
      data-disabled={isSlotDisabled ? "" : undefined}
      onClick={() => {
        if (!isSlotDisabled) {
          ctx.setValue(minutes);
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex h-[40px] items-center justify-center gap-1.5 rounded-[12px] border border-transparent px-3",
        "font-mono text-[13px] font-medium tabular-nums whitespace-nowrap",
        "transition-[background-color,border-color,color,transform] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
        "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
        isSlotDisabled
          ? "bg-[var(--ui-card)] text-[var(--ui-fg-disabled)] opacity-35 line-through cursor-not-allowed"
          : isSelected
            ? cn(selectedClass, "active:scale-[0.985]")
            : "bg-[var(--ui-card)] text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)] active:scale-[0.985]",
        className
      )}
      {...rest}
    >
      {isSelected ? (
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 shrink-0 rounded-full",
            ctx.variant === "accent"
              ? "bg-[var(--ui-accent-fg)]"
              : "bg-[var(--ui-accent)]"
          )}
        />
      ) : null}
      <span>{formatTimeMinutes(minutes, ctx.timeFormat)}</span>
    </button>
  );
}

export function TimeSlotPickerGrid({
  className,
  children,
  ref,
  ...rest
}: TimeSlotPickerGridProps) {
  const ctx = useTimeSlotPickerContext("TimeSlotPicker.Grid");

  const setMergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      ctx.gridRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        (ref as { current: HTMLDivElement | null }).current = node;
      }
    },
    [ctx.gridRef, ref]
  );

  if (children) {
    return (
      <div
        ref={setMergedRef}
        role="radiogroup"
        aria-label="Time slots"
        data-slot="time-slot-grid"
        className={cn("flex flex-col gap-4", className)}
        {...rest}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      ref={setMergedRef}
      role="radiogroup"
      aria-label="Time slots"
      data-slot="time-slot-grid"
      className={cn("flex flex-col gap-4", className)}
      {...rest}
    >
      {ctx.groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-2">
          {ctx.grouped ? (
            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
              {group.label}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {group.slots.map((minutes) => (
              <TimeSlotPickerSlot key={minutes} minutes={minutes} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export const TimeSlotPicker = {
  Root: TimeSlotPickerRoot,
  Header: TimeSlotPickerHeader,
  FormatToggle: TimeSlotPickerFormatToggle,
  Grid: TimeSlotPickerGrid,
  Slot: TimeSlotPickerSlot,
};
