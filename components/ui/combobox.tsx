"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2, Plus, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { filterAndRankOptions } from "@/lib/fuzzy";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import {
  useFloatingPosition,
  type FloatingPlacement,
} from "@/hooks/use-floating-position";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type ComboboxVariant = "default" | "accent";
export type ComboboxSurface = "recessed" | "elevated";

export interface ComboboxCommonProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  filter?: boolean;
  creatable?: boolean;
  onCreateOption?: (query: string) => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ComboboxVariant;
  name?: string;
  children?: React.ReactNode;
}

export interface ComboboxSingleProps extends ComboboxCommonProps {
  mode?: "single";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface ComboboxMultipleProps extends ComboboxCommonProps {
  mode: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (values: string[]) => void;
  maxSelected?: number;
}

export type ComboboxRootProps = ComboboxSingleProps | ComboboxMultipleProps;

export interface ComboboxControlProps extends React.ComponentProps<"div"> {
  surface?: ComboboxSurface;
}
export interface ComboboxChipsProps extends React.ComponentProps<"div"> {}
export interface ComboboxInputProps extends React.ComponentProps<"input"> {}
export interface ComboboxClearProps extends React.ComponentProps<"button"> {}
export interface ComboboxTriggerProps extends React.ComponentProps<"button"> {}
export interface ComboboxContentProps extends React.ComponentProps<"div"> {
  placement?: FloatingPlacement;
}
export interface ComboboxListProps extends React.ComponentProps<"div"> {}
export interface ComboboxGroupProps extends React.ComponentProps<"div"> {
  heading?: React.ReactNode;
}
export interface ComboboxItemProps extends React.ComponentProps<"div"> {
  value: string;
  label?: string;
  keywords?: string[];
  disabled?: boolean;
  description?: string;
  meta?: string;
  leading?: React.ReactNode;
}
export interface ComboboxEmptyProps extends React.ComponentProps<"div"> {}
export interface ComboboxCreateProps extends React.ComponentProps<"div"> {}
export interface ComboboxHighlightProps {
  text?: string;
  indices?: number[];
  className?: string;
}

interface ExtractedComboboxItem {
  value: string;
  label: string;
  keywords?: string[];
  disabled: boolean;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode; text?: string }>(node)) {
    if (typeof node.props.text === "string") {
      return node.props.text;
    }
    return getNodeText(node.props.children);
  }
  return "";
}

function extractComboboxItems(
  children: React.ReactNode
): ExtractedComboboxItem[] {
  const list: ExtractedComboboxItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as {
      value?: string;
      label?: string;
      keywords?: string[];
      disabled?: boolean;
      children?: React.ReactNode;
    };
    if (typeof props.value === "string") {
      const label = (props.label ?? getNodeText(props.children)).trim();
      list.push({
        value: props.value,
        label: label || props.value,
        keywords: props.keywords,
        disabled: Boolean(props.disabled),
      });
    } else if (props.children) {
      list.push(...extractComboboxItems(props.children));
    }
  });
  return list;
}

const CREATE_SENTINEL = "__mchrome_create__";

interface ComboboxContextValue {
  mode: "single" | "multiple";
  singleValue: string | null;
  setSingleValue: (val: string | null) => void;
  multiValues: string[];
  setMultiValues: (vals: string[]) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  query: string;
  setQuery: (query: string) => void;
  filter: boolean;
  creatable: boolean;
  onCreateOption?: (query: string) => void;
  loading: boolean;
  disabled: boolean;
  variant: ComboboxVariant;
  maxSelected?: number;
  allItems: ExtractedComboboxItem[];
  matchMap: Map<string, { score: number; indices: number[] }>;
  visibleEnabledValues: string[];
  hasCreatableOption: boolean;
  activeValue: string | null;
  setActiveValue: (val: string | null) => void;
  selectOption: (val: string) => void;
  removeMultiValue: (val: string) => void;
  triggerCreate: () => void;
  getLabelForValue: (val: string) => string;
  listboxId: string;
  getItemId: (val: string) => string;
  controlRef: React.RefObject<HTMLDivElement | null>;
  inputRef: React.RefObject<HTMLInputElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  lastPointerRef: React.MutableRefObject<{ x: number; y: number } | null>;
  scrollActiveIntoViewRef: React.MutableRefObject<boolean>;
}

interface ComboboxItemContextValue {
  label: string;
  indices: number[];
}

