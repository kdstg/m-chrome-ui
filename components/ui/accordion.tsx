"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useMemo,
  useRef,
} from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_EASE, UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type AccordionType = "single" | "multiple";
export type AccordionAppearance = "separated" | "flush";
export type AccordionVariant = "default" | "accent";

export interface AccordionCommonProps
  extends Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> {
  collapsible?: boolean;
  appearance?: AccordionAppearance;
  variant?: AccordionVariant;
  disabled?: boolean;
}

export interface AccordionSingleProps extends AccordionCommonProps {
  type?: "single";
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface AccordionMultipleProps extends AccordionCommonProps {
  type: "multiple";
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (values: string[]) => void;
}

export type AccordionRootProps = AccordionSingleProps | AccordionMultipleProps;

export interface AccordionItemProps extends React.ComponentProps<"div"> {
  value: string;
  disabled?: boolean;
}

export interface AccordionTriggerProps extends React.ComponentProps<"button"> {
  icon?: React.ReactNode;
  subtitle?: string;
}

export interface AccordionContentProps extends React.ComponentProps<"div"> {}

interface AccordionContextValue {
  type: AccordionType;
  openValues: string[];
  toggleValue: (itemVal: string) => void;
  appearance: AccordionAppearance;
  variant: AccordionVariant;
  disabled: boolean;
  rootRef: React.MutableRefObject<HTMLDivElement | null>;
}

const AccordionContext = createContext<AccordionContextValue | null>(null);

interface AccordionItemContextValue {
  value: string;
  isOpen: boolean;
  disabled: boolean;
  triggerId: string;
  contentId: string;
}

const AccordionItemContext = createContext<AccordionItemContextValue | null>(
  null
);

function useAccordionContext(name: string): AccordionContextValue {
  const ctx = useContext(AccordionContext);
  if (!ctx) {
    throw new Error(`${name} must be used within <Accordion.Root>.`);
  }
  return ctx;
}

function useAccordionItemContext(name: string): AccordionItemContextValue {
  const ctx = useContext(AccordionItemContext);
  if (!ctx) {
    throw new Error(`${name} must be used within <Accordion.Item>.`);
  }
  return ctx;
}

export function AccordionRoot(props: AccordionRootProps) {
  const {
    type = "single",
    collapsible = true,
    appearance = "separated",
    variant = "default",
    disabled = false,
    className,
    children,
    ref,
    ...rest
  } = props;

  const isMultiple = type === "multiple";
  const singleProps = props as AccordionSingleProps;
  const multiProps = props as AccordionMultipleProps;

  const [singleValue, setSingleValue] = useControllableState<string | null>({
    prop: isMultiple ? undefined : singleProps.value,
    defaultProp: isMultiple ? null : singleProps.defaultValue ?? null,
    onChange: isMultiple ? undefined : singleProps.onValueChange,
  });

  const [multiValues, setMultiValues] = useControllableState<string[]>({
    prop: isMultiple ? multiProps.value : undefined,
    defaultProp: isMultiple ? multiProps.defaultValue ?? [] : [],
    onChange: isMultiple ? multiProps.onValueChange : undefined,
  });

  const openValues = useMemo(
    () => (isMultiple ? multiValues : singleValue ? [singleValue] : []),
    [isMultiple, multiValues, singleValue]
  );

  const toggleValue = useCallback(
    (itemVal: string) => {
      if (isMultiple) {
        setMultiValues((prev) =>
          prev.includes(itemVal)
            ? prev.filter((v) => v !== itemVal)
            : [...prev, itemVal]
        );
      } else {
        setSingleValue((prev) => {
          if (prev === itemVal) {
            return collapsible ? null : prev;
          }
          return itemVal;
        });
      }
    },
    [collapsible, isMultiple, setMultiValues, setSingleValue]
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(rootRef, ref);

  // Strip custom union keys from DOM spread cleanly
  const {
    value: _v,
    defaultValue: _dv,
    onValueChange: _ovc,
    ...divRest
  } = rest as Record<string, unknown>;
  void _v;
  void _dv;
  void _ovc;

  const ctx = useMemo<AccordionContextValue>(
    () => ({
      type,
      openValues,
      toggleValue,
      appearance,
      variant,
      disabled,
      rootRef,
    }),
    [appearance, disabled, openValues, toggleValue, type, variant]
  );

  return (
    <AccordionContext.Provider value={ctx}>
      <div
        ref={mergedRef}
        data-slot="accordion-root"
        data-appearance={appearance}
        data-variant={variant}
        className={cn(
          "flex w-full flex-col",
          appearance === "separated"
            ? "gap-2.5"
            : "divide-y divide-[var(--ui-hairline)] overflow-hidden rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]",
          className
        )}
        {...(divRest as React.ComponentProps<"div">)}
      >
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export function AccordionItem({
  value,
  disabled: itemDisabled = false,
  className,
  children,
  ref,
  ...rest
}: AccordionItemProps) {
  const ctx = useAccordionContext("Accordion.Item");
  const baseId = useId();
  const isOpen = ctx.openValues.includes(value);
  const disabled = ctx.disabled || itemDisabled;

  const itemCtx = useMemo<AccordionItemContextValue>(
    () => ({
      value,
      isOpen,
      disabled,
      triggerId: `${baseId}-trigger`,
      contentId: `${baseId}-content`,
    }),
    [baseId, disabled, isOpen, value]
  );

  return (
    <AccordionItemContext.Provider value={itemCtx}>
      <div
        ref={ref}
        data-slot="accordion-item"
        data-state={isOpen ? "open" : "closed"}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "relative transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          ctx.appearance === "separated" &&
            "overflow-hidden rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]",
          className
        )}
        {...rest}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}

export function AccordionTrigger({
  icon,
  subtitle,
  className,
  children,
  onClick,
  onKeyDown,
  ref,
  ...rest
}: AccordionTriggerProps) {
  const ctx = useAccordionContext("Accordion.Trigger");
  const item = useAccordionItemContext("Accordion.Trigger");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const mergedRef = useMergedRefs(triggerRef, ref);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    const root = ctx.rootRef.current;
    if (!root) return;

    const triggers = Array.from(
      root.querySelectorAll<HTMLButtonElement>(
        '[data-slot="accordion-trigger"]:not([disabled])'
      )
    );
    if (triggers.length === 0) return;

    const idx = triggers.indexOf(e.currentTarget);
    if (idx === -1) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      triggers[(idx + 1) % triggers.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      triggers[(idx - 1 + triggers.length) % triggers.length].focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      triggers[0].focus();
    } else if (e.key === "End") {
      e.preventDefault();
      triggers[triggers.length - 1].focus();
    }
  };

  return (
    <button
      ref={mergedRef}
      id={item.triggerId}
      type="button"
      disabled={item.disabled}
      aria-expanded={item.isOpen}
      aria-controls={item.contentId}
      data-slot="accordion-trigger"
      data-state={item.isOpen ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !item.disabled) {
          ctx.toggleValue(item.value);
        }
      }}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[14px] font-medium outline-none select-none",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        item.disabled
          ? "opacity-45 cursor-not-allowed text-[var(--ui-fg-disabled)]"
          : cn(
              "text-[var(--ui-fg)] hover:bg-[var(--ui-tile)]/60",
              "focus-visible:shadow-[inset_0_0_0_2px_var(--ui-focus-ring)]"
            ),
        ctx.variant === "accent" && item.isOpen && "bg-[var(--ui-accent-tint)]",
        className
      )}
      {...rest}
    >
      {ctx.variant === "accent" && item.isOpen ? (
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 left-1 top-2.5 w-[2.5px] rounded-full bg-[var(--ui-accent)]"
        />
      ) : null}

      <span
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2.5",
          ctx.variant === "accent" && item.isOpen && "pl-1.5"
        )}
      >
        {icon ? (
          <span
            aria-hidden="true"
            className={cn(
              "flex h-4 w-4 shrink-0 items-center justify-center transition-colors",
              item.isOpen ? "text-[var(--ui-fg)]" : "text-[var(--ui-fg-muted)]"
            )}
          >
            {icon}
          </span>
        ) : null}
        <span className="truncate">{children}</span>
      </span>

      <span className="flex shrink-0 items-center gap-3">
        {subtitle ? (
          <span className="font-mono text-[12px] font-normal text-[var(--ui-fg-muted)] tabular-nums">
            {subtitle}
          </span>
        ) : null}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            item.isOpen && "rotate-180 text-[var(--ui-fg)]"
          )}
          strokeWidth={1.6}
        />
      </span>
    </button>
  );
}

export function AccordionContent({
  className,
  children,
  ...rest
}: AccordionContentProps) {
  const item = useAccordionItemContext("Accordion.Content");
  const shouldReduceMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {item.isOpen ? (
        <motion.div
          key="accordion-content"
          id={item.contentId}
          role="region"
          aria-labelledby={item.triggerId}
          data-slot="accordion-content"
          initial={
            shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1, transition: UI_TRANSITION.fast }
              : {
                  height: "auto",
                  opacity: 1,
                  transition: { duration: 0.24, ease: UI_EASE },
                }
          }
          exit={
            shouldReduceMotion
              ? { opacity: 0, transition: UI_TRANSITION.fastExit }
              : {
                  height: 0,
                  opacity: 0,
                  transition: { duration: 0.18, ease: UI_EASE },
                }
          }
          className="overflow-hidden"
          {...(rest as Record<string, unknown>)}
        >
          <div
            className={cn(
              "px-4 pb-4 pt-1 text-[13px] leading-[1.6] text-[var(--ui-fg-secondary)]",
              className
            )}
          >
            {children}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export const Accordion = {
  Root: AccordionRoot,
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
};
