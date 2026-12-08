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
import { ArrowLeft, ArrowRight, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { fuzzyMatch, type FuzzyMatchResult } from "@/lib/fuzzy";
import { UI_EASE, UI_TRANSITION } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useBodyScrollLock, useFocusTrap } from "@/hooks/use-focus-trap";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export type CommandVariant = "default" | "accent";

export interface CommandTelemetry {
  query: string;
  pages: string[];
  activeValue: string | null;
  visibleCount: number;
}

export interface CommandRootProps extends React.ComponentProps<"div"> {
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  pages?: string[];
  defaultPages?: string[];
  onPagesChange?: (pages: string[]) => void;
  variant?: CommandVariant;
  loading?: boolean;
  filter?: boolean;
  loop?: boolean;
  onEscape?: () => void;
  onActiveItemChange?: (id: string | null) => void;
  onStatsChange?: (stats: CommandTelemetry) => void;
}

export interface CommandDialogProps
  extends Omit<CommandRootProps, "children"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  shortcut?: string | false;
  label?: string;
  contentClassName?: string;
  children?: React.ReactNode;
}

export interface CommandInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "defaultValue"> {
  showEscapeKeycap?: boolean;
  onClear?: () => void;
}

export interface CommandListProps extends React.ComponentProps<"div"> {}

export interface CommandPageProps extends React.ComponentProps<"div"> {
  id: string;
}

export interface CommandGroupProps extends React.ComponentProps<"div"> {
  heading?: React.ReactNode;
}

export interface CommandSelectHelpers {
  pushPage: (pageId: string, label?: string) => void;
  popPage: () => void;
  close: () => void;
}

export interface CommandItemProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  value: string;
  label?: string;
  keywords?: string[];
  description?: string;
  meta?: string;
  icon?: React.ReactNode;
  shortcut?: string[];
  disabled?: boolean;
  forceMount?: boolean;
  onSelect?: (value: string, helpers: CommandSelectHelpers) => void;
}

export interface CommandSeparatorProps extends React.ComponentProps<"div"> {}
export interface CommandEmptyProps extends React.ComponentProps<"div"> {}

export interface CommandFooterProps extends React.ComponentProps<"div"> {
  showMatchCount?: boolean;
}

export interface CommandShortcutProps extends React.ComponentProps<"span"> {
  keys: string[];
}

export interface CommandHighlightProps {
  text?: string;
  indices?: number[];
  className?: string;
}

interface ExtractedCommandItem {
  value: string;
  label: string;
  keywords?: string[];
  disabled: boolean;
  forceMount: boolean;
  onSelect?: (value: string, helpers: CommandSelectHelpers) => void;
}

interface CommandItemMatch {
  matched: boolean;
  score: number;
  labelIndices: number[];
}

interface CommandContextValue {
  query: string;
  setQuery: (q: string) => void;
  pages: string[];
  currentPage: string;
  getPageLabel: (id: string) => string;
  pushPage: (pageId: string, label?: string) => void;
  popPage: () => void;
  popToIndex: (index: number) => void;
  variant: CommandVariant;
  loading: boolean;
  filter: boolean;
  loop: boolean;
  activeValue: string | null;
  setActiveValue: (val: string | null) => void;
  visibleEnabledValues: string[];
  visibleItemCount: number;
  matchMap: Map<string, CommandItemMatch>;
  selectItem: (
    value: string,
    itemOnSelect?: (val: string, helpers: CommandSelectHelpers) => void
  ) => void;
  closeDialog?: () => void;
  triggerEscape: () => void;
  isDialog: boolean;
  listboxId: string;
  getItemId: (val: string) => string;
  inputRef: React.MutableRefObject<HTMLInputElement | null>;
  listRef: React.MutableRefObject<HTMLDivElement | null>;
  lastPointerRef: React.MutableRefObject<{ x: number; y: number } | null>;
  scrollActiveIntoViewRef: React.MutableRefObject<boolean>;
}

const CommandContext = createContext<CommandContextValue | null>(null);

interface CommandItemContextValue {
  label: string;
  indices: number[];
}

const CommandItemContext = createContext<CommandItemContextValue | null>(null);