const ComboboxContext = createContext<ComboboxContextValue | null>(null);
const ComboboxItemContext = createContext<ComboboxItemContextValue | null>(null);

function useComboboxContext(component: string): ComboboxContextValue {
  const ctx = useContext(ComboboxContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Combobox.Root>`);
  }
  return ctx;
}

export function ComboboxRoot(props: ComboboxRootProps) {
  const {
    mode = "single",
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    query: queryProp,
    defaultQuery,
    onQueryChange,
    filter = true,
    creatable = false,
    onCreateOption,
    loading = false,
    disabled = false,
    variant = "default",
    name,
    children,
  } = props;

  const isMultiple = mode === "multiple";
  const singleProps = props as ComboboxSingleProps;
  const multiProps = props as ComboboxMultipleProps;

  const [singleValue, setSingleValue] = useControllableState<string | null>({
    prop: !isMultiple ? singleProps.value : undefined,
    defaultProp: !isMultiple ? (singleProps.defaultValue ?? null) : null,
    onChange: !isMultiple ? singleProps.onValueChange : undefined,
  });

  const [multiValues, setMultiValues] = useControllableState<string[]>({
    prop: isMultiple ? multiProps.value : undefined,
    defaultProp: isMultiple ? (multiProps.defaultValue ?? []) : [],
    onChange: isMultiple ? multiProps.onValueChange : undefined,
  });

  const allItems = useMemo(() => extractComboboxItems(children), [children]);

  const getLabelForValue = useCallback(
    (val: string) => allItems.find((i) => i.value === val)?.label ?? val,
    [allItems]
  );

  const initialQuery = useMemo(() => {
    if (defaultQuery !== undefined) return defaultQuery;
    if (!isMultiple && singleProps.value) {
      return getLabelForValue(singleProps.value);
    }
    if (!isMultiple && singleProps.defaultValue) {
      return getLabelForValue(singleProps.defaultValue);
    }
    return "";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [query, setQuery] = useControllableState<string>({
    prop: queryProp,
    defaultProp: initialQuery,
    onChange: onQueryChange,
  });

  // Sync single-mode display text when controlled value changes while closed
  useEffect(() => {
    if (!isMultiple && !open && queryProp === undefined) {
      setQuery(singleValue ? getLabelForValue(singleValue) : "");
    }
  }, [isMultiple, open, singleValue, queryProp, setQuery, getLabelForValue]);

  const trimmedQuery = query.trim();
  const isFiltering = filter && trimmedQuery.length > 0;

  const rankedResults = useMemo(() => {
    if (!isFiltering) {
      return allItems.map((item) => ({ item, score: 0, indices: [] as number[] }));
    }
    return filterAndRankOptions(
      allItems,
      trimmedQuery,
      (it) => it.label,
      (it) => it.keywords
    );
  }, [allItems, isFiltering, trimmedQuery]);

  const matchMap = useMemo(() => {
    const map = new Map<string, { score: number; indices: number[] }>();
    for (const r of rankedResults) {
      map.set(r.item.value, { score: r.score, indices: r.indices });
    }
    return map;
  }, [rankedResults]);

  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return false;
    const lower = trimmedQuery.toLowerCase();
    return allItems.some(
      (it) =>
        it.label.toLowerCase() === lower || it.value.toLowerCase() === lower
    );
  }, [allItems, trimmedQuery]);

  const hasCreatableOption =
    creatable && trimmedQuery.length > 0 && !hasExactMatch;

  const visibleEnabledValues = useMemo(() => {
    const list = rankedResults
      .filter((r) => !r.item.disabled)
      .map((r) => r.item.value);
    if (hasCreatableOption) {
      list.push(CREATE_SENTINEL);
    }
    return list;
  }, [rankedResults, hasCreatableOption]);

  const [activeValue, setActiveValue] = useState<string | null>(null);

  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const controlRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const scrollActiveIntoViewRef = useRef(false);

  // Maintain active highlight smoothly as query changes or popover opens
  useEffect(() => {
    if (!open) {
      lastPointerRef.current = null;
      return;
    }
    if (visibleEnabledValues.length === 0) {
      setActiveValue(null);
      return;
    }
    if (activeValue && visibleEnabledValues.includes(activeValue) && !isFiltering) {
      return;
    }
    if (!isFiltering && !isMultiple && singleValue && visibleEnabledValues.includes(singleValue)) {
      setActiveValue(singleValue);
      return;
    }
    setActiveValue(visibleEnabledValues[0]);
  }, [
    open,
    isFiltering,
    isMultiple,
    singleValue,
    visibleEnabledValues,
    activeValue,
  ]);

  const getItemId = useCallback(
    (val: string) =>
      `${baseId}-opt-${val.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
    [baseId]
  );

  const selectOption = useCallback(
    (val: string) => {
      if (disabled) return;
      if (!isMultiple) {
        setSingleValue(val);
        setQuery(getLabelForValue(val));
        setOpen(false);
        inputRef.current?.focus({ preventScroll: true });
        return;
      }

      const exists = multiValues.includes(val);
      if (exists) {
        setMultiValues(multiValues.filter((v) => v !== val));
      } else if (
        multiProps.maxSelected === undefined ||
        multiValues.length < multiProps.maxSelected
      ) {
        setMultiValues([...multiValues, val]);
      }
      setQuery("");
      inputRef.current?.focus({ preventScroll: true });
    },
    [
      disabled,
      isMultiple,
      setSingleValue,
      setQuery,
      getLabelForValue,
      setOpen,
      multiValues,
      setMultiValues,
      multiProps.maxSelected,
    ]
  );

  const removeMultiValue = useCallback(
    (val: string) => {
      if (disabled || !isMultiple) return;
      setMultiValues(multiValues.filter((v) => v !== val));
      inputRef.current?.focus({ preventScroll: true });
    },
    [disabled, isMultiple, multiValues, setMultiValues]
  );

  const triggerCreate = useCallback(() => {
    if (!hasCreatableOption || disabled) return;
    const nextVal = trimmedQuery;
    onCreateOption?.(nextVal);
    if (!isMultiple) {
      setSingleValue(nextVal);
      setQuery(nextVal);
      setOpen(false);
    } else {
      if (
        !multiValues.includes(nextVal) &&
        (multiProps.maxSelected === undefined ||
          multiValues.length < multiProps.maxSelected)
      ) {
        setMultiValues([...multiValues, nextVal]);
      }
      setQuery("");
    }
    inputRef.current?.focus({ preventScroll: true });
  }, [
    hasCreatableOption,
    disabled,
    trimmedQuery,
    onCreateOption,
    isMultiple,
    setSingleValue,
    setQuery,
    setOpen,
    multiValues,
    setMultiValues,
    multiProps.maxSelected,
  ]);

  const contextValue = useMemo<ComboboxContextValue>(
    () => ({
      mode,
      singleValue,
      setSingleValue,
      multiValues,
      setMultiValues,
      open,
      setOpen,
      query,
      setQuery,
      filter,
      creatable,
      onCreateOption,
      loading,
      disabled,
      variant,
      maxSelected: multiProps.maxSelected,
      allItems,
      matchMap,
      visibleEnabledValues,
      hasCreatableOption,
      activeValue,
      setActiveValue,
      selectOption,
      removeMultiValue,
      triggerCreate,
      getLabelForValue,
      listboxId,
      getItemId,
      controlRef,
      inputRef,
      contentRef,
      lastPointerRef,
      scrollActiveIntoViewRef,
    }),
    [
      mode,
      singleValue,
      setSingleValue,
      multiValues,
      setMultiValues,
      open,
      setOpen,
      query,
      setQuery,
      filter,
      creatable,
      onCreateOption,
      loading,
      disabled,
      variant,
      multiProps.maxSelected,
      allItems,
      matchMap,
      visibleEnabledValues,
      hasCreatableOption,
      activeValue,
      selectOption,
      removeMultiValue,
      triggerCreate,
      getLabelForValue,
      listboxId,
      getItemId,
    ]
  );

  return (
    <ComboboxContext.Provider value={contextValue}>
      {children}
      {name ? (
        isMultiple ? (
          multiValues.map((val, idx) => (
            <input
              key={`${val}-${idx}`}
              type="hidden"
              name={`${name}[]`}
              value={val}
              disabled={disabled}
            />
          ))
        ) : (
          <input
            type="hidden"
            name={name}
            value={singleValue ?? ""}
            disabled={disabled}
          />
        )
      ) : null}
    </ComboboxContext.Provider>
  );
}

function isComboboxActionNode(node: React.ReactNode): boolean {
  if (!React.isValidElement<{ "data-slot"?: string }>(node)) return false;
  if (node.type === ComboboxClear || node.type === ComboboxTrigger) return true;
  const slot = node.props?.["data-slot"];
  return slot === "combobox-clear" || slot === "combobox-trigger";
}

function flattenControlChildren(nodes: React.ReactNode): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  React.Children.forEach(nodes, (child) => {
    if (
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
    ) {
      result.push(...flattenControlChildren(child.props.children));
    } else if (
      child !== null &&
      child !== undefined &&
      typeof child !== "boolean"
    ) {
      result.push(child);
    }
  });
  return result;
}

