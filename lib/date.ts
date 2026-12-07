/**
 * Pure Timezone- & DST-Safe Local Calendar Arithmetic & Formatting Primitives
 */

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

export interface DateDisabledOptions {
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean | ((date: Date) => boolean);
}

const MS_PER_DAY = 86_400_000;

/**
 * Strips hours/minutes/seconds/ms, returning local calendar midnight.
 */
export function normalizeDate(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Produces an integer key YYYYMMDD for O(1), DST-immune day comparisons.
 */
export function toDayKey(date: Date): number {
  return (
    date.getFullYear() * 10000 +
    (date.getMonth() + 1) * 100 +
    date.getDate()
  );
}

/**
 * Formats a local Date into "YYYY-MM-DD" without UTC shift.
 */
export function toISODateString(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Strictly parses a "YYYY-MM-DD" string into a local Date without UTC shift.
 * Returns null if the string is malformed or represents an invalid calendar date.
 */
export function parseISODateString(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isSameDay(
  a: Date | null | undefined,
  b: Date | null | undefined
): boolean {
  if (!a || !b) return false;
  return toDayKey(a) === toDayKey(b);
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function isBeforeDay(a: Date, b: Date): boolean {
  return toDayKey(a) < toDayKey(b);
}

export function isAfterDay(a: Date, b: Date): boolean {
  return toDayKey(a) > toDayKey(b);
}

/**
 * Checks whether `day` falls inclusively inside `[from, to]`.
 * Automatically normalizes if `from > to` (useful for live hover previews).
 */
export function isWithinRange(
  day: Date,
  from: Date | null | undefined,
  to: Date | null | undefined
): boolean {
  if (!from || !to) return false;
  const k = toDayKey(day);
  const kFrom = toDayKey(from);
  const kTo = toDayKey(to);
  const start = Math.min(kFrom, kTo);
  const end = Math.max(kFrom, kTo);
  return k >= start && k <= end;
}

/**
 * DST-safe local day addition via calendar constructor.
 */
export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

/**
 * Clamps day-of-month to target month's last day (e.g., Jan 31 + 1 month -> Feb 28/29).
 */
export function addMonths(date: Date, amount: number): Date {
  const totalMonths = date.getFullYear() * 12 + date.getMonth() + amount;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDayInTarget = new Date(targetYear, targetMonth + 1, 0).getDate();
  const clampedDay = Math.min(date.getDate(), maxDayInTarget);
  return new Date(targetYear, targetMonth, clampedDay);
}

/**
 * Clamps Feb 29 -> Feb 28 cleanly when moving to non-leap years.
 */
export function addYears(date: Date, amount: number): Date {
  return addMonths(date, amount * 12);
}

export function startOfWeek(date: Date, weekStartsOn: 0 | 1 = 0): Date {
  const normalized = normalizeDate(date);
  const day = normalized.getDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDays(normalized, -diff);
}

export function endOfWeek(date: Date, weekStartsOn: 0 | 1 = 0): Date {
  return addDays(startOfWeek(date, weekStartsOn), 6);
}

/**
 * DST-immune integer day difference (to - from) via UTC midnight timestamps.
 */
export function diffDays(from: Date, to: Date): number {
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / MS_PER_DAY);
}

/**
 * Always returns an exact 42-cell (6 rows × 7 columns) calendar matrix
 * so month transitions produce zero vertical height shift.
 */
export function getMonthGrid(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 0
): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const gridStart = startOfWeek(firstOfMonth, weekStartsOn);
  const cells: Date[] = new Array(42);
  for (let i = 0; i < 42; i++) {
    cells[i] = addDays(gridStart, i);
  }
  return cells;
}

/**
 * Generates crisp 2-letter weekday headers (e.g., Su, Mo, Tu, We, Th, Fr, Sa).
 */
export function getWeekdayLabels(
  weekStartsOn: 0 | 1 = 0,
  locale = "en-US"
): string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  // 2026-12-06 is a Sunday
  const baseSunday = new Date(2026, 11, 6);
  const labels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(baseSunday, (weekStartsOn + i) % 7);
    const short = formatter.format(d);
    labels.push(short.slice(0, 2));
  }
  return labels;
}

export function formatMonthYear(date: Date, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatDateShort(date: Date, locale = "en-US"): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatDateMediumWithWeekday(
  date: Date,
  locale = "en-US"
): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}

/**
 * Smart date-range formatter:
 * - Same month & year: "Dec 6 – 14, 2026"
 * - Same year, different month: "Nov 28 – Dec 14, 2026"
 * - Different years: "Dec 28, 2026 – Jan 4, 2027"
 * - Partial (`from` only): "Dec 6, 2026 – ..."
 */
export function formatDateRange(
  range: DateRange | null | undefined,
  locale = "en-US"
): string {
  if (!range || (!range.from && !range.to)) return "";
  if (range.from && !range.to) {
    return `${formatDateShort(range.from, locale)} – ...`;
  }
  if (!range.from && range.to) {
    return `... – ${formatDateShort(range.to, locale)}`;
  }

  const rawFrom = range.from as Date;
  const rawTo = range.to as Date;
  const [start, end] = isAfterDay(rawFrom, rawTo)
    ? [rawTo, rawFrom]
    : [rawFrom, rawTo];

  if (isSameDay(start, end)) {
    return formatDateShort(start, locale);
  }

  if (start.getFullYear() !== end.getFullYear()) {
    return `${formatDateShort(start, locale)} – ${formatDateShort(end, locale)}`;
  }

  const monthDayFmt = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  });

  if (start.getMonth() === end.getMonth()) {
    return `${monthDayFmt.format(start)} – ${end.getDate()}, ${end.getFullYear()}`;
  }

  return `${monthDayFmt.format(start)} – ${monthDayFmt.format(end)}, ${end.getFullYear()}`;
}

export function isDateDisabled(
  date: Date,
  opts: DateDisabledOptions = {}
): boolean {
  const { minDate, maxDate, disabled } = opts;
  if (disabled === true) return true;
  if (minDate && isBeforeDay(date, minDate)) return true;
  if (maxDate && isAfterDay(date, maxDate)) return true;
  if (typeof disabled === "function" && disabled(normalizeDate(date))) {
    return true;
  }
  return false;
}

/**
 * Walks day-by-day between `from` and `to` (inclusive) to detect any disabled blackout date.
 */
export function rangeContainsDisabled(
  from: Date,
  to: Date,
  opts: DateDisabledOptions = {}
): boolean {
  const [start, end] = isAfterDay(from, to)
    ? [normalizeDate(to), normalizeDate(from)]
    : [normalizeDate(from), normalizeDate(to)];

  const totalDays = diffDays(start, end);
  for (let i = 0; i <= totalDays; i++) {
    if (isDateDisabled(addDays(start, i), opts)) {
      return true;
    }
  }
  return false;
}

/**
 * Formats minutes since midnight into "9:30 AM" (12h) or "09:30" (24h).
 */
export function formatTimeMinutes(
  totalMinutes: number,
  format: "12h" | "24h"
): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const minStr = String(mins).padStart(2, "0");

  if (format === "24h") {
    return `${String(hours24).padStart(2, "0")}:${minStr}`;
  }

  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minStr} ${period}`;
}

export function toISOTimeString(totalMinutes: number): string {
  return formatTimeMinutes(totalMinutes, "24h");
}