export function useCommand(): CommandContextValue {
  const ctx = useContext(CommandContext);
  if (!ctx) {
    throw new Error("useCommand must be used within <Command.Root>.");
  }
  return ctx;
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

function isCommandPageElement(
  node: React.ReactNode
): node is React.ReactElement<CommandPageProps> {
  return React.isValidElement(node) && node.type === CommandPage;
}

function isCommandItemElement(
  node: React.ReactNode
): node is React.ReactElement<CommandItemProps> {
  return React.isValidElement(node) && node.type === CommandItem;
}

function isCommandGroupElement(
  node: React.ReactNode
): node is React.ReactElement<CommandGroupProps> {
  return React.isValidElement(node) && node.type === CommandGroup;
}

function isCommandSeparatorElement(
  node: React.ReactNode
): node is React.ReactElement<CommandSeparatorProps> {
  return React.isValidElement(node) && node.type === CommandSeparator;
}

function computeBestMatch(
  query: string,
  label: string,
  keywords?: string[]
): CommandItemMatch {
  const trimmed = query.trim();
  if (!trimmed) {
    return { matched: true, score: 0, labelIndices: [] };
  }

  const labelMatch: FuzzyMatchResult = fuzzyMatch(trimmed, label);
  let bestScore = labelMatch.matched ? labelMatch.score : -Infinity;
  let matched = labelMatch.matched;

  if (keywords && keywords.length > 0) {
    for (const kw of keywords) {
      const kwMatch = fuzzyMatch(trimmed, kw);
      if (kwMatch.matched) {
        matched = true;
        bestScore = Math.max(bestScore, kwMatch.score - 5);
      }
    }
  }

  if (!matched) {
    return { matched: false, score: 0, labelIndices: [] };
  }

  return {
    matched: true,
    score: bestScore === -Infinity ? 0 : bestScore,
    labelIndices: labelMatch.matched ? labelMatch.indices : [],
  };
}

function extractCommandItemsForPage(
  children: React.ReactNode,
  currentPage: string
): ExtractedCommandItem[] {
  const items: ExtractedCommandItem[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (isCommandPageElement(child)) {
      if (child.props.id === currentPage) {
        items.push(
          ...extractCommandItemsForPage(child.props.children, currentPage)
        );
      }
      return;
    }

    if (isCommandItemElement(child)) {
      const { value, label, keywords, disabled, forceMount, onSelect, children: c } =
        child.props;
      if (typeof value === "string") {
        const resolvedLabel = (label ?? getNodeText(c)).trim() || value;
        items.push({
          value,
          label: resolvedLabel,
          keywords,
          disabled: Boolean(disabled),
          forceMount: Boolean(forceMount),
          onSelect,
        });
      }
      return;
    }

    const props = child.props as { children?: React.ReactNode };
    if (props?.children) {
      items.push(...extractCommandItemsForPage(props.children, currentPage));
    }
  });

  return items;
}

function collectVisibleOrderedItems(
  children: React.ReactNode,
  currentPage: string,
  matchMap: Map<string, CommandItemMatch>,
  filter: boolean,
  query: string
): ExtractedCommandItem[] {
  const ordered: ExtractedCommandItem[] = [];
  const hasQuery = filter && query.trim().length > 0;

  const walkGroupOrList = (nodes: React.ReactNode) => {
    const directItems: Array<{
      item: ExtractedCommandItem;
      score: number;
      idx: number;
    }> = [];

    const flushDirectItems = () => {
      if (directItems.length === 0) return;
      if (hasQuery) {
        directItems.sort((a, b) => b.score - a.score || a.idx - b.idx);
      }
      for (const entry of directItems) {
        ordered.push(entry.item);
      }
      directItems.length = 0;
    };

    React.Children.forEach(nodes, (child) => {
      if (!React.isValidElement(child)) return;

      if (isCommandPageElement(child)) {
        if (child.props.id === currentPage) {
          flushDirectItems();
          walkGroupOrList(child.props.children);
        }
        return;
      }

      if (isCommandItemElement(child)) {
        const {
          value,
          label,
          keywords,
          disabled,
          forceMount,
          onSelect,
          children: c,
        } = child.props;
        if (typeof value === "string") {
          const m = matchMap.get(value) ?? {
            matched: true,
            score: 0,
            labelIndices: [],
          };
          if (m.matched || forceMount) {
            directItems.push({
              item: {
                value,
                label: (label ?? getNodeText(c)).trim() || value,
                keywords,
                disabled: Boolean(disabled),
                forceMount: Boolean(forceMount),
                onSelect,
              },
              score: m.score,
              idx: directItems.length,
            });
          }
        }
        return;
      }

      if (isCommandGroupElement(child)) {
        flushDirectItems();
        walkGroupOrList(child.props.children);
        return;
      }

      const props = child.props as { children?: React.ReactNode };
      if (props?.children) {
        flushDirectItems();
        walkGroupOrList(props.children);
      }
    });

    flushDirectItems();
  };

  walkGroupOrList(children);
  return ordered;
}

const DialogCloseContext = createContext<(() => void) | undefined>(undefined);