export function ComboboxControl({
  surface = "recessed",
  className,
  children,
  onClick,
  ref,
  ...rest
}: ComboboxControlProps) {
  const ctx = useComboboxContext("Combobox.Control");
  const mergedRef = useMergedRefs(ctx.controlRef, ref);

  const surfaceClass =
    surface === "elevated"
      ? "bg-[var(--ui-tile)] ui-bento-surface"
      : "bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]";

  const leftContent: React.ReactNode[] = [];
  const rightActions: React.ReactNode[] = [];
  let hasTrigger = false;

  for (const child of flattenControlChildren(children)) {
    if (isComboboxActionNode(child)) {
      if (
        React.isValidElement<{ "data-slot"?: string }>(child) &&
        (child.type === ComboboxTrigger ||
          child.props?.["data-slot"] === "combobox-trigger")
      ) {
        hasTrigger = true;
      }
      rightActions.push(child);
    } else {
      leftContent.push(child);
    }
  }

  const hasChips = ctx.mode === "multiple" && ctx.multiValues.length > 0;

  return (
    <div
      ref={mergedRef}
      data-slot="combobox-control"
      data-state={ctx.open ? "open" : "closed"}
      data-variant={ctx.variant}
      data-disabled={ctx.disabled ? "" : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (ctx.disabled) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest("button")) return;
        ctx.inputRef.current?.focus({ preventScroll: true });
        if (!ctx.open) {
          ctx.setOpen(true);
        }
      }}
      className={cn(
        "flex min-h-[46px] w-full justify-between gap-2 px-3 py-2",
        hasChips ? "items-start" : "items-center",
        "rounded-[var(--ui-radius-control)] border border-transparent",
        surfaceClass,
        "transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        "focus-within:border-[var(--ui-accent)] focus-within:shadow-[0_0_0_3px_var(--ui-accent-soft)]",
        ctx.open &&
          "border-[var(--ui-accent)] shadow-[0_0_0_3px_var(--ui-accent-soft)]",
        ctx.disabled ? "opacity-50 cursor-not-allowed" : "cursor-text",
        className
      )}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
        {React.Children.toArray(leftContent)}
      </div>
      {rightActions.length > 0 || ctx.loading ? (
        <div className="flex h-7 shrink-0 items-center gap-1">
          {React.Children.toArray(rightActions)}
          {!hasTrigger && ctx.loading ? (
            <Loader2
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--ui-fg-muted)]"
              strokeWidth={1.75}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ComboboxChips({
  className,
  ref,
  ...rest
}: ComboboxChipsProps) {
  const ctx = useComboboxContext("Combobox.Chips");
  if (ctx.mode !== "multiple" || ctx.multiValues.length === 0) {
    return null;
  }

  return (
    <div
      ref={ref}
      data-slot="combobox-chips"
      className={cn("contents", className)}
      {...rest}
    >
      {ctx.multiValues.map((val) => {
        const label = ctx.getLabelForValue(val);
        return (
          <span
            key={val}
            data-slot="combobox-chip"
            className="inline-flex h-7 items-center gap-1 rounded-[8px] bg-[var(--ui-tile)] ui-bento-surface px-2 text-[13px] font-medium text-[var(--ui-fg)]"
          >
            <span>{label}</span>
            <button
              type="button"
              tabIndex={-1}
              disabled={ctx.disabled}
              aria-label={`Remove ${label}`}
              onClick={(e) => {
                e.stopPropagation();
                ctx.removeMultiValue(val);
              }}
              className="flex h-4 w-4 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none"
            >
              <X className="h-3 w-3" strokeWidth={1.75} />
            </button>
          </span>
        );
      })}
    </div>
  );
}

export function ComboboxInput({
  placeholder = "Search...",
  className,
  onChange,
  onFocus,
  onKeyDown,
  ref,
  ...rest
}: ComboboxInputProps) {
  const ctx = useComboboxContext("Combobox.Input");
  const mergedRef = useMergedRefs(ctx.inputRef, ref);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || ctx.disabled) return;

    const visible = ctx.visibleEnabledValues;

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
          return;
        }
        if (visible.length === 0) return;
        const idx = ctx.activeValue ? visible.indexOf(ctx.activeValue) : -1;
        const nextIdx = idx === -1 ? 0 : (idx + 1) % visible.length;
        ctx.scrollActiveIntoViewRef.current = true;
        ctx.setActiveValue(visible[nextIdx]);
        return;
      }
      case "ArrowUp": {
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
          return;
        }
        if (visible.length === 0) return;
        const idx = ctx.activeValue ? visible.indexOf(ctx.activeValue) : -1;
        const nextIdx =
          idx === -1
            ? visible.length - 1
            : (idx - 1 + visible.length) % visible.length;
        ctx.scrollActiveIntoViewRef.current = true;
        ctx.setActiveValue(visible[nextIdx]);
        return;
      }
      case "Enter": {
        if (!ctx.open) return;
        e.preventDefault();
        if (ctx.activeValue === CREATE_SENTINEL) {
          ctx.triggerCreate();
        } else if (ctx.activeValue !== null) {
          ctx.selectOption(ctx.activeValue);
        } else if (ctx.hasCreatableOption) {
          ctx.triggerCreate();
        }
        return;
      }
      case "Backspace": {
        if (
          ctx.mode === "multiple" &&
          ctx.query === "" &&
          ctx.multiValues.length > 0
        ) {
          e.preventDefault();
          const last = ctx.multiValues[ctx.multiValues.length - 1];
          ctx.removeMultiValue(last);
        }
        return;
      }
      case "Escape": {
        if (ctx.open) {
          e.preventDefault();
          ctx.setOpen(false);
          if (ctx.mode === "single") {
            ctx.setQuery(
              ctx.singleValue ? ctx.getLabelForValue(ctx.singleValue) : ""
            );
          }
        }
        return;
      }
      case "Tab": {
        if (ctx.open) {
          ctx.setOpen(false);
        }
        return;
      }
    }
  };

  return (
    <input
      ref={mergedRef}
      type="text"
      role="combobox"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      disabled={ctx.disabled}
      aria-autocomplete="list"
      aria-expanded={ctx.open}
      aria-controls={ctx.listboxId}
      aria-activedescendant={
        ctx.open && ctx.activeValue !== null
          ? ctx.getItemId(ctx.activeValue)
          : undefined
      }
      data-slot="combobox-input"
      value={ctx.query}
      placeholder={
        ctx.mode === "multiple" && ctx.multiValues.length > 0 ? "" : placeholder
      }
      onFocus={(e) => {
        onFocus?.(e);
        if (!ctx.disabled && !ctx.open) {
          ctx.setOpen(true);
        }
        if (ctx.mode === "single" && ctx.singleValue) {
          e.currentTarget.select();
        }
      }}
      onChange={(e) => {
        onChange?.(e);
        const nextVal = e.target.value;
        ctx.setQuery(nextVal);
        if (!ctx.open) {
          ctx.setOpen(true);
        }
        if (ctx.mode === "single" && nextVal === "") {
          ctx.setSingleValue(null);
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "h-7 flex-1 bg-transparent px-1 text-[14px] font-medium text-[var(--ui-fg)]",
        ctx.mode === "multiple" && ctx.multiValues.length > 0
          ? "min-w-[60px]"
          : "min-w-[120px]",
        "placeholder:font-normal placeholder:text-[var(--ui-fg-muted)] outline-none",
        ctx.disabled && "cursor-not-allowed",
        className
      )}
      {...rest}
    />
  );
}

