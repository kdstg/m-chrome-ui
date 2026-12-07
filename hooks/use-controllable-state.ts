"use client";

import { useCallback, useRef, useState } from "react";

export interface UseControllableStateOptions<T> {
  prop?: T;
  defaultProp: T;
  onChange?: (value: T) => void;
}

/**
 * Manages controlled (`value` + `onValueChange`) and uncontrolled (`defaultValue`) state
 * with ref-stabilized callbacks and `Object.is` equality guard.
 */
export function useControllableState<T>({
  prop,
  defaultProp,
  onChange,
}: UseControllableStateOptions<T>): [T, (nextValue: T | ((prev: T) => T)) => void] {
  const [uncontrolledProp, setUncontrolledProp] = useState<T>(defaultProp);
  const isControlled = prop !== undefined;
  const value = isControlled ? prop : uncontrolledProp;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const valueRef = useRef(value);
  valueRef.current = value;

  const setValue = useCallback(
    (nextValue: T | ((prev: T) => T)) => {
      const current = valueRef.current;
      const resolved =
        typeof nextValue === "function"
          ? (nextValue as (prev: T) => T)(current)
          : nextValue;

      if (Object.is(current, resolved)) {
        return;
      }

      if (!isControlled) {
        setUncontrolledProp(resolved);
      }
      onChangeRef.current?.(resolved);
    },
    [isControlled]
  );

  return [value, setValue];
}
