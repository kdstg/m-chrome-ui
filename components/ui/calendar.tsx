"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import {
  addDays,
  addMonths,
  addYears,
  diffDays,
  endOfWeek,
  formatMonthYear,
  getMonthGrid,
  getWeekdayLabels,
  isAfterDay,
  isBeforeDay,
  isDateDisabled,
  isSameDay,
  isSameMonth,
  isWithinRange,
  normalizeDate,
  parseISODateString,
  rangeContainsDisabled,
  startOfWeek,
  toISODateString,
  type DateRange,
} from "@/lib/date";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type CalendarVariant = "monochrome" | "accent";
export type CalendarView = "days" | "months" | "years";

export interface CalendarCommonProps
  extends Omit<
    React.ComponentProps<"div">,
    "defaultValue" | "onChange" | "value"
  > {
  numberOfMonths?: 1 | 2;
  weekStartsOn?: 0 | 1;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean | ((date: Date) => boolean);
  excludeDisabledInRange?: boolean;
  variant?: CalendarVariant;
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  showOutsideDays?: boolean;
  today?: Date;
  locale?: string;
}

export interface CalendarSingleProps extends CalendarCommonProps {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (date: Date | null) => void;
  allowDeselect?: boolean;
}

export interface CalendarRangeProps extends CalendarCommonProps {
  mode: "range";
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange) => void;
  onDragRangeChange?: (range: DateRange | null) => void;
  minRangeDays?: number;
  maxRangeDays?: number;
}

export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

export interface CalendarPreset {
  label: string;
  value: Date | DateRange;
}

export interface CalendarPresetsProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  presets: CalendarPreset[];
  activeValue?: Date | DateRange | null;
  onSelect: (value: Date | DateRange) => void;
}

const MONTH_SHORT_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function isDateRangeValue(val: unknown): val is DateRange {
  return (
    typeof val === "object" &&
    val !== null &&
    ("from" in val || "to" in val)
  );
}

