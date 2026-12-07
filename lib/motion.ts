/**
 * Obsidian Bento Motion System v4.0
 * Zero-bounce exponential deceleration curve.
 * Exit durations run 25% faster than enter durations.
 */

export const UI_EASE = [0.22, 1, 0.36, 1] as const;

export const UI_TRANSITION = {
  fast: {
    duration: 0.14,
    ease: UI_EASE,
  },
  fastExit: {
    duration: 0.105,
    ease: UI_EASE,
  },
  base: {
    duration: 0.24,
    ease: UI_EASE,
  },
  baseExit: {
    duration: 0.18,
    ease: UI_EASE,
  },
  overlay: {
    duration: 0.3,
    ease: UI_EASE,
  },
  overlayExit: {
    duration: 0.225,
    ease: UI_EASE,
  },
  slow: {
    duration: 0.6,
    ease: UI_EASE,
  },
} as const;