export function ComboboxClear({
  className,
  onClick,
  ref,
  ...rest
}: ComboboxClearProps) {
  const ctx = useComboboxContext("Combobox.Clear");
  const hasAny =
    ctx.mode === "multiple"
      ? ctx.multiValues.length > 0 || ctx.query.length > 0
      : Boolean(ctx.singleValue) || ctx.query.length > 0;

  if (!hasAny || ctx.disabled) return null;

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      aria-label="Clear selection"
      data-slot="combobox-clear"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        onClick?.(e);
        e.stopPropagation();
        if (ctx.mode === "multiple") {
          ctx.setMultiValues([]);
        } else {
          ctx.setSingleValue(null);
        }
        ctx.setQuery("");
        ctx.inputRef.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none",
        className
      )}
      {...rest}
    >
      <X className="h-3.5 w-3.5" strokeWidth={1.5} />
    </button>
  );
}

export function ComboboxTrigger({
  className,
  onClick,
  ref,
  ...rest
}: ComboboxTriggerProps) {
  const ctx = useComboboxContext("Combobox.Trigger");

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      disabled={ctx.disabled}
      aria-label={ctx.open ? "Close options" : "Open options"}
      data-slot="combobox-trigger"
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (ctx.disabled) return;
        ctx.setOpen(!ctx.open);
        ctx.inputRef.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none",
        className
      )}
      {...rest}
    >
      {ctx.loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
      ) : (
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            ctx.open && "rotate-180"
          )}
          strokeWidth={1.5}
        />
      )}
    </button>
  );
}

