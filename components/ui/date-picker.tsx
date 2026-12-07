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
import { Calendar as CalendarIcon, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import {
  diffDays,
  formatDateRange,
  formatDateShort,
  normalizeDate,
  toISODateString,
  type DateRange,
} from "@/lib/date";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import {
  useFloatingPosition,
  type FloatingPlacement,
} from "@/hooks/use-floating-position";
import { useMergedRefs } from "@/hooks/use-merged-refs";
import {
  Calendar,
  type CalendarPreset,
  type CalendarVariant,
} from "@/components/ui/calendar";

export type DatePickerSurface = "recessed" | "elevated";

export interface DatePickerCommonProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnSelect?: boolean;
  disabled?: boolean;
  variant?: CalendarVariant;
  numberOfMonths?: 1 | 2;
  minDate?: Date;
  maxDate?: Date;
  disabledDays?: boolean | ((date: Date) => boolean);
  weekStartsOn?: 0 | 1;
  excludeDisabledInRange?: boolean;
  name?: string;
  locale?: string;
  children?: React.ReactNode;
}

export interface DatePickerSingleProps extends DatePickerCommonProps {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
}

export interface DatePickerRangeProps extends DatePickerCommonProps {
  mode: "range";
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange) => void;
}

export type DatePickerRootProps = DatePickerSingleProps | DatePickerRangeProps;

export interface DatePickerTriggerProps
  extends Omit<React.ComponentProps<"button">, "children"> {
  placeholder?: string;
  surface?: DatePickerSurface;
  clearable?: boolean;
  children?: React.ReactNode;
}

export interface DatePickerContentProps extends React.ComponentProps<"div"> {
  placement?: FloatingPlacement;
  presets?: CalendarPreset[];
  showFooter?: boolean;
}

interface DatePickerContextValue {
  mode: "single" | "range";
  open: boolean;
  setOpen: (open: boolean) => void;
  singleValue: Date | null;
  setSingleValue: (date: Date | null) => void;
  rangeValue: DateRange;
  setRangeValue: (range: DateRange) => void;
  clearValue: () => void;
  hasValue: boolean;
  formattedValue: string;
  disabled: boolean;
  variant: CalendarVariant;
  numberOfMonths: 1 | 2;
  minDate?: Date;
  maxDate?: Date;
  disabledDays?: boolean | ((date: Date) => boolean);
  weekStartsOn: 0 | 1;
  excludeDisabledInRange: boolean;
  closeOnSelect: boolean;
  locale: string;
  contentId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  visibleMonth: Date;
  setVisibleMonth: (month: Date) => void;
}

const DatePickerContext = createContext<DatePickerContextValue | null>(null);

