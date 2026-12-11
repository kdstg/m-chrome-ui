/**
 * Pure 2D Geometry Utilities
 * Used for safe-triangle sub-menu hover intent and viewport edge clamping.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function crossSign(p1: Point, p2: Point, p3: Point): number {
  return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
}

/**
 * Determines whether point `p` lies inside (or on the boundary of) triangle `abc`
 * using barycentric cross-product winding signs.
 */
export function isPointInTriangle(
  p: Point,
  a: Point,
  b: Point,
  c: Point
): boolean {
  const area2 = Math.abs(crossSign(a, b, c));
  if (area2 < 1e-6) return false;

  const d1 = crossSign(p, a, b);
  const d2 = crossSign(p, b, c);
  const d3 = crossSign(p, c, a);

  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/**
 * Clamps or flips a floating surface of dimensions `(width, height)` anchored at `(x, y)`
 * so it stays cleanly inside the browser viewport with `padding` margin.
 */
export function clampPointToViewport(
  x: number,
  y: number,
  width: number,
  height: number,
  padding = 12
): { left: number; top: number; flippedX: boolean; flippedY: boolean } {
  if (typeof window === "undefined") {
    return { left: x, top: y, flippedX: false, flippedY: false };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = x;
  let flippedX = false;
  if (x + width > vw - padding) {
    const flippedLeft = x - width;
    if (flippedLeft >= padding) {
      left = flippedLeft;
      flippedX = true;
    } else {
      left = Math.max(padding, vw - width - padding);
    }
  } else if (x < padding) {
    left = padding;
  }

  let top = y;
  let flippedY = false;
  if (y + height > vh - padding) {
    const flippedTop = y - height;
    if (flippedTop >= padding) {
      top = flippedTop;
      flippedY = true;
    } else {
      top = Math.max(padding, vh - height - padding);
    }
  } else if (y < padding) {
    top = padding;
  }

  return { left, top, flippedX, flippedY };
}