export function ComboboxContent({
  placement = "bottom-start",
  className,
  style,
  children,
  ref,
  ...rest
}: ComboboxContentProps) {
  const ctx = useComboboxContext("Combobox.Content");
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  const mergedRef = useMergedRefs(ctx.contentRef, ref);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { top, left, resolvedSide, isPositioned, anchorWidth } =
    useFloatingPosition({
      open: ctx.open,
      anchorRef: ctx.controlRef,
      floatingRef: ctx.contentRef,
      placement,
      offset: 8,
      viewportPadding: 12,
    });

  useEffect(() => {
    if (!ctx.open) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (ctx.controlRef.current?.contains(target)) return;
      if (ctx.contentRef.current?.contains(target)) return;
      ctx.setOpen(false);
      if (ctx.mode === "single") {
        ctx.setQuery(
          ctx.singleValue ? ctx.getLabelForValue(ctx.singleValue) : ""
        );
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [ctx]);

  if (!mounted) return null;

  const yOffset = resolvedSide === "bottom" ? -4 : 4;

  return createPortal(
    <AnimatePresence>
      {ctx.open ? (
        <motion.div
          ref={mergedRef}
          data-slot="combobox-content"
          data-side={resolvedSide}
          data-variant={ctx.variant}
          style={{
            position: "fixed",
            top,
            left,
            minWidth: anchorWidth,
            visibility: isPositioned ? "visible" : "hidden",
            ...style,
          }}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: yOffset, scale: 0.97 }
          }
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: UI_TRANSITION.overlay,
          }}
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: UI_TRANSITION.overlayExit }
              : {
                  opacity: 0,
                  y: yOffset,
                  scale: 0.97,
                  transition: UI_TRANSITION.overlayExit,
                }
          }
          className={cn(
            "ui-overlay-surface z-[var(--ui-z-popover)] rounded-[20px] p-1.5",
            "max-h-[320px] max-w-[calc(100vw-24px)] overflow-y-auto",
            className
          )}
          {...(rest as Record<string, unknown>)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

function sortAndFilterChildren(
  children: React.ReactNode,
  isFiltering: boolean,
  matchMap: Map<string, { score: number; indices: number[] }>
): React.ReactNode {
  const arr = React.Children.toArray(children);
  if (!isFiltering) return arr;

  const sortableItems: Array<{
    node: React.ReactElement;
    score: number;
    origIndex: number;
  }> = [];
  const otherNodes: React.ReactNode[] = [];

  arr.forEach((child, idx) => {
    if (!React.isValidElement(child)) {
      otherNodes.push(child);
      return;
    }
    const props = child.props as { value?: string };
    if (typeof props.value === "string") {
      const match = matchMap.get(props.value);
      if (match) {
        sortableItems.push({
          node: child,
          score: match.score,
          origIndex: idx,
        });
      }
    } else {
      otherNodes.push(child);
    }
  });

  if (sortableItems.length === 0) {
    return otherNodes;
  }

  sortableItems.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.origIndex - b.origIndex;
  });

  return [...sortableItems.map((s) => s.node), ...otherNodes];
}

