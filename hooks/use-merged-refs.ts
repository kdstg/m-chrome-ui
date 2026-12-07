"use client";

import { useCallback, type Ref } from "react";

function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === "function") {
    ref(value);
  } else {
    (ref as { current: T | null }).current = value;
  }
}

/**
 * Merges multiple React 19 callback or object refs into a single stable ref callback.
 */
export function useMergedRefs<T>(...refs: Array<Ref<T> | undefined>): (node: T | null) => void {
  return useCallback(
    (node: T | null) => {
      for (const ref of refs) {
        assignRef(ref, node);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    refs
  );
}
