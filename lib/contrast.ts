/**
 * Programmatic WCAG 2.1 Color Contrast & Accessible Ink Calculator
 */

interface RGB {
  r: number;
  g: number;
  b: number;
}

function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, "");
  if (cleaned.length === 3) {
    return cleaned
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }
  if (cleaned.length === 6) {
    return cleaned;
  }
  throw new Error(`Invalid hex color: "${hex}"`);
}

function hexToRgb(hex: string): RGB {
  const full = normalizeHex(hex);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Alpha-composites a foreground hex color at `alpha` [0..1] over a background hex color.
 */
export function blendOverHex(fgHex: string, bgHex: string, alpha: number): string {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  const a = Math.min(1, Math.max(0, alpha));

  return rgbToHex({
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
  });
}

/**
 * Computes WCAG 2.1 relative luminance [0..1] for a hex color.
 */
export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel: number): number => {
    const srgb = channel / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  };

  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

/**
 * Computes the WCAG 2.1 contrast ratio [1..21] between two hex colors.
 */
export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Returns the highest-contrast ink (`#FFFFFF` or `#0C0A09`) on top of `bgHex`.
 */
export function getAccessibleInk(bgHex: string): "#0C0A09" | "#FFFFFF" {
  const whiteContrast = getContrastRatio("#FFFFFF", bgHex);
  const darkContrast = getContrastRatio("#0C0A09", bgHex);
  return darkContrast > whiteContrast ? "#0C0A09" : "#FFFFFF";
}

/**
 * Converts a hex color into an `rgba(r, g, b, alpha)` string.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha})`;
}