export function ComboboxList({
  className,
  children,
  ref,
  ...rest
}: ComboboxListProps) {
  const ctx = useComboboxContext("Combobox.List");
  const isFiltering = ctx.filter && ctx.query.trim().length > 0;

  const renderedChildren = useMemo(
    () => sortAndFilterChildren(children, isFiltering, ctx.matchMap),
    [children, isFiltering, ctx.matchMap]
  );

  return (
    <div
      ref={ref}
      id={ctx.listboxId}
      role="listbox"
      aria-multiselectable={ctx.mode === "multiple" || undefined}
      data-slot="combobox-list"
      className={cn("flex flex-col", className)}
      {...rest}
    >
      {renderedChildren}
    </div>
  );
}

export function ComboboxGroup({
  heading,
  className,
  children,
  ref,
  ...rest
}: ComboboxGroupProps) {
  const ctx = useComboboxContext("Combobox.Group");
  const headingId = useId();
  const isFiltering = ctx.filter && ctx.query.trim().length > 0;

  const groupItems = useMemo(() => extractComboboxItems(children), [children]);
  const hasVisibleItem = useMemo(() => {
    if (!isFiltering) return true;
    return groupItems.some((it) => ctx.matchMap.has(it.value));
  }, [isFiltering, groupItems, ctx.matchMap]);

  const renderedChildren = useMemo(
    () => sortAndFilterChildren(children, isFiltering, ctx.matchMap),
    [children, isFiltering, ctx.matchMap]
  );

  if (!hasVisibleItem) return null;

  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={heading ? headingId : undefined}
      data-slot="combobox-group"
      className={cn("flex flex-col py-0.5", className)}
      {...rest}
    >
      {heading ? (
        <div
          id={headingId}
          className="px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)] select-none"
        >
          {heading}
        </div>
      ) : null}
      {renderedChildren}
    </div>
  );
}