export function CommandRoot({
  query: queryProp,
  defaultQuery = "",
  onQueryChange,
  pages: pagesProp,
  defaultPages = [],
  onPagesChange,
  variant = "default",
  loading = false,
  filter = true,
  loop = true,
  onEscape,
  onActiveItemChange,
  onStatsChange,
  className,
  children,
  ref,
  ...rest
}: CommandRootProps) {
  const closeDialog = useContext(DialogCloseContext);
  const listboxId = useId();
  const baseId = useId();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const scrollActiveIntoViewRef = useRef(false);
  const pageLabelsRef = useRef<Record<string, string>>({});

  const [query, setQueryState] = useControllableState<string>({
    prop: queryProp,
    defaultProp: defaultQuery,
    onChange: onQueryChange,
  });

  const [pages, setPagesState] = useControllableState<string[]>({
    prop: pagesProp,
    defaultProp: defaultPages,
    onChange: onPagesChange,
  });

  const currentPage = pages.length > 0 ? pages[pages.length - 1] : "root";

  const getPageLabel = useCallback((id: string) => {
    const stored = pageLabelsRef.current[id];
    if (stored) return stored;
    return id.charAt(0).toUpperCase() + id.slice(1);
  }, []);

  const setQuery = useCallback(
    (next: string) => {
      setQueryState(next);
    },
    [setQueryState]
  );

  const pushPage = useCallback(
    (pageId: string, label?: string) => {
      if (label) {
        pageLabelsRef.current[pageId] = label;
      }
      setPagesState((prev) => [...prev, pageId]);
      setQueryState("");
    },
    [setPagesState, setQueryState]
  );

  const popPage = useCallback(() => {
    setPagesState((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
    setQueryState("");
  }, [setPagesState, setQueryState]);

  const popToIndex = useCallback(
    (index: number) => {
      setPagesState((prev) => (index < 0 ? [] : prev.slice(0, index + 1)));
      setQueryState("");
    },
    [setPagesState, setQueryState]
  );

  const allPageItems = useMemo(
    () => extractCommandItemsForPage(children, currentPage),
    [children, currentPage]
  );

  const matchMap = useMemo(() => {
    const map = new Map<string, CommandItemMatch>();
    for (const item of allPageItems) {
      const match = filter
        ? computeBestMatch(query, item.label, item.keywords)
        : { matched: true, score: 0, labelIndices: [] };
      map.set(item.value, match);
    }
    return map;
  }, [allPageItems, filter, query]);

  const orderedVisibleItems = useMemo(
    () =>
      collectVisibleOrderedItems(children, currentPage, matchMap, filter, query),
    [children, currentPage, matchMap, filter, query]
  );

  const visibleItemCount = orderedVisibleItems.length;

  const visibleEnabledValues = useMemo(
    () =>
      orderedVisibleItems
        .filter((item) => !item.disabled)
        .map((item) => item.value),
    [orderedVisibleItems]
  );

  const actionMap = useMemo(() => {
    const map = new Map<
      string,
      (value: string, helpers: CommandSelectHelpers) => void
    >();
    for (const item of orderedVisibleItems) {
      if (item.onSelect) {
        map.set(item.value, item.onSelect);
      }
    }
    return map;
  }, [orderedVisibleItems]);

  const [activeValue, setActiveValueState] = useState<string | null>(
    visibleEnabledValues[0] ?? null
  );

  const setActiveValue = useCallback(
    (val: string | null) => {
      setActiveValueState(val);
      onActiveItemChange?.(val);
    },
    [onActiveItemChange]
  );

  // Snap active item cleanly when query or active sub-page changes
  useEffect(() => {
    const first = visibleEnabledValues[0] ?? null;
    setActiveValue(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, currentPage]);

  // Keep activeValue valid if items dynamically change
  useEffect(() => {
    if (activeValue && visibleEnabledValues.includes(activeValue)) return;
    setActiveValue(visibleEnabledValues[0] ?? null);
  }, [activeValue, setActiveValue, visibleEnabledValues]);

  // Emit live stats for external telemetry consumers
  useEffect(() => {
    onStatsChange?.({
      query,
      pages,
      activeValue,
      visibleCount: visibleItemCount,
    });
  }, [activeValue, onStatsChange, pages, query, visibleItemCount]);

  const selectItem = useCallback(
    (
      value: string,
      itemOnSelect?: (val: string, helpers: CommandSelectHelpers) => void
    ) => {
      const handler = itemOnSelect ?? actionMap.get(value);
      handler?.(value, {
        pushPage,
        popPage,
        close: () => closeDialog?.(),
      });
    },
    [actionMap, closeDialog, popPage, pushPage]
  );

  const triggerEscape = useCallback(() => {
    if (query.length > 0) {
      setQuery("");
      return;
    }
    if (pages.length > 0) {
      popPage();
      return;
    }
    onEscape?.();
    closeDialog?.();
  }, [closeDialog, onEscape, pages.length, popPage, query.length, setQuery]);

  const getItemId = useCallback(
    (val: string) =>
      `${baseId}-opt-${val.replace(/[^a-zA-Z0-9_-]/g, "_")}`,
    [baseId]
  );

  const contextValue = useMemo<CommandContextValue>(
    () => ({
      query,
      setQuery,
      pages,
      currentPage,
      getPageLabel,
      pushPage,
      popPage,
      popToIndex,
      variant,
      loading,
      filter,
      loop,
      activeValue,
      setActiveValue,
      visibleEnabledValues,
      visibleItemCount,
      matchMap,
      selectItem,
      closeDialog,
      triggerEscape,
      isDialog: Boolean(closeDialog),
      listboxId,
      getItemId,
      inputRef,
      listRef,
      lastPointerRef,
      scrollActiveIntoViewRef,
    }),
    [
      activeValue,
      closeDialog,
      currentPage,
      filter,
      getItemId,
      getPageLabel,
      listboxId,
      loading,
      loop,
      matchMap,
      pages,
      popPage,
      popToIndex,
      pushPage,
      query,
      selectItem,
      setActiveValue,
      setQuery,
      triggerEscape,
      variant,
      visibleEnabledValues,
      visibleItemCount,
    ]
  );

  const isStandalone = !closeDialog;

  return (
    <CommandContext.Provider value={contextValue}>
      <div
        ref={ref}
        data-slot="command-root"
        data-variant={variant}
        data-page={currentPage}
        className={cn(
          "flex w-full flex-col overflow-hidden",
          isStandalone &&
            "rounded-[var(--ui-radius-tile)] bg-[var(--ui-card)] ui-bento-surface shadow-[var(--ui-overlay-shadow)]",
          className
        )}
        {...rest}
      >
        {children}
      </div>
    </CommandContext.Provider>
  );
}

export function CommandDialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  shortcut = "k",
  label = "Command palette",
  className,
  contentClassName,
  children,
  ...rootProps
}: CommandDialogProps) {
  const [open, setOpen] = useControllableState<boolean>({
    prop: openProp,
    defaultProp: defaultOpen,
    onChange: onOpenChange,
  });

  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const focusAnchorRef = useRef<HTMLInputElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const [internalQuery, setInternalQuery] = useState("");
  const [internalPages, setInternalPages] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset internal search/subpage stack cleanly when reopening
  const prevOpenRef = useRef(open);
  useEffect(() => {
    if (open && !prevOpenRef.current) {
      if (rootProps.query === undefined) setInternalQuery("");
      if (rootProps.pages === undefined) setInternalPages([]);
    }
    prevOpenRef.current = open;
  }, [open, rootProps.pages, rootProps.query]);

  // Global keyboard shortcut (default ⌘K / Ctrl+K)
  useEffect(() => {
    if (!shortcut) return;
    const targetKey = shortcut.toLowerCase();

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        e.key.toLowerCase() === targetKey
      ) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [setOpen, shortcut]);

  const closeDialog = useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  // Attach focus trap anchor to the command input inside Dialog
  useEffect(() => {
    if (!open) return;
    const input = dialogRef.current?.querySelector<HTMLInputElement>(
      '[data-slot="command-input"]'
    );
    if (input) {
      focusAnchorRef.current = input;
    }
  }, [open]);

  useFocusTrap(dialogRef, {
    active: open,
    initialFocusRef: focusAnchorRef,
    returnFocus: true,
  });

  useBodyScrollLock(open);

  if (!mounted) return null;

  const isQueryControlled = rootProps.query !== undefined;
  const isPagesControlled = rootProps.pages !== undefined;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="command-backdrop"
          data-slot="command-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
          exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              closeDialog();
            }
          }}
          className={cn(
            "fixed inset-0 z-[var(--ui-z-modal)] flex items-start justify-center px-4 pt-[16vh]",
            "bg-[var(--ui-scrim)] backdrop-blur-[6px]"
          )}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            data-slot="command-dialog"
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -10, scale: 0.97 }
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
                    y: -8,
                    scale: 0.97,
                    transition: UI_TRANSITION.overlayExit,
                  }
            }
            className={cn(
              "ui-overlay-surface w-[calc(100vw-32px)] max-w-[580px] overflow-hidden rounded-[var(--ui-radius-card)]",
              contentClassName,
              className
            )}
          >
            <DialogCloseContext.Provider value={closeDialog}>
              <CommandRoot
                {...rootProps}
                query={isQueryControlled ? rootProps.query : internalQuery}
                onQueryChange={(nextQ) => {
                  if (!isQueryControlled) setInternalQuery(nextQ);
                  rootProps.onQueryChange?.(nextQ);
                }}
                pages={isPagesControlled ? rootProps.pages : internalPages}
                onPagesChange={(nextP) => {
                  if (!isPagesControlled) setInternalPages(nextP);
                  rootProps.onPagesChange?.(nextP);
                }}
              >
                {children}
              </CommandRoot>
            </DialogCloseContext.Provider>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body
  );
}

