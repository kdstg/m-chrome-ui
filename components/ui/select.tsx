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
import { Check, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import {
  useFloatingPosition,
  type FloatingPlacement,
} from "@/hooks/use-floating-position";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type SelectVariant = "default" | "accent";
export type SelectSurface = "recessed" | "elevated";

export interface SelectRootProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  variant?: SelectVariant;
  clearable?: boolean;
  children?: React.ReactNode;
}

export interface SelectTriggerProps
  extends Omit<React.ComponentProps<"button">, "children"> {
  surface?: SelectSurface;
  children?: React.ReactNode;
}

export interface SelectValueProps extends React.ComponentProps<"span"> {
  placeholder?: string;
}

export interface SelectContentProps extends React.ComponentProps<"div"> {
  placement?: FloatingPlacement;
}

export interface SelectGroupProps extends React.ComponentProps<"div"> {}
export interface SelectLabelProps extends React.ComponentProps<"div"> {}

export interface SelectItemProps extends React.ComponentProps<"div"> {
  value: string;
  disabled?: boolean;
  textValue?: string;
  description?: string;
  meta?: string;
}

export interface SelectSeparatorProps extends React.ComponentProps<"div"> {}

interface ExtractedSelectItem {
  value: string;
  label: string;
  disabled: boolean;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return "";
}

function extractSelectItems(children: React.ReactNode): ExtractedSelectItem[] {
  const items: ExtractedSelectItem[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as {
      value?: string;
      textValue?: string;
      disabled?: boolean;
      children?: React.ReactNode;
    };
    if (typeof props.value === "string") {
      const label = (props.textValue ?? getNodeText(props.children)).trim();
      items.push({
        value: props.value,
        label: label || props.value,
        disabled: Boolean(props.disabled),
      });
    } else if (props.children) {
      items.push(...extractSelectItems(props.children));
    }
  });
  return items;
}

interface SelectContextValue {
  value: string | null;
  setValue: (value: string | null) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  disabled: boolean;
  required: boolean;
  variant: SelectVariant;
  clearable: boolean;
  items: ExtractedSelectItem[];
  enabledItems: ExtractedSelectItem[];
  activeValue: string | null;
  setActiveValue: (value: string | null) => void;
  listboxId: string;
  getItemId: (val: string) => string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  lastPointerRef: React.MutableRefObject<{ x: number; y: number } | null>;
  scrollActiveIntoViewRef: React.MutableRefObject<boolean>;
  handleTypeaheadChar: (char: string) => boolean;
}

const SelectContext = createContext<SelectContextValue | null>(null);
const SelectGroupLabelContext = createContext<string | undefined>(undefined);

function useSelectContext(component: string): SelectContextValue {
  const ctx = useContext(SelectContext);
  if (!ctx) {
    throw new Error(`<${component}> must be used inside <Select.Root>`);
  }
  return ctx;
}

