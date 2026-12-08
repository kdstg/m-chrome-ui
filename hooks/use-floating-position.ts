"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";

export type FloatingPlacement =
  | "bottom-start"
  | "bottom-end"
  | "top-start"
  | "top-end";

export interface UseFloatingPositionOptions {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement | null>;
  floatingRef: React.RefObject<HTMLElement | null>;
  placement?: FloatingPlacement;
  offset?: number;
  viewportPadding?: number;
}

export interface FloatingPositionResult {
  top: number;
  left: number;
  resolvedSide: "top" | "bottom";
  isPositioned: boolean;
  anchorWidth: number | undefined;
}

/**
 * Viewport-collision-aware portal positioning hook.
 * Automatically flips top/bottom when clipped, clamps horizontal edges,
 * and tracks both anchor and floating dimensions via ResizeObserver.
 */
export function useFloatingPosition({
  open,
  anchorRef,
  floatingRef,
  placement = "bottom-start",
  offset = 8,
  viewportPadding = 12,
}: UseFloatingPositionOptions): FloatingPositionResult {
  const [position, setPosition] = useState<FloatingPositionResult>({
    top: 0,
    left: 0,
    resolvedSide: placement.startsWith("top") ? "top" : "bottom",
    isPositioned: false,
    anchorWidth: undefined,
  });

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    if (!anchor || !floating) return;

    const anchorRect = anchor.getBoundingClientRect();
    const floatingRect = floating.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const preferredSide = placement.startsWith("top") ? "top" : "bottom";
    const alignEnd = placement.endsWith("end");

    const spaceBelow = vh - anchorRect.bottom - viewportPadding;
    const spaceAbove = anchorRect.top - viewportPadding;

    let resolvedSide: "top" | "bottom" = preferredSide;
    if (
      preferredSide === "bottom" &&
      floatingRect.height + offset > spaceBelow &&
      spaceAbove > spaceBelow
    ) {
      resolvedSide = "top";
    } else if (
      preferredSide === "top" &&
      floatingRect.height + offset > spaceAbove &&
      spaceBelow > spaceAbove
    ) {
      resolvedSide = "bottom";
    }

    const rawTop =
      resolvedSide === "bottom"
        ? anchorRect.bottom + offset
        : anchorRect.top - floatingRect.height - offset;

    const maxTop = Math.max(
      viewportPadding,
      vh - floatingRect.height - viewportPadding
    );
    const top = Math.min(Math.max(rawTop, viewportPadding), maxTop);

    const rawLeft = alignEnd
      ? anchorRect.right - floatingRect.width
      : anchorRect.left;

    const maxLeft = Math.max(
      viewportPadding,
      vw - floatingRect.width - viewportPadding
    );
    const left = Math.min(Math.max(rawLeft, viewportPadding), maxLeft);

    setPosition({
      top,
      left,
      resolvedSide,
      isPositioned: true,
      anchorWidth: Math.round(anchorRect.width),
    });
  }, [anchorRef, floatingRef, placement, offset, viewportPadding]);

  useLayoutEffect(() => {
    if (!open) {
      setPosition((prev) =>
        prev.isPositioned ? { ...prev, isPositioned: false } : prev
      );
      return;
    }

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(rafId);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handleReposition = () => updatePosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    const anchor = anchorRef.current;
    const floating = floatingRef.current;
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => updatePosition());
      if (floating) {
        resizeObserver.observe(floating);
      }
      if (anchor && anchor !== floating) {
        resizeObserver.observe(anchor);
      }
    }

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      resizeObserver?.disconnect();
    };
  }, [open, anchorRef, floatingRef, updatePosition]);

  return position;
}