export function CommandInput({
  placeholder = "Type a command or search...",
  showEscapeKeycap,
  onClear,
  className,
  onChange,
  onKeyDown,
  ref,
  ...rest
}: CommandInputProps) {
  const ctx = useCommand();
  const mergedRef = useMergedRefs(ctx.inputRef, ref);
  const shouldShowEsc = showEscapeKeycap ?? ctx.isDialog;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    const visible = ctx.visibleEnabledValues;

    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        if (visible.length === 0) return;
        const idx = ctx.activeValue ? visible.indexOf(ctx.activeValue) : -1;
        const nextIdx =
          idx === -1
            ? 0
            : ctx.loop
            ? (idx + 1) % visible.length
            : Math.min(idx + 1, visible.length - 1);
        ctx.scrollActiveIntoViewRef.current = true;
        ctx.setActiveValue(visible[nextIdx]);
        return;
      }
      case "ArrowUp": {
        e.preventDefault();
        if (visible.length === 0) return;
        const idx = ctx.activeValue ? visible.indexOf(ctx.activeValue) : -1;
        const nextIdx =
          idx === -1
            ? visible.length - 1
            : ctx.loop
            ? (idx - 1 + visible.length) % visible.length
            : Math.max(idx - 1, 0);
        ctx.scrollActiveIntoViewRef.current = true;
        ctx.setActiveValue(visible[nextIdx]);
        return;
      }
      case "Home": {
        if (visible.length > 0) {
          e.preventDefault();
          ctx.scrollActiveIntoViewRef.current = true;
          ctx.setActiveValue(visible[0]);
        }
        return;
      }
      case "End": {
        if (visible.length > 0) {
          e.preventDefault();
          ctx.scrollActiveIntoViewRef.current = true;
          ctx.setActiveValue(visible[visible.length - 1]);
        }
        return;
      }
      case "Enter": {
        if (ctx.activeValue !== null) {
          e.preventDefault();
          ctx.selectItem(ctx.activeValue);
        }
        return;
      }
      case "Backspace": {
        if (ctx.query === "" && ctx.pages.length > 0) {
          e.preventDefault();
          ctx.popPage();
        }
        return;
      }
      case "Escape": {
        e.preventDefault();
        ctx.triggerEscape();
        return;
      }
    }
  };

  return (
    <div data-slot="command-input-wrap" className="flex flex-col">
      <div className="flex min-h-[52px] items-center gap-2.5 px-4">
        {ctx.pages.length > 0 ? (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Back to previous page"
              data-slot="command-back"
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                ctx.popPage();
                ctx.inputRef.current?.focus({ preventScroll: true });
              }}
              className="flex h-6 w-6 items-center justify-center rounded-[8px] bg-[var(--ui-tile)] ui-bento-surface text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>

            {ctx.pages.map((pageId, idx) => (
              <button
                key={`${pageId}-${idx}`}
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => {
                  ctx.popToIndex(idx);
                  ctx.inputRef.current?.focus({ preventScroll: true });
                }}
                data-slot="command-breadcrumb"
                className="inline-flex h-6 items-center rounded-[8px] bg-[var(--ui-track)] px-2 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] outline-none"
              >
                {ctx.getPageLabel(pageId)}
              </button>
            ))}
          </div>
        ) : (
          <Search
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-[var(--ui-fg-muted)]"
            strokeWidth={1.6}
          />
        )}

        <input
          ref={mergedRef}
          type="text"
          role="combobox"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls={ctx.listboxId}
          aria-activedescendant={
            ctx.activeValue !== null
              ? ctx.getItemId(ctx.activeValue)
              : undefined
          }
          data-slot="command-input"
          value={ctx.query}
          placeholder={placeholder}
          onChange={(e) => {
            onChange?.(e);
            ctx.setQuery(e.target.value);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-8 min-w-0 flex-1 bg-transparent text-[15px] font-normal text-[var(--ui-fg)]",
            "placeholder:text-[var(--ui-fg-muted)] outline-none",
            className
          )}
          {...rest}
        />

        {ctx.query.length > 0 ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear search query"
            data-slot="command-clear"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              ctx.setQuery("");
              onClear?.();
              ctx.inputRef.current?.focus({ preventScroll: true });
            }}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        ) : null}

        {shouldShowEsc ? (
          <button
            type="button"
            tabIndex={-1}
            aria-label={ctx.pages.length > 0 ? "Go back" : "Close command palette"}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => ctx.triggerEscape()}
            className="inline-flex h-5 shrink-0 items-center justify-center rounded-[6px] border border-[var(--ui-hairline-strong)] bg-[var(--ui-track)] px-1.5 font-mono text-[10px] font-medium text-[var(--ui-fg-muted)] transition-colors hover:text-[var(--ui-fg)] outline-none"
          >
            ESC
          </button>
        ) : null}
      </div>

      {/* Fixed 1.5px bottom hairline shimmer track (zero layout shift) */}
      <div
        aria-hidden="true"
        className="relative h-[1.5px] w-full overflow-hidden bg-[var(--ui-hairline)]"
      >
        {ctx.loading ? (
          <motion.span
            initial={{ x: "-100%" }}
            animate={{ x: "260%" }}
            transition={{
              duration: 1.15,
              repeat: Infinity,
              ease: "linear",
            }}
            className={cn(
              "absolute inset-y-0 left-0 w-2/5 rounded-full",
              ctx.variant === "accent"
                ? "bg-[var(--ui-accent)]"
                : "bg-[var(--ui-fg-secondary)]"
            )}
          />
        ) : null}
      </div>
    </div>
  );
}