export function CalendarPresets({
  presets,
  activeValue,
  onSelect,
  className,
  ref,
  ...rest
}: CalendarPresetsProps) {
  return (
    <div
      ref={ref}
      data-slot="calendar-presets"
      className={cn("flex flex-col gap-1", className)}
      {...rest}
    >
      {presets.map((preset) => {
        let isActive = false;
        if (activeValue instanceof Date && preset.value instanceof Date) {
          isActive = isSameDay(activeValue, preset.value);
        } else if (
          isDateRangeValue(activeValue) &&
          isDateRangeValue(preset.value)
        ) {
          isActive =
            isSameDay(activeValue.from, preset.value.from) &&
            isSameDay(activeValue.to, preset.value.to);
        }

        return (
          <button
            key={preset.label}
            type="button"
            data-state={isActive ? "active" : "idle"}
            onClick={() => onSelect(preset.value)}
            className={cn(
              "flex w-full items-center rounded-[12px] px-3 py-2 text-left text-[13px] font-medium whitespace-nowrap",
              "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
              "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
              isActive
                ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
            )}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}

export function CalendarRoot(props: CalendarProps) {
  const {
    mode = "single",
    numberOfMonths = 1,
    weekStartsOn = 0,
    minDate,
    maxDate,
    disabled = false,
    excludeDisabledInRange = true,
    variant = "monochrome",
    month: monthProp,
    defaultMonth,
    onMonthChange,
    showOutsideDays = true,
    today: todayProp,
    locale = "en-US",
    className,
    ref,
    ...rest
  } = props;

  const isRangeMode = mode === "range";
  const singleProps = props as CalendarSingleProps;
  const rangeProps = props as CalendarRangeProps;

  // Strip mode-specific props from div rest spread
  const {
    value: _v,
    defaultValue: _dv,
    onValueChange: _ovc,
    onDragRangeChange: _odrc,
    allowDeselect: _ad,
    minRangeDays: _minRd,
    maxRangeDays: _maxRd,
    mode: _m,
    ...divProps
  } = rest as Record<string, unknown>;

  const today = useMemo(
    () => normalizeDate(todayProp ?? new Date()),
    [todayProp]
  );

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

  const initialAnchorMonth = useMemo(() => {
    if (defaultMonth) {
      return new Date(defaultMonth.getFullYear(), defaultMonth.getMonth(), 1);
    }
    if (isRangeMode && rangeProps.value?.from) {
      return new Date(
        rangeProps.value.from.getFullYear(),
        rangeProps.value.from.getMonth(),
        1
      );
    }
    if (isRangeMode && rangeProps.defaultValue?.from) {
      return new Date(
        rangeProps.defaultValue.from.getFullYear(),
        rangeProps.defaultValue.from.getMonth(),
        1
      );
    }
    if (!isRangeMode && singleProps.value) {
      return new Date(
        singleProps.value.getFullYear(),
        singleProps.value.getMonth(),
        1
      );
    }
    if (!isRangeMode && singleProps.defaultValue) {
      return new Date(
        singleProps.defaultValue.getFullYear(),
        singleProps.defaultValue.getMonth(),
        1
      );
    }
    return new Date(today.getFullYear(), today.getMonth(), 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [visibleMonthRaw, setVisibleMonthRaw] = useControllableState<Date>({
    prop: monthProp
      ? new Date(monthProp.getFullYear(), monthProp.getMonth(), 1)
      : undefined,
    defaultProp: initialAnchorMonth,
    onChange: onMonthChange,
  });

  const visibleMonth = useMemo(
    () =>
      new Date(visibleMonthRaw.getFullYear(), visibleMonthRaw.getMonth(), 1),
    [visibleMonthRaw]
  );

  const [view, setView] = useState<CalendarView>("days");
  const [yearPageStart, setYearPageStart] = useState<number>(
    () => Math.floor(visibleMonth.getFullYear() / 12) * 12
  );
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);
  const [focusedDate, setFocusedDate] = useState<Date>(() => {
    if (isRangeMode && rangeValue.from) return normalizeDate(rangeValue.from);
    if (!isRangeMode && singleValue) return normalizeDate(singleValue);
    return today;
  });

  const rootRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(rootRef, ref);
  const shouldMoveDomFocusRef = useRef(false);

  // Press-drag-release range selection refs & state
  const dragRef = useRef<{
    active: boolean;
    anchor: Date;
    current: Date;
    lastValid: Date;
    didMove: boolean;
    pointerId: number | null;
    isEdgeResize: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const [dragRange, setDragRange] = useState<DateRange | null>(null);

  const onDragRangeChangeRef = useRef(rangeProps.onDragRangeChange);
  onDragRangeChangeRef.current = rangeProps.onDragRangeChange;

  const disabledOpts = useMemo(
    () => ({ minDate, maxDate, disabled }),
    [minDate, maxDate, disabled]
  );

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!shouldMoveDomFocusRef.current) return;
    shouldMoveDomFocusRef.current = false;
    const key = toISODateString(focusedDate);
    const btn = rootRef.current?.querySelector<HTMLButtonElement>(
      `[data-slot="calendar-day"][data-date="${key}"]:not([data-outside="true"])`
    );
    btn?.focus({ preventScroll: true });
  }, [focusedDate, visibleMonth]);

  const monthsToRender = useMemo(() => {
    const arr = [visibleMonth];
    if (numberOfMonths === 2) {
      arr.push(addMonths(visibleMonth, 1));
    }
    return arr;
  }, [visibleMonth, numberOfMonths]);

  const effectiveShowOutsideDays =
    numberOfMonths === 2 ? false : showOutsideDays;

  const weekdayLabels = useMemo(
    () => getWeekdayLabels(weekStartsOn, locale),
    [weekStartsOn, locale]
  );

  const navigateMonths = useCallback(
    (delta: number) => {
      const next = addMonths(visibleMonth, delta);
      setVisibleMonthRaw(next);
    },
    [visibleMonth, setVisibleMonthRaw]
  );

  const navigateYears = useCallback(
    (delta: number) => {
      if (view === "years") {
        setYearPageStart((prev) => prev + delta * 12);
      } else {
        setVisibleMonthRaw(addYears(visibleMonth, delta));
      }
    },
    [view, visibleMonth, setVisibleMonthRaw]
  );

  const isRangeCandidateBlocked = useCallback(
    (from: Date, candidate: Date): boolean => {
      if (
        excludeDisabledInRange &&
        rangeContainsDisabled(from, candidate, disabledOpts)
      ) {
        return true;
      }
      const spanDays = Math.abs(diffDays(from, candidate)) + 1;
      if (rangeProps.minRangeDays && spanDays < rangeProps.minRangeDays) {
        return true;
      }
      if (rangeProps.maxRangeDays && spanDays > rangeProps.maxRangeDays) {
        return true;
      }
      return false;
    },
    [
      excludeDisabledInRange,
      disabledOpts,
      rangeProps.minRangeDays,
      rangeProps.maxRangeDays,
    ]
  );

  const resolveDragTarget = useCallback(
    (anchor: Date, hitDate: Date): Date => {
      const totalDiff = diffDays(anchor, hitDate);
      const stepDir = totalDiff >= 0 ? 1 : -1;
      const absDays = Math.abs(totalDiff);
      const maxSteps = rangeProps.maxRangeDays
        ? Math.min(absDays, Math.max(0, rangeProps.maxRangeDays - 1))
        : absDays;

      let furthestValid = anchor;
      for (let i = 1; i <= maxSteps; i++) {
        const cand = addDays(anchor, i * stepDir);
        const candDisabled = isDateDisabled(cand, disabledOpts);
        if (candDisabled) {
          if (excludeDisabledInRange) {
            break;
          }
          continue;
        }
        furthestValid = cand;
      }
      return furthestValid;
    },
    [rangeProps.maxRangeDays, disabledOpts, excludeDisabledInRange]
  );

  const handleDayPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, day: Date) => {
      if (!isRangeMode || disabled === true || isDateDisabled(day, disabledOpts)) {
        return;
      }
      if (e.pointerType === "mouse" && e.button !== 0) {
        return;
      }

      if (e.pointerType === "mouse") {
        e.preventDefault();
      }

      const cleanDay = normalizeDate(day);
      let anchor = cleanDay;
      let isEdgeResize = false;

      if (
        rangeValue.from &&
        rangeValue.to &&
        !isSameDay(rangeValue.from, rangeValue.to)
      ) {
        if (isSameDay(cleanDay, rangeValue.from)) {
          anchor = normalizeDate(rangeValue.to);
          isEdgeResize = true;
        } else if (isSameDay(cleanDay, rangeValue.to)) {
          anchor = normalizeDate(rangeValue.from);
          isEdgeResize = true;
        }
      }

      dragCleanupRef.current?.();
      dragRef.current = {
        active: true,
        anchor,
        current: cleanDay,
        lastValid: cleanDay,
        didMove: false,
        pointerId: e.pointerId,
        isEdgeResize,
      };

      const handleWindowPointerMove = (moveEvent: PointerEvent) => {
        const state = dragRef.current;
        if (!state || !state.active) return;
        if (
          state.pointerId !== null &&
          moveEvent.pointerId !== state.pointerId
        ) {
          return;
        }

        const hitEl = document
          .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
          ?.closest<HTMLElement>('[data-slot="calendar-day"]');

        if (!hitEl || !rootRef.current?.contains(hitEl)) return;
        const iso = hitEl.dataset.date;
        if (!iso) return;
        const hitDate = parseISODateString(iso);
        if (!hitDate || isSameDay(hitDate, state.current)) return;

        state.didMove = true;
        state.current = hitDate;

        const resolved = resolveDragTarget(state.anchor, hitDate);
        state.lastValid = resolved;

        const nextDragRange: DateRange = isBeforeDay(resolved, state.anchor)
          ? { from: resolved, to: state.anchor }
          : { from: state.anchor, to: resolved };

        setDragRange(nextDragRange);
        onDragRangeChangeRef.current?.(nextDragRange);
      };

      const finishDrag = (endEvent: PointerEvent) => {
        const state = dragRef.current;
        if (!state || !state.active) return;
        if (
          state.pointerId !== null &&
          endEvent.pointerId !== state.pointerId
        ) {
          return;
        }

        dragRef.current = null;
        dragCleanupRef.current?.();
        dragCleanupRef.current = null;
        setDragRange(null);
        onDragRangeChangeRef.current?.(null);

        if (state.didMove) {
          const [from, to] = isBeforeDay(state.lastValid, state.anchor)
            ? [state.lastValid, state.anchor]
            : [state.anchor, state.lastValid];

          const spanDays = Math.abs(diffDays(from, to)) + 1;
          if (rangeProps.minRangeDays && spanDays < rangeProps.minRangeDays) {
            setRangeValue({ from: state.anchor, to: null });
          } else {
            setRangeValue({ from, to });
          }

          setFocusedDate(state.lastValid);
          suppressNextClickRef.current = true;
          requestAnimationFrame(() => {
            suppressNextClickRef.current = false;
          });
        }
      };

      window.addEventListener("pointermove", handleWindowPointerMove);
      window.addEventListener("pointerup", finishDrag);
      window.addEventListener("pointercancel", finishDrag);

      dragCleanupRef.current = () => {
        window.removeEventListener("pointermove", handleWindowPointerMove);
        window.removeEventListener("pointerup", finishDrag);
        window.removeEventListener("pointercancel", finishDrag);
      };
    },
    [
      isRangeMode,
      disabled,
      disabledOpts,
      rangeValue,
      resolveDragTarget,
      rangeProps.minRangeDays,
      setRangeValue,
    ]
  );

  const handleSelectDay = useCallback(
    (day: Date) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        return;
      }
      if (isDateDisabled(day, disabledOpts)) return;
      const cleanDay = normalizeDate(day);
      setFocusedDate(cleanDay);

      if (!isRangeMode) {
        if (singleProps.allowDeselect && isSameDay(singleValue, cleanDay)) {
          setSingleValue(null);
        } else {
          setSingleValue(cleanDay);
        }
        return;
      }

      // Range selection state machine
      if (!rangeValue.from || (rangeValue.from && rangeValue.to)) {
        setRangeValue({ from: cleanDay, to: null });
        return;
      }

      const start = rangeValue.from;
      const [orderedFrom, orderedTo] = isBeforeDay(cleanDay, start)
        ? [cleanDay, start]
        : [start, cleanDay];

      if (isRangeCandidateBlocked(orderedFrom, orderedTo)) {
        // Restart range cleanly at clicked valid day if span is blocked
        setRangeValue({ from: cleanDay, to: null });
        return;
      }

      setRangeValue({ from: orderedFrom, to: orderedTo });
    },
    [
      disabledOpts,
      isRangeMode,
      singleProps.allowDeselect,
      singleValue,
      setSingleValue,
      rangeValue,
      setRangeValue,
      isRangeCandidateBlocked,
    ]
  );

  const handleDayKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, day: Date) => {
      let nextFocus: Date | null = null;

      switch (e.key) {
        case "ArrowLeft":
          nextFocus = addDays(day, -1);
          break;
        case "ArrowRight":
          nextFocus = addDays(day, 1);
          break;
        case "ArrowUp":
          nextFocus = addDays(day, -7);
          break;
        case "ArrowDown":
          nextFocus = addDays(day, 7);
          break;
        case "Home":
          nextFocus = startOfWeek(day, weekStartsOn);
          break;
        case "End":
          nextFocus = endOfWeek(day, weekStartsOn);
          break;
        case "PageUp":
          nextFocus = e.shiftKey ? addYears(day, -1) : addMonths(day, -1);
          break;
        case "PageDown":
          nextFocus = e.shiftKey ? addYears(day, 1) : addMonths(day, 1);
          break;
        case "Enter":
        case " ":
          e.preventDefault();
          handleSelectDay(day);
          return;
        default:
          return;
      }

      e.preventDefault();
      shouldMoveDomFocusRef.current = true;
      setFocusedDate(nextFocus);
      setHoveredDate(nextFocus);

      const isVisibleInRenderedMonths = monthsToRender.some((m) =>
        isSameMonth(m, nextFocus)
      );
      if (!isVisibleInRenderedMonths) {
        const firstRendered = monthsToRender[0];
        if (isBeforeDay(nextFocus, firstRendered)) {
          setVisibleMonthRaw(
            new Date(nextFocus.getFullYear(), nextFocus.getMonth(), 1)
          );
        } else {
          const offset = numberOfMonths === 2 ? -1 : 0;
          setVisibleMonthRaw(
            addMonths(
              new Date(nextFocus.getFullYear(), nextFocus.getMonth(), 1),
              offset
            )
          );
        }
      }
    },
    [
      weekStartsOn,
      handleSelectDay,
      monthsToRender,
      numberOfMonths,
      setVisibleMonthRaw,
    ]
  );

  // Active range source: live drag preview overrides committed value during drag
  const effectiveRange = dragRange ?? rangeValue;

  // Active preview span when picking second endpoint of range via hover
  const previewBounds = useMemo<{
    from: Date | null;
    to: Date | null;
    blocked: boolean;
  }>(() => {
    if (
      dragRange ||
      !isRangeMode ||
      !rangeValue.from ||
      rangeValue.to ||
      !hoveredDate
    ) {
      return { from: null, to: null, blocked: false };
    }
    const blocked = isRangeCandidateBlocked(rangeValue.from, hoveredDate);
    if (blocked) {
      return { from: rangeValue.from, to: null, blocked: true };
    }
    const [from, to] = isBeforeDay(hoveredDate, rangeValue.from)
      ? [hoveredDate, rangeValue.from]
      : [rangeValue.from, hoveredDate];
    return { from, to, blocked: false };
  }, [dragRange, isRangeMode, rangeValue, hoveredDate, isRangeCandidateBlocked]);

  const activeAccentBg =
    variant === "accent"
      ? "bg-[var(--ui-accent-active)] text-[var(--ui-accent-fg)]"
      : "bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)]";

  const activeBandBg =
    variant === "accent"
      ? "bg-[var(--ui-accent-tint)]"
      : "bg-[var(--ui-slider-rail)]";

  const todayDotSelectedBg =
    variant === "accent"
      ? "bg-[var(--ui-accent-fg)]"
      : "bg-[var(--ui-cta-fg)]";

  const isFullCalendarDisabled = disabled === true;

  return (
    <div
      ref={mergedRef}
      data-slot="calendar-root"
      data-mode={mode}
      data-variant={variant}
      data-dragging={dragRange ? "true" : undefined}
      data-disabled={isFullCalendarDisabled ? "" : undefined}
      className={cn(
        "inline-block select-none",
        dragRange && "cursor-grabbing",
        isFullCalendarDisabled && "opacity-50 pointer-events-none",
        className
      )}
      {...(divProps as React.ComponentProps<"div">)}
    >
      {view === "days" ? (
        <div
          className={cn(
            numberOfMonths === 2
              ? "flex flex-col items-start gap-6 sm:flex-row"
              : "flex flex-col items-start"
          )}
        >
          {monthsToRender.map((monthDate, monthIdx) => {
            const cells = getMonthGrid(
              monthDate.getFullYear(),
              monthDate.getMonth(),
              weekStartsOn
            );
            const showPrev = monthIdx === 0;
            const showNext = monthIdx === monthsToRender.length - 1;

            // Ensure exactly one cell in this calendar holds tabIndex={0}
            const hasFocusedInsideMonth = isSameMonth(focusedDate, monthDate);
            const fallbackFocusDate =
              monthIdx === 0 &&
              !monthsToRender.some((m) => isSameMonth(focusedDate, m))
                ? new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
                : null;

            return (
              <div
                key={`${monthDate.getFullYear()}-${monthDate.getMonth()}`}
                className="w-[252px] shrink-0"
              >
                {/* Fixed-height Header */}
                <div className="mb-2 flex h-9 items-center justify-between">
                  {showPrev ? (
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() => navigateMonths(-1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  ) : (
                    <span className="h-8 w-8" aria-hidden="true" />
                  )}

                  <button
                    type="button"
                    aria-label="Choose month and year"
                    onClick={() => {
                      setVisibleMonthRaw(monthDate);
                      setYearPageStart(
                        Math.floor(monthDate.getFullYear() / 12) * 12
                      );
                      setView("months");
                    }}
                    className="rounded-full px-3 py-1 text-[14px] font-medium text-[var(--ui-fg)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                  >
                    {formatMonthYear(monthDate, locale)}
                  </button>

                  {showNext ? (
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() => navigateMonths(1)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  ) : (
                    <span className="h-8 w-8" aria-hidden="true" />
                  )}
                </div>

                {/* Weekday Column Headers */}
                <div
                  role="row"
                  className="grid h-7 grid-cols-7 items-center"
                >
                  {weekdayLabels.map((wd) => (
                    <div
                      key={wd}
                      role="columnheader"
                      aria-label={wd}
                      className="flex h-7 w-[36px] items-center justify-center text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]"
                    >
                      {wd}
                    </div>
                  ))}
                </div>

                {/* Fixed 6-row (42-cell) Day Grid — Zero Height Shift */}
                <div
                  role="grid"
                  aria-label={formatMonthYear(monthDate, locale)}
                  onMouseLeave={() => setHoveredDate(null)}
                  className={cn(
                    "grid grid-cols-7 gap-x-0 gap-y-1",
                    isRangeMode && "touch-none"
                  )}
                >
                  {cells.map((cellDate, cellIdx) => {
                    const isOutside = !isSameMonth(cellDate, monthDate);
                    if (isOutside && !effectiveShowOutsideDays) {
                      return (
                        <div
                          key={toISODateString(cellDate)}
                          className="h-[36px] w-[36px]"
                          aria-hidden="true"
                        />
                      );
                    }

                    const isDayDisabled = isDateDisabled(cellDate, disabledOpts);
                    const isToday = isSameDay(cellDate, today);
                    const isoKey = toISODateString(cellDate);

                    let isSelected = false;
                    let isRangeStart = false;
                    let isRangeEnd = false;
                    let isRangeMiddle = false;
                    let isRangePreview = false;

                    if (!isRangeMode) {
                      isSelected = !isOutside && isSameDay(cellDate, singleValue);
                    } else if (!isOutside) {
                      const activeFrom = effectiveRange.from;
                      const activeTo = effectiveRange.to;

                      if (activeFrom && activeTo) {
                        isRangeStart = isSameDay(cellDate, activeFrom);
                        isRangeEnd = isSameDay(cellDate, activeTo);
                        isSelected = isRangeStart || isRangeEnd;
                        isRangeMiddle =
                          !isSelected &&
                          isWithinRange(cellDate, activeFrom, activeTo);
                      } else if (activeFrom) {
                        isRangeStart = isSameDay(cellDate, activeFrom);
                        isSelected = isRangeStart;
                        if (previewBounds.from && previewBounds.to) {
                          const inPrev = isWithinRange(
                            cellDate,
                            previewBounds.from,
                            previewBounds.to
                          );
                          isRangePreview = inPrev;
                          isRangeStart = isSameDay(cellDate, previewBounds.from);
                          isRangeEnd = isSameDay(cellDate, previewBounds.to);
                          isRangeMiddle =
                            inPrev && !isRangeStart && !isRangeEnd;
                        }
                      }
                    }

                    const colIdx = cellIdx % 7;
                    const isSingleDayRange = isRangeStart && isRangeEnd;
                    const showBand =
                      !isOutside &&
                      !isSingleDayRange &&
                      (isRangeMiddle ||
                        (isRangeStart &&
                          (Boolean(effectiveRange.to) ||
                            Boolean(previewBounds.to))) ||
                        (isRangeEnd &&
                          (Boolean(effectiveRange.to) ||
                            Boolean(previewBounds.to))));

                    const isBlockedHover =
                      isRangeMode &&
                      previewBounds.blocked &&
                      hoveredDate !== null &&
                      isSameDay(cellDate, hoveredDate);

                    const isFocusable =
                      !isOutside &&
                      ((hasFocusedInsideMonth &&
                        isSameDay(cellDate, focusedDate)) ||
                        (fallbackFocusDate !== null &&
                          isSameDay(cellDate, fallbackFocusDate)));

                    return (
                      <div
                        key={isoKey}
                        role="gridcell"
                        aria-selected={isSelected || isRangeMiddle || undefined}
                        className="relative flex h-[36px] w-[36px] items-center justify-center"
                      >
                        {showBand ? (
                          <span
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none absolute inset-y-0",
                              activeBandBg,
                              isRangeStart && "left-1/2 right-0",
                              isRangeEnd && "left-0 right-1/2",
                              isRangeMiddle && "inset-x-0",
                              colIdx === 0 && "rounded-l-[10px]",
                              colIdx === 6 && "rounded-r-[10px]"
                            )}
                          />
                        ) : null}

                        <button
                          type="button"
                          tabIndex={isFocusable ? 0 : -1}
                          disabled={isDayDisabled}
                          data-slot="calendar-day"
                          data-date={isoKey}
                          data-selected={isSelected ? "true" : undefined}
                          data-range-start={isRangeStart ? "true" : undefined}
                          data-range-end={isRangeEnd ? "true" : undefined}
                          data-range-middle={isRangeMiddle ? "true" : undefined}
                          data-range-preview={
                            isRangePreview ? "true" : undefined
                          }
                          data-range-blocked={
                            isBlockedHover ? "true" : undefined
                          }
                          data-today={isToday ? "true" : undefined}
                          data-outside={isOutside ? "true" : undefined}
                          data-disabled={isDayDisabled ? "true" : undefined}
                          aria-current={isToday ? "date" : undefined}
                          aria-disabled={isDayDisabled || undefined}
                          onPointerDown={(e) =>
                            handleDayPointerDown(e, cellDate)
                          }
                          onClick={() => handleSelectDay(cellDate)}
                          onMouseEnter={() => {
                            if (isRangeMode && rangeValue.from && !rangeValue.to) {
                              setHoveredDate(cellDate);
                            }
                          }}
                          onFocus={() => {
                            if (!isOutside) {
                              setFocusedDate(cellDate);
                              if (
                                isRangeMode &&
                                rangeValue.from &&
                                !rangeValue.to
                              ) {
                                setHoveredDate(cellDate);
                              }
                            }
                          }}
                          onKeyDown={(e) => handleDayKeyDown(e, cellDate)}
                          className={cn(
                            "relative z-10 flex h-[36px] w-[36px] items-center justify-center rounded-[10px]",
                            "text-[13px] font-medium tabular-nums outline-none",
                            "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                            "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                            isSelected
                              ? activeAccentBg
                              : isBlockedHover
                                ? "bg-[var(--ui-danger-tint)] text-[var(--ui-danger)] cursor-not-allowed"
                                : isDayDisabled
                                  ? "text-[var(--ui-fg-disabled)] opacity-45 line-through cursor-not-allowed"
                                  : isOutside
                                    ? "text-[var(--ui-fg-disabled)] hover:bg-[var(--ui-tab-active)]"
                                    : isRangeMiddle
                                      ? "text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)]"
                                      : "text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)]"
                          )}
                        >
                          <span>{cellDate.getDate()}</span>
                          {isToday ? (
                            <span
                              aria-hidden="true"
                              className={cn(
                                "pointer-events-none absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full",
                                isSelected
                                  ? todayDotSelectedBg
                                  : "bg-[var(--ui-fg)]"
                              )}
                            />
                          ) : null}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : view === "months" ? (
        /* 12-Month Quick-Jump View (identical height to prevent shift) */
        <div
          className={cn(
            numberOfMonths === 2 ? "w-[528px] max-w-full" : "w-[252px]"
          )}
        >
          <div className="mb-2 flex h-9 items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              onClick={() => navigateYears(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <button
              type="button"
              onClick={() => {
                setYearPageStart(
                  Math.floor(visibleMonth.getFullYear() / 12) * 12
                );
                setView("years");
              }}
              className="rounded-full px-3 py-1 font-mono text-[14px] font-medium text-[var(--ui-fg)] tabular-nums transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              {visibleMonth.getFullYear()}
            </button>

            <button
              type="button"
              aria-label="Next year"
              onClick={() => navigateYears(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid h-[264px] grid-cols-3 content-center gap-2 py-2">
            {MONTH_SHORT_LABELS.map((label, mIdx) => {
              const isCurrent = visibleMonth.getMonth() === mIdx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    const targetMonth = new Date(
                      visibleMonth.getFullYear(),
                      mIdx,
                      1
                    );
                    setVisibleMonthRaw(targetMonth);
                    setFocusedDate(targetMonth);
                    setView("days");
                  }}
                  className={cn(
                    "h-11 rounded-[12px] text-[13px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                    "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                    isCurrent
                      ? activeAccentBg
                      : "bg-[var(--ui-track)] text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)]"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* 12-Year Decade Quick-Jump View */
        <div
          className={cn(
            numberOfMonths === 2 ? "w-[528px] max-w-full" : "w-[252px]"
          )}
        >
          <div className="mb-2 flex h-9 items-center justify-between">
            <button
              type="button"
              aria-label="Previous 12 years"
              onClick={() => navigateYears(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <span className="font-mono text-[14px] font-medium text-[var(--ui-fg)] tabular-nums">
              {yearPageStart} – {yearPageStart + 11}
            </span>

            <button
              type="button"
              aria-label="Next 12 years"
              onClick={() => navigateYears(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid h-[264px] grid-cols-3 content-center gap-2 py-2">
            {Array.from({ length: 12 }, (_, idx) => yearPageStart + idx).map(
              (yr) => {
                const isCurrent = visibleMonth.getFullYear() === yr;
                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      const target = new Date(yr, visibleMonth.getMonth(), 1);
                      setVisibleMonthRaw(target);
                      setView("months");
                    }}
                    className={cn(
                      "h-11 rounded-[12px] font-mono text-[13px] font-medium tabular-nums transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                      "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                      isCurrent
                        ? activeAccentBg
                        : "bg-[var(--ui-track)] text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)]"
                    )}
                  >
                    {yr}
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const Calendar = Object.assign(CalendarRoot, {
  Presets: CalendarPresets,
});