export function ComboboxHighlight({
  text: textProp,
  indices: indicesProp,
  className,
}: ComboboxHighlightProps) {
  const itemCtx = useContext(ComboboxItemContext);
  const text = textProp ?? itemCtx?.label ?? "";
  const indices = indicesProp ?? itemCtx?.indices ?? [];

  if (!indices || indices.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const indexSet = new Set(indices);
  return (
    <span className={className}>
      {Array.from(text).map((ch, idx) =>
        indexSet.has(idx) ? (
          <span
            key={idx}
            className="font-medium text-[var(--ui-fg)]"
          >
            {ch}
          </span>
        ) : (
          <span key={idx}>{ch}</span>
        )
      )}
    </span>
  );
}

export function ComboboxItem({
  value,
  label: labelProp,
  keywords: _keywords,
  disabled = false,
  description,
  meta,
  leading,
  className,
  children,
  onClick,
  onPointerMove,
  ref,
  ...rest
}: ComboboxItemProps) {
  const ctx = useComboboxContext("Combobox.Item");
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const isFiltering = ctx.filter && ctx.query.trim().length > 0;
  const matchInfo = ctx.matchMap.get(value);

  const isSelected =
    ctx.mode === "multiple"
      ? ctx.multiValues.includes(value)
      : ctx.singleValue === value;

  const isHighlighted = ctx.activeValue === value;

  useEffect(() => {
    if (isHighlighted && ctx.scrollActiveIntoViewRef.current) {
      itemRef.current?.scrollIntoView({ block: "nearest" });
      ctx.scrollActiveIntoViewRef.current = false;
    }
  }, [isHighlighted, ctx.scrollActiveIntoViewRef]);

  const resolvedLabel = useMemo(
    () => (labelProp ?? getNodeText(children)).trim() || value,
    [labelProp, children, value]
  );

  const itemContextValue = useMemo<ComboboxItemContextValue>(
    () => ({
      label: resolvedLabel,
      indices: matchInfo?.indices ?? [],
    }),
    [resolvedLabel, matchInfo]
  );

  if (isFiltering && !matchInfo) {
    return null;
  }

  const highlightBg = isHighlighted ? "bg-[var(--ui-tile)]" : "";

  return (
    <ComboboxItemContext.Provider value={itemContextValue}>
      <div
        ref={mergedRef}
        id={ctx.getItemId(value)}
        role="option"
        aria-selected={isSelected}
        aria-disabled={disabled || undefined}
        data-slot="combobox-item"
        data-value={value}
        data-state={isSelected ? "checked" : "unchecked"}
        data-highlighted={isHighlighted ? "true" : undefined}
        data-disabled={disabled ? "" : undefined}
        onPointerMove={(e) => {
          onPointerMove?.(e);
          if (disabled) return;
          const last = ctx.lastPointerRef.current;
          if (last && last.x === e.clientX && last.y === e.clientY) {
            return;
          }
          ctx.lastPointerRef.current = { x: e.clientX, y: e.clientY };
          ctx.scrollActiveIntoViewRef.current = false;
          if (ctx.activeValue !== value) {
            ctx.setActiveValue(value);
          }
        }}
        onPointerDown={(e) => {
          e.preventDefault();
        }}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented || disabled) return;
          ctx.selectOption(value);
        }}
        className={cn(
          "relative flex items-center justify-between gap-3 rounded-[12px] px-3 py-2",
          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] select-none",
          disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer",
          highlightBg,
          className
        )}
        {...rest}
      >
        {isHighlighted ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1.5 left-0.5 w-[2px] rounded-full bg-[var(--ui-accent)]"
          />
        ) : null}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {leading ? <span className="shrink-0">{leading}</span> : null}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span
              className={cn(
                "truncate text-[14px] leading-snug",
                isSelected
                  ? "font-medium text-[var(--ui-fg)]"
                  : "font-normal text-[var(--ui-fg-secondary)]",
                isHighlighted && "text-[var(--ui-fg)]"
              )}
            >
              {children ?? <ComboboxHighlight />}
            </span>
            {description ? (
              <span className="truncate text-[12px] text-[var(--ui-fg-muted)]">
                {description}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          {meta ? (
            <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
              {meta}
            </span>
          ) : null}
          <span className="flex h-3.5 w-3.5 items-center justify-center">
            {isSelected ? (
              <Check
                className="h-3.5 w-3.5 text-[var(--ui-accent)]"
                strokeWidth={1.75}
              />
            ) : null}
          </span>
        </div>
      </div>
    </ComboboxItemContext.Provider>
  );
}