export function SelectRoot({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  required = false,
  name,
  variant = "default",
  clearable = false,
  children,
}: SelectRootProps) {
  const [value, setValue] = useControllableState<string | null>({
    prop: valueProp,
    defaultProp: defaultValue,
    onChange: onValueChange,
  });

  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const items = useMemo(() => extractSelectItems(children), [children]);
  const enabledItems = useMemo(
    () => items.filter((item) => !item.disabled),
    [items]
  );

  const [activeValue, setActiveValue] = useState<string | null>(null);

  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const scrollActiveIntoViewRef = useRef(false);

  const typeaheadBufferRef = useRef("");
  const typeaheadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (typeaheadTimerRef.current) clearTimeout(typeaheadTimerRef.current);
    };
  }, []);

  // Reset active highlight when opening
  useEffect(() => {
    if (open) {
      scrollActiveIntoViewRef.current = true;
      const selectedEnabled = enabledItems.find((i) => i.value === value);
      setActiveValue(
        selectedEnabled ? selectedEnabled.value : (enabledItems[0]?.value ?? null)
      );
    } else {
      lastPointerRef.current = null;
    }
  }, [open, enabledItems, value]);

  const getItemId = useCallback(
    (val: string) =>
      `${baseId}-opt-${val.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
    [baseId]
  );

  const handleTypeaheadChar = useCallback(
    (char: string): boolean => {
      if (disabled || enabledItems.length === 0) return false;

      if (typeaheadTimerRef.current) {
        clearTimeout(typeaheadTimerRef.current);
      }

      const prevBuffer = typeaheadBufferRef.current;
      const nextBuffer = (prevBuffer + char).toLowerCase();
      typeaheadBufferRef.current = nextBuffer;

      typeaheadTimerRef.current = setTimeout(() => {
        typeaheadBufferRef.current = "";
      }, 500);

      // Cycle if repeating same character
      const isRepeatedSingle =
        nextBuffer.length > 1 &&
        nextBuffer.split("").every((c) => c === nextBuffer[0]);

      const query = isRepeatedSingle ? nextBuffer[0] : nextBuffer;
      const currentVal = open ? activeValue : value;
      const currentIdx = enabledItems.findIndex((i) => i.value === currentVal);

      const startOffset =
        isRepeatedSingle && currentIdx >= 0 ? currentIdx + 1 : Math.max(0, currentIdx);

      const ordered = [
        ...enabledItems.slice(startOffset),
        ...enabledItems.slice(0, startOffset),
      ];

      const match = ordered.find((item) =>
        item.label.toLowerCase().startsWith(query)
      );

      if (!match) return false;

      if (open) {
        scrollActiveIntoViewRef.current = true;
        setActiveValue(match.value);
      } else {
        setValue(match.value);
      }
      return true;
    },
    [disabled, enabledItems, open, activeValue, value, setValue]
  );

  const contextValue = useMemo<SelectContextValue>(
    () => ({
      value,
      setValue,
      open,
      setOpen,
      disabled,
      required,
      variant,
      clearable,
      items,
      enabledItems,
      activeValue,
      setActiveValue,
      listboxId,
      getItemId,
      triggerRef,
      contentRef,
      lastPointerRef,
      scrollActiveIntoViewRef,
      handleTypeaheadChar,
    }),
    [
      value,
      setValue,
      open,
      setOpen,
      disabled,
      required,
      variant,
      clearable,
      items,
      enabledItems,
      activeValue,
      listboxId,
      getItemId,
      handleTypeaheadChar,
    ]
  );

  return (
    <SelectContext.Provider value={contextValue}>
      {children}
      {name ? (
        <input
          type="hidden"
          name={name}
          value={value ?? ""}
          required={required}
          disabled={disabled}
        />
      ) : null}
    </SelectContext.Provider>
  );
}

export function SelectTrigger({
  surface = "recessed",
  className,
  children,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: SelectTriggerProps) {
  const ctx = useSelectContext("Select.Trigger");
  const mergedRef = useMergedRefs(ctx.triggerRef, ref);

  const surfaceClass =
    surface === "elevated"
      ? "bg-[var(--ui-tile)] ui-bento-surface"
      : "bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]";

  const moveHighlight = (delta: 1 | -1) => {
    if (ctx.enabledItems.length === 0) return;
    const idx = ctx.enabledItems.findIndex((i) => i.value === ctx.activeValue);
    const nextIdx =
      idx === -1
        ? delta === 1
          ? 0
          : ctx.enabledItems.length - 1
        : (idx + delta + ctx.enabledItems.length) % ctx.enabledItems.length;
    ctx.scrollActiveIntoViewRef.current = true;
    ctx.setActiveValue(ctx.enabledItems[nextIdx].value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || ctx.disabled) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
        } else {
          moveHighlight(1);
        }
        return;
      case "ArrowUp":
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
        } else {
          moveHighlight(-1);
        }
        return;
      case "Home":
        if (ctx.enabledItems.length > 0) {
          e.preventDefault();
          if (ctx.open) {
            ctx.scrollActiveIntoViewRef.current = true;
            ctx.setActiveValue(ctx.enabledItems[0].value);
          } else {
            ctx.setOpen(true);
          }
        }
        return;
      case "End":
        if (ctx.enabledItems.length > 0) {
          e.preventDefault();
          if (ctx.open) {
            ctx.scrollActiveIntoViewRef.current = true;
            ctx.setActiveValue(
              ctx.enabledItems[ctx.enabledItems.length - 1].value
            );
          } else {
            ctx.setOpen(true);
          }
        }
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        if (!ctx.open) {
          ctx.setOpen(true);
        } else if (ctx.activeValue !== null) {
          ctx.setValue(ctx.activeValue);
          ctx.setOpen(false);
        }
        return;
      case "Escape":
        if (ctx.open) {
          e.preventDefault();
          ctx.setOpen(false);
        }
        return;
      case "Tab":
        if (ctx.open) {
          ctx.setOpen(false);
        }
        return;
      default:
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          e.key !== " "
        ) {
          if (ctx.handleTypeaheadChar(e.key)) {
            e.preventDefault();
          }
        }
    }
  };

  const showClear =
    ctx.clearable && ctx.value !== null && ctx.value !== "" && !ctx.disabled;

  return (
    <button
      ref={mergedRef}
      type="button"
      role="combobox"
      disabled={ctx.disabled}
      aria-haspopup="listbox"
      aria-expanded={ctx.open}
      aria-controls={ctx.listboxId}
      aria-required={ctx.required || undefined}
      aria-activedescendant={
        ctx.open && ctx.activeValue !== null
          ? ctx.getItemId(ctx.activeValue)
          : undefined
      }
      data-slot="select-trigger"
      data-state={ctx.open ? "open" : "closed"}
      data-variant={ctx.variant}
      data-disabled={ctx.disabled ? "" : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !ctx.disabled) {
          ctx.setOpen(!ctx.open);
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "group/select-trigger flex h-[48px] w-full items-center justify-between gap-3 px-4",
        "rounded-[var(--ui-radius-control)] border border-transparent",
        surfaceClass,
        "transition-[border-color,box-shadow,background-color] duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
        "focus-visible:border-[var(--ui-focus-ring)] focus-visible:shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        ctx.open &&
          "border-[var(--ui-focus-ring)] shadow-[0_0_0_3px_var(--ui-accent-tint)]",
        ctx.disabled
          ? "opacity-50 cursor-not-allowed"
          : "cursor-pointer hover:bg-[var(--ui-tab-active)]",
        className
      )}
      {...rest}
    >
      <span className="min-w-0 flex-1 text-left">
        {children ?? <SelectValue />}
      </span>

      <span className="flex shrink-0 items-center gap-1.5">
        {showClear ? (
          <span
            role="button"
            tabIndex={-1}
            aria-label="Clear selection"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              ctx.setValue(null);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
          </span>
        ) : null}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            ctx.open && "rotate-180"
          )}
          strokeWidth={1.5}
        />
      </span>
    </button>
  );
}

export function SelectValue({
  placeholder = "Select an option",
  className,
  ref,
  ...rest
}: SelectValueProps) {
  const ctx = useSelectContext("Select.Value");
  const selectedItem = useMemo(
    () => ctx.items.find((item) => item.value === ctx.value),
    [ctx.items, ctx.value]
  );

  return (
    <span
      ref={ref}
      data-slot="select-value"
      className={cn(
        "block truncate text-[14px] font-medium",
        selectedItem ? "text-[var(--ui-fg)]" : "text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {selectedItem ? selectedItem.label : placeholder}
    </span>
  );
}

export function SelectContent({
  placement = "bottom-start",
  className,
  style,
  children,
  ref,
  ...rest
}: SelectContentProps) {
  const ctx = useSelectContext("Select.Content");
  const shouldReduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [triggerWidth, setTriggerWidth] = useState<number | undefined>(
    undefined
  );

  const mergedRef = useMergedRefs(ctx.contentRef, ref);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!ctx.open) return;
    const updateWidth = () => {
      const rect = ctx.triggerRef.current?.getBoundingClientRect();
      if (rect) {
        setTriggerWidth(Math.round(rect.width));
      }
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, [ctx.open, ctx.triggerRef]);

  const { top, left, resolvedSide, isPositioned } = useFloatingPosition({
    open: ctx.open,
    anchorRef: ctx.triggerRef,
    floatingRef: ctx.contentRef,
    placement,
    offset: 8,
    viewportPadding: 12,
  });

  // Escape & outside pointer-down dismissal
  useEffect(() => {
    if (!ctx.open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (ctx.triggerRef.current?.contains(target)) return;
      if (ctx.contentRef.current?.contains(target)) return;
      ctx.setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [ctx]);

  if (!mounted) return null;

  const yOffset = resolvedSide === "bottom" ? -4 : 4;

  return createPortal(
    <AnimatePresence>
      {ctx.open ? (
        <motion.div
          ref={mergedRef}
          id={ctx.listboxId}
          role="listbox"
          tabIndex={-1}
          data-slot="select-content"
          data-side={resolvedSide}
          data-variant={ctx.variant}
          style={{
            position: "fixed",
            top,
            left,
            minWidth: triggerWidth,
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
            "max-h-[300px] max-w-[calc(100vw-24px)] overflow-y-auto outline-none",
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

export function SelectGroup({
  className,
  children,
  ref,
  ...rest
}: SelectGroupProps) {
  const labelId = useId();

  return (
    <SelectGroupLabelContext.Provider value={labelId}>
      <div
        ref={ref}
        role="group"
        aria-labelledby={labelId}
        data-slot="select-group"
        className={cn("flex flex-col py-0.5", className)}
        {...rest}
      >
        {children}
      </div>
    </SelectGroupLabelContext.Provider>
  );
}

export function SelectLabel({
  className,
  ref,
  ...rest
}: SelectLabelProps) {
  const labelId = useContext(SelectGroupLabelContext);

  return (
    <div
      ref={ref}
      id={labelId}
      data-slot="select-label"
      className={cn(
        "px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)] select-none",
        className
      )}
      {...rest}
    />
  );
}

export function SelectItem({
  value,
  disabled = false,
  textValue: _textValue,
  description,
  meta,
  className,
  children,
  onClick,
  onPointerMove,
  ref,
  ...rest
}: SelectItemProps) {
  const ctx = useSelectContext("Select.Item");
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const isSelected = ctx.value === value;
  const isHighlighted = ctx.activeValue === value;

  useEffect(() => {
    if (isHighlighted && ctx.scrollActiveIntoViewRef.current) {
      itemRef.current?.scrollIntoView({ block: "nearest" });
      ctx.scrollActiveIntoViewRef.current = false;
    }
  }, [isHighlighted, ctx.scrollActiveIntoViewRef]);

  const highlightBg = isHighlighted
    ? ctx.variant === "accent" && isSelected
      ? "bg-[var(--ui-accent-tint)]"
      : "bg-[var(--ui-tile)]"
    : "";

  return (
    <div
      ref={mergedRef}
      id={ctx.getItemId(value)}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      data-slot="select-item"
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
        // Keep focus on trigger so aria-activedescendant remains seamless
        e.preventDefault();
      }}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || disabled) return;
        ctx.setValue(value);
        ctx.setOpen(false);
        ctx.triggerRef.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "flex items-center justify-between gap-3 rounded-[12px] px-3 py-2",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] select-none",
        disabled
          ? "opacity-40 cursor-not-allowed"
          : "cursor-pointer",
        highlightBg,
        className
      )}
      {...rest}
    >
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
          {children}
        </span>
        {description ? (
          <span className="truncate text-[12px] text-[var(--ui-fg-muted)]">
            {description}
          </span>
        ) : null}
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
              className={cn(
                "h-3.5 w-3.5",
                ctx.variant === "accent"
                  ? "text-[var(--ui-accent-active)]"
                  : "text-[var(--ui-fg)]"
              )}
              strokeWidth={1.75}
            />
          ) : null}
        </span>
      </div>
    </div>
  );
}

export function SelectSeparator({
  className,
  ref,
  ...rest
}: SelectSeparatorProps) {
  return (
    <div
      ref={ref}
      role="separator"
      data-slot="select-separator"
      className={cn("my-1 h-px bg-[var(--ui-hairline)]", className)}
      {...rest}
    />
  );
}

export const Select = {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Value: SelectValue,
  Content: SelectContent,
  Group: SelectGroup,
  Label: SelectLabel,
  Item: SelectItem,
  Separator: SelectSeparator,
};