function useDatePickerContext(component: string): DatePickerContextValue {
  const ctx = useContext(DatePickerContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <DatePicker.Root>`);
  }
  return ctx;
}

export function DatePickerRoot(props: DatePickerRootProps) {
  const {
    mode = "single",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    closeOnSelect = true,
    disabled = false,
    variant = "monochrome",
    numberOfMonths = 1,
    minDate,
    maxDate,
    disabledDays,
    weekStartsOn = 0,
    excludeDisabledInRange = true,
    name,
    locale = "en-US",
    children,
  } = props;

  const isRangeMode = mode === "range";
  const singleProps = props as DatePickerSingleProps;
  const rangeProps = props as DatePickerRangeProps;

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [singleValue, setSingleValue] = useControllableState<Date | null>({
    prop: !isRangeMode ? singleProps.value : undefined,
    defaultProp: !isRangeMode ? (singleProps.defaultValue ?? null) : null,
    onChange: !isRangeMode ? singleProps.onValueChange : undefined,
  });

  const [rangeValue, setRangeValue] = useControllableState<DateRange>({
    prop: isRangeMode ? rangeProps.value : undefined,
    defaultProp: isRangeMode
      ? (rangeProps.defaultValue ?? { from: null, to: null })
      : { from: null, to: null },
    onChange: isRangeMode ? rangeProps.onValueChange : undefined,
  });

  const [visibleMonth, setVisibleMonth] = useState<Date>(() => {
    const anchor = isRangeMode
      ? (rangeValue.from ?? new Date())
      : (singleValue ?? new Date());
    return new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  });

  const contentId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  const clearValue = useCallback(() => {
    if (isRangeMode) {
      setRangeValue({ from: null, to: null });
    } else {
      setSingleValue(null);
    }
  }, [isRangeMode, setRangeValue, setSingleValue]);

  const hasValue = isRangeMode
    ? Boolean(rangeValue.from || rangeValue.to)
    : Boolean(singleValue);

  const formattedValue = useMemo(() => {
    if (isRangeMode) {
      return formatDateRange(rangeValue, locale);
    }
    return singleValue ? formatDateShort(singleValue, locale) : "";
  }, [isRangeMode, rangeValue, singleValue, locale]);

  const ctxValue = useMemo<DatePickerContextValue>(
    () => ({
      mode,
      open,
      setOpen,
      singleValue,
      setSingleValue,
      rangeValue,
      setRangeValue,
      clearValue,
      hasValue,
      formattedValue,
      disabled,
      variant,
      numberOfMonths,
      minDate,
      maxDate,
      disabledDays,
      weekStartsOn,
      excludeDisabledInRange,
      closeOnSelect,
      locale,
      contentId,
      triggerRef,
      contentRef,
      visibleMonth,
      setVisibleMonth,
    }),
    [
      mode,
      open,
      setOpen,
      singleValue,
      setSingleValue,
      rangeValue,
      setRangeValue,
      clearValue,
      hasValue,
      formattedValue,
      disabled,
      variant,
      numberOfMonths,
      minDate,
      maxDate,
      disabledDays,
      weekStartsOn,
      excludeDisabledInRange,
      closeOnSelect,
      locale,
      contentId,
      visibleMonth,
    ]
  );

  return (
    <DatePickerContext.Provider value={ctxValue}>
      {children}
      {name ? (
        isRangeMode ? (
          <>
            <input
              type="hidden"
              name={`${name}_from`}
              value={rangeValue.from ? toISODateString(rangeValue.from) : ""}
              disabled={disabled}
            />
            <input
              type="hidden"
              name={`${name}_to`}
              value={rangeValue.to ? toISODateString(rangeValue.to) : ""}
              disabled={disabled}
            />
          </>
        ) : (
          <input
            type="hidden"
            name={name}
            value={singleValue ? toISODateString(singleValue) : ""}
            disabled={disabled}
          />
        )
      ) : null}
    </DatePickerContext.Provider>
  );
}

export function DatePickerTrigger({
  placeholder = "Select date",
  surface = "recessed",
  clearable = true,
  className,
  children,
  ref,
  onClick,
  ...rest
}: DatePickerTriggerProps) {
  const ctx = useDatePickerContext("DatePicker.Trigger");
  const mergedRef = useMergedRefs(ctx.triggerRef, ref);

  const surfaceClass =
    surface === "elevated"
      ? "bg-[var(--ui-tile)] ui-bento-surface"
      : "bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]";

  return (
    <button
      ref={mergedRef}
      type="button"
      disabled={ctx.disabled}
      aria-haspopup="dialog"
      aria-expanded={ctx.open}
      aria-controls={ctx.contentId}
      data-slot="date-picker-trigger"
      data-state={ctx.open ? "open" : "closed"}
      data-disabled={ctx.disabled ? "" : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !ctx.disabled) {
          ctx.setOpen(!ctx.open);
        }
      }}
      className={cn(
        "group/trigger flex h-[48px] w-full items-center justify-between gap-3 px-4",
        "rounded-[var(--ui-radius-control)] border border-transparent",
        surfaceClass,
        "transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
        "focus-visible:border-[var(--ui-focus-ring)] focus-visible:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        ctx.open &&
          "border-[var(--ui-focus-ring)] shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        ctx.disabled
          ? "opacity-50 cursor-not-allowed"
          : "cursor-pointer hover:bg-[var(--ui-tab-active)]",
        className
      )}
      {...rest}
    >
      {children ?? (
        <>
          <span className="flex min-w-0 items-center gap-2.5">
            <CalendarIcon
              className="h-4 w-4 shrink-0 text-[var(--ui-fg-muted)]"
              strokeWidth={1.5}
            />
            <span
              className={cn(
                "truncate text-[14px] font-medium tabular-nums",
                ctx.hasValue
                  ? "text-[var(--ui-fg)]"
                  : "text-[var(--ui-fg-muted)]"
              )}
            >
              {ctx.hasValue ? ctx.formattedValue : placeholder}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-1.5">
            {clearable && ctx.hasValue && !ctx.disabled ? (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear selected date"
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  ctx.clearValue();
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.5} />
              </span>
            ) : null}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                ctx.open && "rotate-180"
              )}
              strokeWidth={1.5}
            />
          </span>
        </>
      )}
    </button>
  );
}

export function DatePickerContent({
  placement = "bottom-start",
  presets,
  showFooter = true,
  className,
  children,
  ref,
  ...rest
}: DatePickerContentProps) {
  const ctx = useDatePickerContext("DatePicker.Content");
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [dragRange, setDragRange] = useState<DateRange | null>(null);

  const mergedRef = useMergedRefs(ctx.contentRef, ref);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!ctx.open) {
      setDragRange(null);
    }
  }, [ctx.open]);

  const { top, left, resolvedSide, isPositioned } = useFloatingPosition({
    open: ctx.open,
    anchorRef: ctx.triggerRef,
    floatingRef: ctx.contentRef,
    placement,
    offset: 8,
    viewportPadding: 12,
  });

  // Escape & outside pointer-down dismissal with focus restoration
  useEffect(() => {
    if (!ctx.open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (ctx.triggerRef.current?.contains(target)) return;
      if (ctx.contentRef.current?.contains(target)) return;
      ctx.setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [ctx]);

  const handleSingleChange = useCallback(
    (next: Date | null) => {
      ctx.setSingleValue(next);
      if (ctx.closeOnSelect && next !== null) {
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }
    },
    [ctx]
  );

  const handleRangeChange = useCallback(
    (next: DateRange) => {
      ctx.setRangeValue(next);
      if (ctx.closeOnSelect && next.from && next.to) {
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }
    },
    [ctx]
  );

  const handlePresetSelect = useCallback(
    (presetVal: Date | DateRange) => {
      if (presetVal instanceof Date) {
        const clean = normalizeDate(presetVal);
        ctx.setSingleValue(clean);
        ctx.setVisibleMonth(new Date(clean.getFullYear(), clean.getMonth(), 1));
        if (ctx.closeOnSelect) {
          ctx.setOpen(false);
          ctx.triggerRef.current?.focus({ preventScroll: true });
        }
      } else {
        ctx.setRangeValue(presetVal);
        if (presetVal.from) {
          ctx.setVisibleMonth(
            new Date(presetVal.from.getFullYear(), presetVal.from.getMonth(), 1)
          );
        }
        if (ctx.closeOnSelect && presetVal.from && presetVal.to) {
          ctx.setOpen(false);
          ctx.triggerRef.current?.focus({ preventScroll: true });
        }
      }
    },
    [ctx]
  );

  const rangeDurationLabel = useMemo(() => {
    const activeRange = dragRange ?? ctx.rangeValue;
    if (ctx.mode !== "range" || !activeRange.from || !activeRange.to) {
      return null;
    }
    const days = Math.abs(diffDays(activeRange.from, activeRange.to)) + 1;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }, [ctx.mode, ctx.rangeValue, dragRange]);

  if (!mounted) return null;

  const yOffset = resolvedSide === "bottom" ? -4 : 4;

  return createPortal(
    <AnimatePresence>
      {ctx.open ? (
        <motion.div
          ref={mergedRef}
          id={ctx.contentId}
          role="dialog"
          aria-modal="false"
          aria-label="Date picker"
          data-slot="date-picker-content"
          data-side={resolvedSide}
          style={{
            position: "fixed",
            top,
            left,
            visibility: isPositioned ? "visible" : "hidden",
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
            "ui-overlay-surface z-[var(--ui-z-popover)] rounded-[20px] p-4",
            "w-max max-w-[calc(100vw-24px)] overflow-x-auto",
            className
          )}
          {...(rest as Record<string, unknown>)}
        >
          {children ?? (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-4 md:flex-row">
                {presets && presets.length > 0 ? (
                  <div className="flex flex-row gap-1 overflow-x-auto border-b border-[var(--ui-hairline)] pb-3 md:w-[152px] md:shrink-0 md:flex-col md:border-b-0 md:border-r md:pb-0 md:pr-3">
                    <Calendar.Presets
                      presets={presets}
                      activeValue={
                        ctx.mode === "range" ? ctx.rangeValue : ctx.singleValue
                      }
                      onSelect={handlePresetSelect}
                      className="flex-row md:flex-col"
                    />
                  </div>
                ) : null}

                {ctx.mode === "range" ? (
                  <Calendar
                    mode="range"
                    value={ctx.rangeValue}
                    onValueChange={handleRangeChange}
                    onDragRangeChange={setDragRange}
                    month={ctx.visibleMonth}
                    onMonthChange={ctx.setVisibleMonth}
                    numberOfMonths={ctx.numberOfMonths}
                    minDate={ctx.minDate}
                    maxDate={ctx.maxDate}
                    disabled={ctx.disabledDays}
                    weekStartsOn={ctx.weekStartsOn}
                    excludeDisabledInRange={ctx.excludeDisabledInRange}
                    variant={ctx.variant}
                    locale={ctx.locale}
                  />
                ) : (
                  <Calendar
                    mode="single"
                    value={ctx.singleValue}
                    onValueChange={handleSingleChange}
                    month={ctx.visibleMonth}
                    onMonthChange={ctx.setVisibleMonth}
                    numberOfMonths={ctx.numberOfMonths}
                    minDate={ctx.minDate}
                    maxDate={ctx.maxDate}
                    disabled={ctx.disabledDays}
                    weekStartsOn={ctx.weekStartsOn}
                    variant={ctx.variant}
                    locale={ctx.locale}
                  />
                )}
              </div>

              {showFooter ? (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const now = normalizeDate(new Date());
                        ctx.setVisibleMonth(
                          new Date(now.getFullYear(), now.getMonth(), 1)
                        );
                        if (ctx.mode === "single") {
                          handleSingleChange(now);
                        }
                      }}
                      className="h-7 rounded-full bg-[var(--ui-tile)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                    >
                      Today
                    </button>
                    {ctx.hasValue ? (
                      <button
                        type="button"
                        onClick={ctx.clearValue}
                        className="h-7 rounded-full px-2.5 text-[12px] font-medium text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                      >
                        Clear
                      </button>
                    ) : null}
                  </div>

                  {rangeDurationLabel ? (
                    <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                      {rangeDurationLabel}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export const DatePicker = {
  Root: DatePickerRoot,
  Trigger: DatePickerTrigger,
  Content: DatePickerContent,
};
