"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  'button:not([disabled]):not([aria-hidden="true"])',
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  "iframe",
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  return el.getClientRects().length > 0;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  );
  return candidates.filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("tabindex") !== "-1" &&
      !el.closest('[inert], [aria-hidden="true"]') &&
      isElementVisible(el)
  );
}

export interface UseFocusTrapOptions {
  active: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocus?: boolean;
}

/**
 * Traps keyboard Tab navigation inside `containerRef` while `active` is true,
 * focuses `initialFocusRef` (or the first focusable descendant) on activation,
 * and restores focus to the prior trigger element upon close.
 */
export function useFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  { active, initialFocusRef, returnFocus = true }: UseFocusTrapOptions
): void {
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const wasActiveRef = useRef(false);

  useEffect(() => {
    if (!active) {
      if (wasActiveRef.current) {
        wasActiveRef.current = false;
        const prev = previousActiveRef.current;
        previousActiveRef.current = null;
        if (returnFocus && prev && prev.isConnected) {
          window.requestAnimationFrame(() => {
            if (prev.isConnected) {
              prev.focus({ preventScroll: true });
            }
          });
        }
      }
      return;
    }

    wasActiveRef.current = true;
    previousActiveRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const focusInitial = () => {
      const container = containerRef.current;
      if (!container) return;

      const explicit = initialFocusRef?.current;
      if (explicit && container.contains(explicit) && !explicit.hasAttribute("disabled")) {
        explicit.focus({ preventScroll: true });
        return;
      }

      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      } else {
        if (!container.hasAttribute("tabindex")) {
          container.setAttribute("tabindex", "-1");
        }
        container.focus({ preventScroll: true });
      }
    };

    const rafId = window.requestAnimationFrame(focusInitial);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const container = containerRef.current;
      if (!container) return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        e.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!current || current === first || !container.contains(current)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else {
        if (!current || current === last || !container.contains(current)) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const target = e.target as Node | null;
      if (!target || container.contains(target)) return;

      const explicit = initialFocusRef?.current;
      if (explicit && container.contains(explicit)) {
        explicit.focus({ preventScroll: true });
        return;
      }
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [active, containerRef, initialFocusRef, returnFocus]);

  // Ensure focus returns if the overlay host unmounts directly while open.
  useEffect(() => {
    return () => {
      if (wasActiveRef.current && returnFocus) {
        const prev = previousActiveRef.current;
        wasActiveRef.current = false;
        previousActiveRef.current = null;
        if (prev && prev.isConnected) {
          prev.focus({ preventScroll: true });
        }
      }
    };
  }, [returnFocus]);
}

let activeScrollLocks = 0;
let savedBodyOverflow = "";
let savedBodyPaddingRight = "";

/**
 * Locks `document.body` scroll while `active` is true with reference counting
 * and scrollbar-width padding compensation to prevent layout twitching.
 */
export function useBodyScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return;

    if (activeScrollLocks === 0) {
      savedBodyOverflow = document.body.style.overflow;
      savedBodyPaddingRight = document.body.style.paddingRight;

      const scrollbarWidth = Math.max(
        0,
        window.innerWidth - document.documentElement.clientWidth
      );
      if (scrollbarWidth > 0) {
        const computedPadding =
          Number.parseFloat(window.getComputedStyle(document.body).paddingRight) ||
          0;
        document.body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
      }
      document.body.style.overflow = "hidden";
    }

    activeScrollLocks += 1;

    return () => {
      activeScrollLocks = Math.max(0, activeScrollLocks - 1);
      if (activeScrollLocks === 0) {
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.paddingRight = savedBodyPaddingRight;
      }
    };
  }, [active]);
}
