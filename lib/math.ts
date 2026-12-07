/**
 * Precision Step Snapping, Clamping & Polar Coordinate Geometry
 */

/**
 * Computes exact decimal precision from a step value, supporting scientific notation (e.g., 1e-5).
 */
export function getDecimalPrecision(step: number): number {
  if (!Number.isFinite(step) || step === 0) return 0;
  const str = step.toString().toLowerCase();
  const expMatch = str.match(/e-(\d+)$/);
  const baseDecimals = (str.split(".")[1] ?? "").split("e")[0].length;
  const expDecimals = expMatch ? parseInt(expMatch[1], 10) : 0;
  return baseDecimals + expDecimals;
}

/**
 * Clamps `value` to [min, max].
 */
export function clamp(value: number, min: number, max: number): number {
  if (min > max) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Snaps `value` cleanly to the nearest `step` relative to `min` without IEEE 754 drift.
 */
export function snapToStep(
  value: number,
  min: number,
  max: number,
  step: number
): number {
  if (!Number.isFinite(value)) return min;
  if (!Number.isFinite(step) || step <= 0) {
    return clamp(value, min, max);
  }

  const precision = Math.max(
    getDecimalPrecision(step),
    getDecimalPrecision(min)
  );
  const steps = Math.round((value - min) / step);
  const snapped = min + steps * step;
  const rounded = Number(snapped.toFixed(precision));

  if (rounded > max) {
    const maxSteps = Math.floor((max - min) / step);
    return clamp(Number((min + maxSteps * step).toFixed(precision)), min, max);
  }

  return clamp(rounded, min, max);
}

/**
 * Maps `value` in [min, max] to a percentage [0, 100].
 */
export function valueToPercent(value: number, min: number, max: number): number {
  if (max === min) return 0;
  return clamp(((value - min) / (max - min)) * 100, 0, 100);
}

/**
 * Converts polar coordinates (0 deg = 12 o'clock / top, increasing clockwise) to Cartesian.
 */
export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
): { x: number; y: number } {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleRad),
    y: cy + radius * Math.sin(angleRad),
  };
}

/**
 * Generates a clean SVG arc path between `startAngle` and `endAngle` (0 deg = 12 o'clock, clockwise).
 * Returns an empty string if `startAngle === endAngle` to avoid degenerate SVG paths.
 */
export function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string {
  const delta = endAngle - startAngle;
  if (Math.abs(delta) < 0.001) {
    return "";
  }

  // Clamp near-full circle arcs slightly under 360deg so SVG arc doesn't collapse
  const effectiveEnd =
    Math.abs(delta) >= 360
      ? startAngle + (delta > 0 ? 359.999 : -359.999)
      : endAngle;

  const start = polarToCartesian(cx, cy, radius, startAngle);
  const end = polarToCartesian(cx, cy, radius, effectiveEnd);
  const largeArcFlag = Math.abs(effectiveEnd - startAngle) > 180 ? 1 : 0;
  const sweepFlag = effectiveEnd >= startAngle ? 1 : 0;

  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}
