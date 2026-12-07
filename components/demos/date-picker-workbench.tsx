"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import {
  Calendar,
  DatePicker,
  TimeSlotPicker,
  type CalendarPreset,
  type CalendarVariant,
  type TimeSlotFormat,
  type TimeSlotInterval,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  addDays,
  diffDays,
  formatDateMediumWithWeekday,
  formatDateRange,
  formatDateShort,
  formatTimeMinutes,
  toISODateString,
  type DateRange,
} from "@/lib/date";
import type { RegistryItem } from "@/lib/registry";

const BASE_TODAY = new Date(2026, 11, 6);

const RANGE_PRESETS: CalendarPreset[] = [
  {
    label: "Next 7 Days",
    value: { from: BASE_TODAY, to: addDays(BASE_TODAY, 6) },
  },
  {
    label: "Next 14 Days",
    value: { from: BASE_TODAY, to: addDays(BASE_TODAY, 13) },
  },
  {
    label: "This Month",
    value: { from: new Date(2026, 11, 1), to: new Date(2026, 11, 31) },
  },
  {
    label: "Next 30 Days",
    value: { from: BASE_TODAY, to: addDays(BASE_TODAY, 29) },
  },
];

const DUAL_MONTH_RANGE_CODE = `import { useState } from "react";
import { DatePicker } from "@/components/ui/date-picker";
import { addDays, type DateRange } from "@/lib/date";

const today = new Date(2026, 11, 6);

const presets = [
  { label: "Next 7 Days", value: { from: today, to: addDays(today, 6) } },
  { label: "Next 14 Days", value: { from: today, to: addDays(today, 13) } },
  { label: "This Month", value: { from: new Date(2026, 11, 1), to: new Date(2026, 11, 31) } },
  { label: "Next 30 Days", value: { from: today, to: addDays(today, 29) } },
];

export function DualMonthRangePickerExample() {
  const [range, setRange] = useState<DateRange>({
    from: new Date(2026, 11, 8),
    to: new Date(2026, 11, 16),
  });

  return (
    <DatePicker.Root
      mode="range"
      numberOfMonths={2}
      value={range}
      onValueChange={setRange}
    >
      <DatePicker.Trigger placeholder="Choose date window" clearable />
      <DatePicker.Content presets={presets} />
    </DatePicker.Root>
  );
}`;

const SINGLE_ACCENT_PICKER_CODE = `import { useState } from "react";
import { DatePicker } from "@/components/ui/date-picker";

export function SingleDateAccentExample() {
  const [date, setDate] = useState<Date | null>(new Date(2026, 11, 18));

  return (
    <DatePicker.Root
      mode="single"
      variant="accent"
      value={date}
      onValueChange={setDate}
      minDate={new Date(2026, 11, 1)}
      maxDate={new Date(2027, 2, 31)}
    >
      <DatePicker.Trigger placeholder="Pick launch date" clearable />
      <DatePicker.Content />
    </DatePicker.Root>
  );
}`;

const INLINE_BLACKOUT_CALENDAR_CODE = `import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { toISODateString, type DateRange } from "@/lib/date";

const HOLIDAYS = new Set(["2026-12-25", "2026-12-26", "2027-01-01"]);

export function InlineBlackoutCalendarExample() {
  const [range, setRange] = useState<DateRange>({
    from: new Date(2026, 11, 14),
    to: new Date(2026, 11, 18),
  });

  return (
    <Calendar
      mode="range"
      value={range}
      onValueChange={setRange}
      excludeDisabledInRange={true}
      disabled={(date) => {
        const day = date.getDay();
        return day === 0 || day === 6 || HOLIDAYS.has(toISODateString(date));
      }}
    />
  );
}`;

const SCHEDULER_CODE = `import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { TimeSlotPicker } from "@/components/ui/time-slot-picker";

export function AppointmentSchedulerExample() {
  const [date, setDate] = useState<Date | null>(new Date(2026, 11, 9));
  const [slot, setSlot] = useState<number | null>(630);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr]">
      <Calendar
        mode="single"
        value={date}
        onValueChange={setDate}
        minDate={new Date(2026, 11, 6)}
      />

      <TimeSlotPicker.Root
        value={slot}
        onValueChange={setSlot}
        interval={30}
        disabledSlots={[600, 780, 900]}
        timezone="WAT · UTC+1"
      >
        <TimeSlotPicker.Header />
        <TimeSlotPicker.Grid />
      </TimeSlotPicker.Root>
    </div>
  );
}`;

