/**
 * Zero-dependency exact decimal arithmetic, step snapping, Intl formatting,
 * and forgiving numeric parsing for NumberStepper.
 */

function normalizeZero(value: number): number {
  return Object.is(value, -0) || value === 0 ? 0 : value;
}

/**
 * Returns exact decimal places of a numeric step, including scientific notation
 * such as `1e-4`.
 */
export function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step === 0) return 0;
  const normalized = Math.abs(step).toString().toLowerCase();
  const [mantissa, expPart] = normalized.split("e");
  const fractionDigits = (mantissa.split(".")[1] ?? "").length;
  const exp = expPart ? Number.parseInt(expPart, 10) : 0;
  return Math.max(0, fractionDigits - exp);
}

/**
 * Rounds a number to `precision` decimal places using scaled integer rounding
 * to eliminate IEEE-754 floating-point drift, normalizing `-0` to `0`.
 */
export function roundToPrecision(value: number, precision: number): number {
  if (!Number.isFinite(value)) return 0;
  const safePrecision = Math.max(0, Math.min(12, Math.trunc(precision)));
  if (safePrecision === 0) {
    return normalizeZero(Math.round(value));
  }

  // Handle inputs already serialized in scientific notation safely.
  const scaledStr = value.toString().toLowerCase();
  if (!scaledStr.includes("e")) {
    const rounded = Number(
      `${Math.round(Number(`${value}e${safePrecision}`))}e-${safePrecision}`
    );
    if (Number.isFinite(rounded)) {
      return normalizeZero(rounded);
    }
  }

  const factor = 10 ** safePrecision;
  return normalizeZero(Math.round((value + Number.EPSILON) * factor) / factor);
}

/**
 * Clamps `value` to optional finite `[min, max]` bounds.
 */
export function clampValue(
  value: number,
  min?: number,
  max?: number
): number {
  const hasMin = typeof min === "number" && Number.isFinite(min);
  const hasMax = typeof max === "number" && Number.isFinite(max);

  if (hasMin && hasMax && (min as number) > (max as number)) {
    return normalizeZero(min as number);
  }

  let next = value;
  if (hasMin && next < (min as number)) {
    next = min as number;
  }
  if (hasMax && next > (max as number)) {
    next = max as number;
  }
  return normalizeZero(next);
}

/**
 * Snaps `value` cleanly to the nearest `step` anchored to `min ?? 0`
 * using integer scaling so decimals such as `0.05` or `0.1` never drift.
 */
export function snapToStep(
  value: number,
  step: number,
  min?: number,
  precision?: number
): number {
  const anchor = typeof min === "number" && Number.isFinite(min) ? min : 0;
  if (!Number.isFinite(value)) return anchor;

  const inferredPrecision = Math.max(
    getStepPrecision(step),
    getStepPrecision(anchor)
  );
  const p =
    typeof precision === "number"
      ? Math.max(0, Math.min(12, Math.trunc(precision)))
      : Math.min(12, inferredPrecision);

  if (!Number.isFinite(step) || step <= 0) {
    return roundToPrecision(value, p);
  }

  const factor = 10 ** p;
  if (p <= 10 && Number.isSafeInteger(Math.round(step * factor))) {
    const scaledAnchor = Math.round(anchor * factor);
    const scaledStep = Math.round(step * factor);
    const scaledValue = Math.round(value * factor);
    if (scaledStep > 0) {
      const stepsFromAnchor = Math.round(
        (scaledValue - scaledAnchor) / scaledStep
      );
      const snapped = (scaledAnchor + stepsFromAnchor * scaledStep) / factor;
      return roundToPrecision(snapped, p);
    }
  }

  const stepsFromAnchor = Math.round((value - anchor) / step);
  return roundToPrecision(anchor + stepsFromAnchor * step, p);
}

export interface StepValueResult {
  value: number;
  hitBoundary: boolean;
}

/**
 * Advances `current` by `direction * step * multiplier` with exact decimal
 * arithmetic, clamping to `[min, max]` and reporting boundary contact.
 */