export function ComboboxEmpty({
  className,
  children = "No matching options.",
  ref,
  ...rest
}: ComboboxEmptyProps) {
  const ctx = useComboboxContext("Combobox.Empty");
  const visibleItemsCount = ctx.hasCreatableOption
    ? ctx.visibleEnabledValues.length - 1
    : ctx.visibleEnabledValues.length;

  const isFiltering = ctx.filter && ctx.query.trim().length > 0;
  const totalMatches = isFiltering ? ctx.matchMap.size : ctx.allItems.length;

  if (totalMatches > 0 || ctx.hasCreatableOption || visibleItemsCount > 0) {
    return null;
  }

  return (
    <div
      ref={ref}
      data-slot="combobox-empty"
      className={cn(
        "px-3 py-6 text-center text-[13px] text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function ComboboxCreate({
  className,
  onClick,
  onPointerMove,
  ref,
  ...rest
}: ComboboxCreateProps) {
  const ctx = useComboboxContext("Combobox.Create");
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const isHighlighted = ctx.activeValue === CREATE_SENTINEL;

  useEffect(() => {
    if (isHighlighted && ctx.scrollActiveIntoViewRef.current) {
      itemRef.current?.scrollIntoView({ block: "nearest" });
      ctx.scrollActiveIntoViewRef.current = false;
    }
  }, [isHighlighted, ctx.scrollActiveIntoViewRef]);

  if (!ctx.hasCreatableOption) return null;

  return (
    <div
      ref={mergedRef}
      id={ctx.getItemId(CREATE_SENTINEL)}
      role="option"
      aria-selected={false}
      data-slot="combobox-create"
      data-highlighted={isHighlighted ? "true" : undefined}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        const last = ctx.lastPointerRef.current;
        if (last && last.x === e.clientX && last.y === e.clientY) return;
        ctx.lastPointerRef.current = { x: e.clientX, y: e.clientY };
        ctx.scrollActiveIntoViewRef.current = false;
        ctx.setActiveValue(CREATE_SENTINEL);
      }}
      onPointerDown={(e) => e.preventDefault()}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) {
          ctx.triggerCreate();
        }
      }}
      className={cn(
        "relative mt-0.5 flex cursor-pointer items-center gap-2 rounded-[12px] border-t border-[var(--ui-hairline)] px-3 py-2 text-[14px] font-medium text-[var(--ui-fg)]",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] select-none",
        isHighlighted && "bg-[var(--ui-tile)]",
        className
      )}
      {...rest}
    >
      {isHighlighted ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-0.5 w-[2px] rounded-full bg-[var(--ui-accent)]"
        />
      ) : null}
      <Plus className="h-3.5 w-3.5 text-[var(--ui-accent)]" strokeWidth={1.75} />
      <span>Create &ldquo;{ctx.query.trim()}&rdquo;</span>
    </div>
  );
}

export const Combobox = {
  Root: ComboboxRoot,
  Control: ComboboxControl,
  Chips: ComboboxChips,
  Input: ComboboxInput,
  Clear: ComboboxClear,
  Trigger: ComboboxTrigger,
  Content: ComboboxContent,
  List: ComboboxList,
  Group: ComboboxGroup,
  Item: ComboboxItem,
  Empty: ComboboxEmpty,
  Create: ComboboxCreate,
  Highlight: ComboboxHighlight,
};