function renderFilteredListChildren(
  children: React.ReactNode,
  ctx: CommandContextValue
): React.ReactNode {
  const nodes = React.Children.toArray(children);

  // Filter direct non-empty CommandGroup visibility so separators know if neighbors have content
  const isNodeEmptySection = (node: React.ReactNode): boolean => {
    if (!React.isValidElement(node)) return true;
    if (isCommandPageElement(node)) {
      return node.props.id !== ctx.currentPage;
    }
    if (isCommandGroupElement(node)) {
      const items = extractCommandItemsForPage(node.props.children, ctx.currentPage);
      return !items.some((item) => {
        const m = ctx.matchMap.get(item.value);
        return (m?.matched ?? true) || item.forceMount;
      });
    }
    if (isCommandItemElement(node)) {
      const m = ctx.matchMap.get(node.props.value);
      return !(m?.matched ?? true) && !node.props.forceMount;
    }
    if (node.type === CommandEmpty) return ctx.visibleItemCount > 0 || ctx.loading;
    if (isCommandSeparatorElement(node)) return true;
    return false;
  };

  // Also sort adjacent ungrouped CommandItems if any exist directly inside List/Page
  const rendered: React.ReactNode[] = [];
  let ungroupedBatch: Array<{
    node: React.ReactElement<CommandItemProps>;
    score: number;
    idx: number;
  }> = [];

  const hasQuery = ctx.filter && ctx.query.trim().length > 0;

  const flushBatch = () => {
    if (ungroupedBatch.length === 0) return;
    if (hasQuery) {
      ungroupedBatch.sort((a, b) => b.score - a.score || a.idx - b.idx);
    }
    for (const entry of ungroupedBatch) {
      rendered.push(entry.node);
    }
    ungroupedBatch = [];
  };

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    if (isCommandItemElement(node)) {
      const m = ctx.matchMap.get(node.props.value);
      if ((m?.matched ?? true) || node.props.forceMount) {
        ungroupedBatch.push({
          node,
          score: m?.score ?? 0,
          idx: ungroupedBatch.length,
        });
      }
      continue;
    }

    flushBatch();

    if (isCommandSeparatorElement(node)) {
      if (ctx.query.trim().length > 0) continue;
      const hasPrevContent = nodes
        .slice(0, i)
        .some((n) => !isNodeEmptySection(n));
      const hasNextContent = nodes
        .slice(i + 1)
        .some((n) => !isNodeEmptySection(n));
      if (!hasPrevContent || !hasNextContent) continue;
      rendered.push(node);
      continue;
    }

    rendered.push(node);
  }

  flushBatch();
  return rendered;
}