export function stepValue(
  current: number,
  direction: 1 | -1,
  step: number,
  multiplier = 1,
  min?: number,
  max?: number,
  precision?: number
): StepValueResult {
  const safeStep = Number.isFinite(step) && step > 0 ? step : 1;
  const safeMult = Number.isFinite(multiplier) && multiplier > 0 ? multiplier : 1;
  const delta = safeStep * safeMult;

  const p =
    typeof precision === "number"
      ? Math.max(0, Math.min(12, Math.trunc(precision)))
      : Math.min(
          12,
          Math.max(
            getStepPrecision(safeStep),
            getStepPrecision(delta),
            getStepPrecision(current),
            typeof min === "number" && Number.isFinite(min)
              ? getStepPrecision(min)
              : 0,
            typeof max === "number" && Number.isFinite(max)
              ? getStepPrecision(max)
              : 0
          )
        );

  const hasMin = typeof min === "number" && Number.isFinite(min);
  const hasMax = typeof max === "number" && Number.isFinite(max);
  const roundedCurrent = roundToPrecision(clampValue(current, min, max), p);

  if (direction === 1 && hasMax && roundedCurrent >= (max as number)) {
    return { value: roundToPrecision(max as number, p), hitBoundary: true };
  }
  if (direction === -1 && hasMin && roundedCurrent <= (min as number)) {
    return { value: roundToPrecision(min as number, p), hitBoundary: true };
  }

  const factor = 10 ** p;
  let rawNext: number;
  if (p <= 10) {
    const scaledCurrent = Math.round(roundedCurrent * factor);
    const scaledDelta = Math.round(delta * factor);
    rawNext = roundToPrecision(
      (scaledCurrent + direction * scaledDelta) / factor,
      p
    );
  } else {
    rawNext = roundToPrecision(roundedCurrent + direction * delta, p);
  }

  const clamped = roundToPrecision(clampValue(rawNext, min, max), p);
  const hitBoundary =
    (direction === 1 && hasMax && rawNext > (max as number) && clamped === roundedCurrent) ||
    (direction === -1 && hasMin && rawNext < (min as number) && clamped === roundedCurrent);

  return {
    value: clamped,
    hitBoundary,
  };
}

export interface FormatNumberOptions {
  precision?: number;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  formatValue?: (v: number) => string;
}

/**
 * Formats a numeric value using custom formatter, `Intl.NumberFormat`, or
 * fixed-precision output.
 */
export function formatNumber(
  value: number,
  options?: FormatNumberOptions
): string {
  const safeValue = normalizeZero(Number.isFinite(value) ? value : 0);

  if (options?.formatValue) {
    return options.formatValue(safeValue);
  }

  if (options?.formatOptions) {
    const merged: Intl.NumberFormatOptions = {
      ...(typeof options.precision === "number" && !options.formatOptions.style
        ? {
            minimumFractionDigits: options.precision,
            maximumFractionDigits: options.precision,
          }
        : {}),
      ...options.formatOptions,
    };
    return new Intl.NumberFormat(options.locale, merged).format(safeValue);
  }

  if (typeof options?.precision === "number") {
    const p = Math.max(0, Math.min(12, Math.trunc(options.precision)));
    return roundToPrecision(safeValue, p).toFixed(p);
  }

  return String(safeValue);
}

/**
 * Forgiving parser that strips currency symbols (`$`, `€`, `£`, `₦`, etc.),
 * grouping commas, spaces, and trailing unit suffixes while preserving sign
 * and decimal fraction. Returns `null` when empty or non-numeric.
 */
export function parseNumberInput(raw: string): number | null {
  if (typeof raw !== "string") return null;
  const compacted = raw.trim().replace(/[,\s_]+/g, "");
  if (!compacted) return null;

  const withoutCurrency = compacted.replace(/^([+-]?)[$€£₦¥₹₩₺₽₫฿]+/, "$1");
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?:[^\d.].*)?$/i.exec(
    withoutCurrency
  );
  if (!match) return null;

  const parsed = Number(match[1]);
  if (!Number.isFinite(parsed)) return null;
  return normalizeZero(parsed);
}