const BLACKOUT_HOLIDAYS = new Set([
  "2026-12-24",
  "2026-12-25",
  "2026-12-31",
  "2027-01-01",
]);

function isWeekendOrHoliday(date: Date): boolean {
  const day = date.getDay();
  if (day === 0 || day === 6) return true;
  return BLACKOUT_HOLIDAYS.has(toISODateString(date));
}

function getDeterministicBookedSlots(date: Date | null): number[] {
  if (!date) return [600, 780, 900];
  const day = date.getDate();
  if (day % 3 === 0) return [600, 690, 810, 930];
  if (day % 2 === 0) return [570, 720, 840, 960];
  return [630, 750, 870];
}

function BentoToggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className="flex h-10 items-center gap-3 rounded-[100px] bg-[var(--ui-track)] pl-4 pr-2.5 text-[13px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-[100px] p-0.5 transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          checked ? "bg-[var(--ui-cta-bg)]" : "bg-[var(--ui-tile)]"
        )}
      >
        <span
          className={cn(
            "block h-4 w-4 rounded-full transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            checked
              ? "translate-x-4 bg-[var(--ui-cta-fg)]"
              : "translate-x-0 bg-[var(--ui-fg-muted)]"
          )}
        />
      </span>
    </button>
  );
}

export interface DatePickerWorkbenchProps {
  registryItems: RegistryItem[];
}