export function CommandList({
  className,
  children,
  onPointerMove,
  ref,
  ...rest
}: CommandListProps) {
  const ctx = useCommand();
  const mergedRef = useMergedRefs(ctx.listRef, ref);
  const shouldReduceMotion = useReducedMotion();

  const hasPageElements = useMemo(
    () => React.Children.toArray(children).some(isCommandPageElement),
    [children]
  );

  const visiblePageContent = useMemo(() => {
    if (!hasPageElements) {
      return renderFilteredListChildren(children, ctx);
    }

    const nodes = React.Children.toArray(children);
    const matchedPages = nodes.filter(
      (node) => isCommandPageElement(node) && node.props.id === ctx.currentPage
    );
    const nonPageNodes = nodes.filter((node) => !isCommandPageElement(node));

    return (
      <>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={ctx.currentPage}
            initial={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 8 }
            }
            animate={{
              opacity: 1,
              x: 0,
              transition: { duration: 0.14, ease: UI_EASE },
            }}
            exit={
              shouldReduceMotion
                ? { opacity: 0, transition: { duration: 0.1, ease: UI_EASE } }
                : { opacity: 0, x: -8, transition: { duration: 0.1, ease: UI_EASE } }
            }
            className="flex flex-col gap-0.5"
          >
            {matchedPages.map((pageNode) =>
              isCommandPageElement(pageNode)
                ? React.cloneElement(pageNode, {
                    children: renderFilteredListChildren(
                      pageNode.props.children,
                      ctx
                    ),
                  })
                : pageNode
            )}
          </motion.div>
        </AnimatePresence>
        {renderFilteredListChildren(nonPageNodes, ctx)}
      </>
    );
  }, [children, ctx, hasPageElements, shouldReduceMotion]);

  return (
    <div
      ref={mergedRef}
      id={ctx.listboxId}
      role="listbox"
      aria-label="Commands"
      data-slot="command-list"
      onPointerMove={(e) => {
        onPointerMove?.(e);
        ctx.lastPointerRef.current = { x: e.clientX, y: e.clientY };
      }}
      className={cn(
        "max-h-[340px] overflow-y-auto p-2 flex flex-col gap-0.5",
        className
      )}
      {...rest}
    >
      {visiblePageContent}
    </div>
  );
}

