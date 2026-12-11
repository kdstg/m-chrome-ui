/**
 * Pure Monotone Cubic Hermite Spline & SVG Path Builders
 * Zero-overshoot interpolation for Sparkline micro-charts.
 */

export interface SvgPoint {
  x: number;
  y: number;
}

export interface SeriesPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ScaledSeriesResult {
  points: SvgPoint[];
  min: number;
  max: number;
  baselineY: number;
}

/**
 * Scales numeric data values into bounded SVG coordinates.
 */
export function scaleSeries(
  values: readonly number[],
  width: number,
  height: number,
  padding: SeriesPadding = { top: 6, right: 6, bottom: 6, left: 6 },
  minOverride?: number,
  maxOverride?: number
): ScaledSeriesResult {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const plotW = Math.max(1, safeW - padding.left - padding.right);
  const plotH = Math.max(1, safeH - padding.top - padding.bottom);
  const baselineY = safeH - padding.bottom;

  if (values.length === 0) {
    return { points: [], min: 0, max: 0, baselineY };
  }

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const min =
    typeof minOverride === "number" && Number.isFinite(minOverride)
      ? minOverride
      : rawMin;
  const max =
    typeof maxOverride === "number" && Number.isFinite(maxOverride)
      ? maxOverride
      : rawMax;

  const span = max - min;
  const count = values.length;

  const points: SvgPoint[] = values.map((val, idx) => {
    const x =
      count === 1
        ? padding.left + plotW / 2
        : padding.left + (idx / (count - 1)) * plotW;

    const normalized = span === 0 ? 0.5 : (val - min) / span;
    const clampedNorm = Math.min(Math.max(normalized, 0), 1);
    const y = padding.top + (1 - clampedNorm) * plotH;

    return {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
    };
  });

  return { points, min, max, baselineY: Number(baselineY.toFixed(2)) };
}

/**
 * Builds a crisp linear SVG path `M x y L x y ...`.
 */
export function buildLinearPath(points: readonly SvgPoint[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x} ${p.y}`;
  }
  return points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
}

/**
 * Fritsch–Carlson monotone cubic Hermite spline path builder.
 * Guarantees smooth curvature with zero overshoot beyond local extrema.
 */
export function buildSmoothPath(points: readonly SvgPoint[]): string {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }
  if (n === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  const dx: number[] = new Array(n - 1);
  const dy: number[] = new Array(n - 1);
  const slopes: number[] = new Array(n - 1);

  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x;
    dy[i] = points[i + 1].y - points[i].y;
    slopes[i] = dx[i] === 0 ? 0 : dy[i] / dx[i];
  }

  const tangents: number[] = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    const mPrev = slopes[i - 1];
    const mCurr = slopes[i];
    if (mPrev * mCurr <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (mPrev + mCurr) / 2;
    }
  }

  // Enforce monotonicity constraint per segment
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
      continue;
    }
    const alpha = tangents[i] / slopes[i];
    const beta = tangents[i + 1] / slopes[i];
    const sqSum = alpha * alpha + beta * beta;
    if (sqSum > 9) {
      const tau = 3 / Math.sqrt(sqSum);
      tangents[i] = tau * alpha * slopes[i];
      tangents[i + 1] = tau * beta * slopes[i];
    }
  }

  const commands: string[] = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const segDx = dx[i];
    const cp1x = Number((p0.x + segDx / 3).toFixed(2));
    const cp1y = Number((p0.y + (tangents[i] * segDx) / 3).toFixed(2));
    const cp2x = Number((p1.x - segDx / 3).toFixed(2));
    const cp2y = Number((p1.y - (tangents[i + 1] * segDx) / 3).toFixed(2));
    commands.push(`C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`);
  }

  return commands.join(" ");
}

/**
 * Closes a line path down cleanly to `baselineY` to create a filled area region.
 */
export function buildAreaPath(
  linePath: string,
  points: readonly SvgPoint[],
  baselineY: number
): string {
  if (!linePath || points.length === 0) return "";
  const first = points[0];
  const last = points[points.length - 1];
  return `${linePath} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}