export function DatePickerWorkbench({
  registryItems,
}: DatePickerWorkbenchProps) {
  // Card 1: Dual-Month Range Picker
  const [rangePickerVal, setRangePickerVal] = useState<DateRange>({
    from: new Date(2026, 11, 8),
    to: new Date(2026, 11, 16),
  });

  // Card 2: Single Date Picker (Focal Accent Control)
  const [launchDate, setLaunchDate] = useState<Date | null>(
    new Date(2026, 11, 18)
  );

  // Card 3: Inline Calendar & Blackout Dates
  const [blackoutRange, setBlackoutRange] = useState<DateRange>({
    from: new Date(2026, 11, 14),
    to: new Date(2026, 11, 18),
  });

  // Card 4: Appointment & Time-Slot Scheduler
  const [apptDate, setApptDate] = useState<Date | null>(new Date(2026, 11, 9));
  const [apptSlot, setApptSlot] = useState<number | null>(630);
  const [apptInterval, setApptInterval] = useState<TimeSlotInterval>(30);
  const [apptFormat, setApptFormat] = useState<TimeSlotFormat>("12h");
  const [bookingState, setBookingState] = useState<"idle" | "loading" | "done">(
    "idle"
  );
  const bookingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (bookingTimerRef.current) clearTimeout(bookingTimerRef.current);
    };
  }, []);

  const bookedSlots = useMemo(
    () => getDeterministicBookedSlots(apptDate),
    [apptDate]
  );

  const handleConfirmBooking = () => {
    if (!apptDate || apptSlot === null || bookingState === "loading") return;
    setBookingState("loading");
    if (bookingTimerRef.current) clearTimeout(bookingTimerRef.current);
    bookingTimerRef.current = setTimeout(() => {
      setBookingState("done");
      bookingTimerRef.current = setTimeout(() => {
        setBookingState("idle");
      }, 1800);
    }, 650);
  };

  // Card 5: Edge-Case Lab
  const [labMode, setLabMode] = useState<"single" | "range">("range");
  const [labSingle, setLabSingle] = useState<Date | null>(
    new Date(2026, 11, 10)
  );
  const [labRange, setLabRange] = useState<DateRange>({
    from: new Date(2026, 11, 10),
    to: new Date(2026, 11, 17),
  });
  const [labMonths, setLabMonths] = useState<1 | 2>(1);
  const [labWeekStart, setLabWeekStart] = useState<0 | 1>(0);
  const [labVariant, setLabVariant] = useState<CalendarVariant>("monochrome");
  const [labDisableWeekends, setLabDisableWeekends] = useState(false);
  const [labBlockOverDisabled, setLabBlockOverDisabled] = useState(true);
  const [labShowOutside, setLabShowOutside] = useState(true);
  const [labDisabledAll, setLabDisabledAll] = useState(false);

  const rangeSpanText = useMemo(() => {
    if (!rangePickerVal.from || !rangePickerVal.to) return "Select range";
    const days =
      Math.abs(diffDays(rangePickerVal.from, rangePickerVal.to)) + 1;
    return `${days} ${days === 1 ? "day" : "days"} selected`;
  }, [rangePickerVal]);

  const schedulerSummaryText = useMemo(() => {
    if (!apptDate) return "Choose a date";
    const datePart = formatDateMediumWithWeekday(apptDate);
    if (apptSlot === null) return `${datePart} · Pick time`;
    return `${datePart} · ${formatTimeMinutes(apptSlot, apptFormat)}`;
  }, [apptDate, apptSlot, apptFormat]);

  return (
    <WorkbenchShell
      activePath="/components/date-picker"
      breadcrumb="Controls / Date & Time Picker"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Date &amp; Time Picker
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Zero-dependency calendar, floating portal date-range picker, and
            roving-keyboard time-slot scheduler engineered with DST-safe local
            calendar math and fixed 6-row grid stability.
          </p>
        </header>

        {/* Bento Showcase Grid */}
        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1: Dual-Month Date Range Picker + Quick Presets */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Dual-Month Date Range Picker"
            description="Floating portal popover supporting press-drag-release selection, endpoint edge-resizing, tap-to-select, preset sidebar, and automatic viewport collision flipping."
            code={DUAL_MONTH_RANGE_CODE}
            codeFilename="dual-month-range-picker.tsx"
            headerAction={
              <span className="font-mono text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                {rangeSpanText}
              </span>
            }
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="max-w-[380px]">
                <DatePicker.Root
                  mode="range"
                  numberOfMonths={2}
                  value={rangePickerVal}
                  onValueChange={setRangePickerVal}
                >
                  <DatePicker.Trigger
                    placeholder="Choose date window"
                    clearable
                  />
                  <DatePicker.Content presets={RANGE_PRESETS} />
                </DatePicker.Root>
              </div>
              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Active selection:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {formatDateRange(rangePickerVal) || "None"}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 2: Single Date Picker (Focal Accent Variant) */}
          <ShowcaseCard
            title="Single Date Picker"
            description="Focal accent picker featuring month/year quick-jump views, min/max bounds, and keyboard focus restoration."
            code={SINGLE_ACCENT_PICKER_CODE}
            codeFilename="single-date-picker.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <DatePicker.Root
                mode="single"
                variant="accent"
                value={launchDate}
                onValueChange={setLaunchDate}
                minDate={new Date(2026, 11, 1)}
                maxDate={new Date(2027, 2, 31)}
              >
                <DatePicker.Trigger placeholder="Pick launch date" clearable />
                <DatePicker.Content />
              </DatePicker.Root>
              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                ISO payload:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {launchDate ? toISODateString(launchDate) : "null"}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3: Inline Calendar & Blackout Dates */}
          <ShowcaseCard
            title="Inline Calendar & Blackout Dates"
            description="Drag-to-select or tap-to-select embedded range calendar that blocks weekends and holidays, stopping dragged spans cleanly at blackout boundaries."
            code={INLINE_BLACKOUT_CALENDAR_CODE}
            codeFilename="inline-blackout-calendar.tsx"
          >
            <div className="flex flex-col items-center gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Calendar
                mode="range"
                today={BASE_TODAY}
                defaultMonth={new Date(2026, 11, 1)}
                value={blackoutRange}
                onValueChange={setBlackoutRange}
                excludeDisabledInRange={true}
                disabled={isWeekendOrHoliday}
              />
              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Selected:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {formatDateRange(blackoutRange) || "Pick start date"}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 4: Appointment & Time-Slot Scheduler */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Appointment & Time-Slot Scheduler"
            description="Paired inline calendar and grouped time-slot grid with dynamic booked slots, interval switching, and zero-reflow confirmation."
            code={SCHEDULER_CODE}
            codeFilename="appointment-scheduler.tsx"
            headerAction={
              <span className="font-mono text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                {schedulerSummaryText}
              </span>
            }
          >
            <div className="flex flex-col gap-6 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-[auto_1fr]">
                {/* Left: Inline Single Calendar */}
                <div className="flex justify-center border-b border-[var(--ui-hairline)] pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8">
                  <Calendar
                    mode="single"
                    today={BASE_TODAY}
                    defaultMonth={new Date(2026, 11, 1)}
                    value={apptDate}
                    onValueChange={(nextDate) => {
                      setApptDate(nextDate);
                      setBookingState("idle");
                      const nextBooked = getDeterministicBookedSlots(nextDate);
                      if (apptSlot !== null && nextBooked.includes(apptSlot)) {
                        setApptSlot(null);
                      }
                    }}
                    minDate={BASE_TODAY}
                  />
                </div>

                {/* Right: TimeSlotPicker + Interval Controls */}
                <div className="flex flex-col justify-between gap-5">
                  <TimeSlotPicker.Root
                    value={apptSlot}
                    onValueChange={(next) => {
                      setApptSlot(next);
                      setBookingState("idle");
                    }}
                    startMinutes={540}
                    endMinutes={1050}
                    interval={apptInterval}
                    timeFormat={apptFormat}
                    onTimeFormatChange={setApptFormat}
                    disabledSlots={bookedSlots}
                    timezone="WAT · UTC+1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-[14px] font-medium text-[var(--ui-fg)]">
                          {apptDate
                            ? formatDateShort(apptDate)
                            : "Select a date"}
                        </span>
                        <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                          WAT · UTC+1
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Interval Switcher */}
                        <div
                          role="group"
                          aria-label="Slot duration"
                          className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[3px]"
                        >
                          {([15, 30, 60] as const).map((mins) => (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setApptInterval(mins)}
                              className={cn(
                                "h-7 rounded-[100px] px-2.5 font-mono text-[12px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                                apptInterval === mins
                                  ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                                  : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                              )}
                            >
                              {mins}m
                            </button>
                          ))}
                        </div>

                        <TimeSlotPicker.FormatToggle />
                      </div>
                    </div>

                    <TimeSlotPicker.Grid />
                  </TimeSlotPicker.Root>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ui-hairline)] pt-4">
                    <span className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                      {apptDate && apptSlot !== null
                        ? `${formatDateShort(apptDate)} at ${formatTimeMinutes(
                            apptSlot,
                            apptFormat
                          )}`
                        : "Select an available slot to continue"}
                    </span>

                    <button
                      type="button"
                      disabled={!apptDate || apptSlot === null}
                      onClick={handleConfirmBooking}
                      className={cn(
                        "inline-flex h-10 w-[168px] items-center justify-center gap-2 rounded-[100px] px-5 text-[13px] font-medium",
                        "bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)]",
                        "transition-[background-color,opacity,transform] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                        "hover:bg-[var(--ui-cta-bg-hover)] active:scale-[0.985] outline-none",
                        "focus-visible:shadow-[0_0_0_2px_var(--ui-tile),0_0_0_4px_var(--ui-focus-ring)]",
                        (!apptDate || apptSlot === null) &&
                          "opacity-40 cursor-not-allowed"
                      )}
                    >
                      {bookingState === "loading" ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Confirming</span>
                        </>
                      ) : bookingState === "done" ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Booked</span>
                        </>
                      ) : (
                        <span>Confirm Booking</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 5: Interactive Edge-Case Lab */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Interactive Edge-Case Lab"
            description="Test single vs. range selection, 1-month vs. 2-month grids, Sunday/Monday starts, blackout constraints, and full roving keyboard traversal."
          >
            <div className="flex flex-col gap-6">
              {/* Top Recessed Calendar Stage */}
              <div className="flex flex-col items-center gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
                {labMode === "single" ? (
                  <Calendar
                    mode="single"
                    today={BASE_TODAY}
                    defaultMonth={new Date(2026, 11, 1)}
                    value={labSingle}
                    onValueChange={setLabSingle}
                    numberOfMonths={labMonths}
                    weekStartsOn={labWeekStart}
                    variant={labVariant}
                    showOutsideDays={labShowOutside}
                    disabled={
                      labDisabledAll
                        ? true
                        : labDisableWeekends
                          ? (d) => d.getDay() === 0 || d.getDay() === 6
                          : undefined
                    }
                  />
                ) : (
                  <Calendar
                    mode="range"
                    today={BASE_TODAY}
                    defaultMonth={new Date(2026, 11, 1)}
                    value={labRange}
                    onValueChange={setLabRange}
                    numberOfMonths={labMonths}
                    weekStartsOn={labWeekStart}
                    variant={labVariant}
                    showOutsideDays={labShowOutside}
                    excludeDisabledInRange={labBlockOverDisabled}
                    disabled={
                      labDisabledAll
                        ? true
                        : labDisableWeekends
                          ? (d) => d.getDay() === 0 || d.getDay() === 6
                          : undefined
                    }
                  />
                )}

                {/* Quiet ISO Telemetry Footer */}
                <div className="flex w-full flex-wrap items-center justify-between gap-4 border-t border-[var(--ui-hairline)] pt-3.5 font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                  <span>
                    ISO:{" "}
                    <span className="text-[var(--ui-fg)]">
                      {labMode === "single"
                        ? labSingle
                          ? toISODateString(labSingle)
                          : "null"
                        : `${
                            labRange.from
                              ? toISODateString(labRange.from)
                              : "null"
                          } → ${
                            labRange.to ? toISODateString(labRange.to) : "null"
                          }`}
                    </span>
                  </span>
                  <span>
                    Keys: Arrow · Home/End · PgUp/PgDn · Enter
                  </span>
                </div>
              </div>

              {/* Tidy Controls Matrix */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Mode */}
                  <div
                    role="group"
                    aria-label="Calendar selection mode"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    {(["single", "range"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLabMode(m)}
                        className={cn(
                          "h-8 rounded-[100px] px-3.5 text-[13px] font-medium capitalize transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labMode === m
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {/* Months */}
                  <div
                    role="group"
                    aria-label="Number of visible months"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    <span className="px-2.5 text-[12px] font-medium text-[var(--ui-fg-muted)]">
                      Months
                    </span>
                    {([1, 2] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setLabMonths(n)}
                        className={cn(
                          "h-8 rounded-[100px] px-3 font-mono text-[12px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labMonths === n
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>

                  {/* Week Starts */}
                  <div
                    role="group"
                    aria-label="Week start day"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    {(
                      [
                        { val: 0, label: "Sun" },
                        { val: 1, label: "Mon" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setLabWeekStart(opt.val)}
                        className={cn(
                          "h-8 rounded-[100px] px-3.5 text-[13px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labWeekStart === opt.val
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Style Variant */}
                  <div
                    role="group"
                    aria-label="Calendar visual variant"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    {(["monochrome", "accent"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setLabVariant(v)}
                        className={cn(
                          "h-8 rounded-[100px] px-3.5 text-[13px] font-medium capitalize transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labVariant === v
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tactile Switches */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <BentoToggle
                    label="Disable Weekends"
                    checked={labDisableWeekends}
                    onCheckedChange={setLabDisableWeekends}
                  />
                  <BentoToggle
                    label="Block Range Over Disabled"
                    checked={labBlockOverDisabled}
                    onCheckedChange={setLabBlockOverDisabled}
                  />
                  <BentoToggle
                    label="Outside Days"
                    checked={labShowOutside}
                    onCheckedChange={setLabShowOutside}
                  />
                  <BentoToggle
                    label="Disabled"
                    checked={labDisabledAll}
                    onCheckedChange={setLabDisabledAll}
                  />
                </div>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        {/* Card 6: Installation & Open-Code Source */}
        <InstallSection items={registryItems} defaultItem="date-picker" />
      </div>
    </WorkbenchShell>
  );
}