export function CommandPage({
  id,
  className,
  children,
  ref,
  ...rest
}: CommandPageProps) {
  const ctx = useCommand();
  if (id !== ctx.currentPage) return null;

  return (
    <div
      ref={ref}
      data-slot="command-page"
      data-page-id={id}
      className={cn("flex flex-col gap-0.5", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CommandGroup({
  heading,
  className,
  children,
  ref,
  ...rest
}: CommandGroupProps) {
  const ctx = useCommand();
  const groupId = useId();

  const childNodes = React.Children.toArray(children);
  const itemNodes: Array<{
    node: React.ReactElement<CommandItemProps>;
    score: number;
    idx: number;
  }> = [];
  const otherNodes: React.ReactNode[] = [];

  for (const child of childNodes) {
    if (isCommandItemElement(child)) {
      const m = ctx.matchMap.get(child.props.value);
      if ((m?.matched ?? true) || child.props.forceMount) {
        itemNodes.push({
          node: child,
          score: m?.score ?? 0,
          idx: itemNodes.length,
        });
      }
    } else {
      otherNodes.push(child);
    }
  }

  if (itemNodes.length === 0) {
    return null;
  }

  if (ctx.filter && ctx.query.trim().length > 0) {
    itemNodes.sort((a, b) => b.score - a.score || a.idx - b.idx);
  }

  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={heading ? groupId : undefined}
      data-slot="command-group"
      className={cn("flex flex-col gap-0.5 py-1", className)}
      {...rest}
    >
      {heading ? (
        <div
          id={groupId}
          data-slot="command-group-heading"
          className="px-3 pb-1 pt-0.5 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)] select-none"
        >
          {heading}
        </div>
      ) : null}
      {itemNodes.map((entry) => entry.node)}
      {otherNodes}
    </div>
  );
}

export function CommandItem({
  value,
  label,
  keywords,
  description,
  meta,
  icon,
  shortcut,
  disabled = false,
  forceMount = false,
  onSelect,
  className,
  children,
  onClick,
  onPointerMove,
  ref,
  ...rest
}: CommandItemProps) {
  const ctx = useCommand();
  const itemRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(itemRef, ref);

  const match = ctx.matchMap.get(value) ?? {
    matched: true,
    score: 0,
    labelIndices: [],
  };
  const resolvedLabel = (label ?? getNodeText(children)).trim() || value;
  const isActive = !disabled && ctx.activeValue === value;

  useEffect(() => {
    if (isActive && ctx.scrollActiveIntoViewRef.current) {
      itemRef.current?.scrollIntoView({ block: "nearest" });
      ctx.scrollActiveIntoViewRef.current = false;
    }
  }, [isActive, ctx.scrollActiveIntoViewRef]);

  if (!match.matched && !forceMount) {
    return null;
  }

  return (
    <CommandItemContext.Provider
      value={{ label: resolvedLabel, indices: match.labelIndices }}
    >
      <div
        ref={mergedRef}
        id={ctx.getItemId(value)}
        role="option"
        aria-selected={isActive}
        aria-disabled={disabled || undefined}
        data-slot="command-item"
        data-value={value}
        data-highlighted={isActive ? "true" : undefined}
        data-disabled={disabled ? "" : undefined}
        onPointerMove={(e) => {
          onPointerMove?.(e);
          if (disabled) return;
          const last = ctx.lastPointerRef.current;
          if (last && last.x === e.clientX && last.y === e.clientY) return;
          ctx.lastPointerRef.current = { x: e.clientX, y: e.clientY };
          ctx.scrollActiveIntoViewRef.current = false;
          ctx.setActiveValue(value);
        }}
        onPointerDown={(e) => e.preventDefault()}
        onClick={(e) => {
          onClick?.(e);
          if (!disabled && !e.defaultPrevented) {
            ctx.selectItem(value, onSelect);
          }
        }}
        className={cn(
          "relative flex cursor-pointer items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-[14px] select-none",
          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          disabled
            ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
            : isActive
            ? ctx.variant === "accent"
              ? "bg-[var(--ui-accent-tint)] text-[var(--ui-fg)]"
              : "bg-[var(--ui-tile)] text-[var(--ui-fg)]"
            : "text-[var(--ui-fg-secondary)] hover:text-[var(--ui-fg)]",
          className
        )}
        {...rest}
      >
        {isActive && ctx.variant === "accent" ? (
          <span
            aria-hidden="true"
            className="absolute bottom-2 left-1 top-2 w-[2.5px] rounded-full bg-[var(--ui-accent)]"
          />
        ) : null}

        <div
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3",
            ctx.variant === "accent" && isActive && "pl-1"
          )}
        >
          {icon ? (
            <span
              aria-hidden="true"
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center transition-colors",
                isActive ? "text-[var(--ui-fg)]" : "text-[var(--ui-fg-muted)]"
              )}
            >
              {icon}
            </span>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate leading-[1.35]">
              {children ?? <CommandHighlight />}
            </span>
            {description ? (
              <span className="truncate text-[12px] text-[var(--ui-fg-muted)]">
                {description}
              </span>
            ) : null}
          </div>
        </div>

        {meta || (shortcut && shortcut.length > 0) ? (
          <div className="flex shrink-0 items-center gap-2">
            {meta ? (
              <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                {meta}
              </span>
            ) : null}
            {shortcut && shortcut.length > 0 ? (
              <CommandShortcut keys={shortcut} />
            ) : null}
          </div>
        ) : null}
      </div>
    </CommandItemContext.Provider>
  );
}

export function CommandHighlight({
  text,
  indices,
  className,
}: CommandHighlightProps) {
  const itemCtx = useContext(CommandItemContext);
  const resolvedText = text ?? itemCtx?.label ?? "";
  const resolvedIndices = indices ?? itemCtx?.indices ?? [];

  if (!resolvedText) return null;

  if (resolvedIndices.length === 0) {
    return <span className={className}>{resolvedText}</span>;
  }

  const indexSet = new Set(resolvedIndices);
  const chars = Array.from(resolvedText);

  return (
    <span className={className}>
      {chars.map((ch, i) =>
        indexSet.has(i) ? (
          <span key={i} className="font-medium text-[var(--ui-fg)]">
            {ch}
          </span>
        ) : (
          <React.Fragment key={i}>{ch}</React.Fragment>
        )
      )}
    </span>
  );
}

export function CommandSeparator({
  className,
  ref,
  ...rest
}: CommandSeparatorProps) {
  return (
    <div
      ref={ref}
      role="separator"
      data-slot="command-separator"
      className={cn("my-1 h-px w-full bg-[var(--ui-hairline)]", className)}
      {...rest}
    />
  );
}

export function CommandEmpty({
  className,
  children,
  ref,
  ...rest
}: CommandEmptyProps) {
  const ctx = useCommand();
  if (ctx.visibleItemCount > 0 || ctx.loading) return null;

  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      data-slot="command-empty"
      className={cn(
        "flex flex-col items-center justify-center px-4 py-8 text-center text-[13px] text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {children ?? "No matching commands."}
    </div>
  );
}

export function CommandFooter({
  showMatchCount = true,
  className,
  children,
  ref,
  ...rest
}: CommandFooterProps) {
  const ctx = useCommand();

  return (
    <div
      ref={ref}
      data-slot="command-footer"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] px-3.5 py-2.5 text-[11px] text-[var(--ui-fg-muted)]",
        className
      )}
      {...rest}
    >
      {children ? (
        children
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <CommandShortcut keys={["↑↓"]} />
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CommandShortcut keys={["↵"]} />
              <span>Select</span>
            </span>
            {ctx.pages.length > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <CommandShortcut keys={["⌫"]} />
                <span>Back</span>
              </span>
            ) : null}
            {ctx.isDialog ? (
              <span className="inline-flex items-center gap-1.5">
                <CommandShortcut keys={["ESC"]} />
                <span>Close</span>
              </span>
            ) : null}
          </div>

          {showMatchCount ? (
            <span className="font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
              {ctx.visibleItemCount}{" "}
              {ctx.visibleItemCount === 1 ? "match" : "matches"}
            </span>
          ) : null}
        </>
      )}
    </div>
  );
}

export function CommandShortcut({
  keys,
  className,
  ref,
  ...rest
}: CommandShortcutProps) {
  return (
    <span
      ref={ref}
      data-slot="command-shortcut"
      className={cn("inline-flex items-center gap-1", className)}
      {...rest}
    >
      {keys.map((keyLabel, idx) => (
        <React.Fragment key={`${keyLabel}-${idx}`}>
          <kbd className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-[6px] border border-[var(--ui-hairline-strong)] bg-[var(--ui-track)] px-1.5 font-mono text-[11px] font-medium leading-none text-[var(--ui-fg-secondary)]">
            {keyLabel}
          </kbd>
        </React.Fragment>
      ))}
    </span>
  );
}

export const Command = {
  Dialog: CommandDialog,
  Root: CommandRoot,
  Input: CommandInput,
  List: CommandList,
  Page: CommandPage,
  Group: CommandGroup,
  Item: CommandItem,
  Highlight: CommandHighlight,
  Separator: CommandSeparator,
  Empty: CommandEmpty,
  Footer: CommandFooter,
  Shortcut: CommandShortcut,
};

export const CommandPalette = Command;
export { ArrowRight as CommandSubpageArrow };
