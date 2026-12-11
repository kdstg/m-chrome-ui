"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useMergedRefs } from "@/hooks/use-merged-refs";

export interface TreeNode {
  id: string;
  label: string;
  icon?: React.ReactNode;
  meta?: string;
  children?: TreeNode[];
  hasChildren?: boolean;
  disabled?: boolean;
}

export type TreeSelectionMode = "single" | "multiple";
export type TreeVariant = "default" | "accent";

export interface TreeViewRootProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  nodes: TreeNode[];
  expandedIds?: string[];
  defaultExpandedIds?: string[];
  onExpandedIdsChange?: (ids: string[]) => void;
  selectedIds?: string[];
  defaultSelectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  selectionMode?: TreeSelectionMode;
  variant?: TreeVariant;
  query?: string;
  onLoadChildren?: (node: TreeNode) => Promise<TreeNode[]>;
  onNodeActivate?: (node: TreeNode) => void;
  onActiveNodeChange?: (nodeId: string | null) => void;
  renderLabel?: (node: TreeNode) => React.ReactNode;
  renderMeta?: (node: TreeNode) => React.ReactNode;
}

interface FlatTreeItem {
  node: TreeNode;
  depth: number;
  parentId: string | null;
  siblingIds: string[];
  setSize: number;
  posInSet: number;
  hasBranchChildren: boolean;
  isExpanded: boolean;
  ancestorIds: string[];
}

function filterTreeNodes(
  nodes: TreeNode[],
  query: string,
  loadedChildren: Record<string, TreeNode[]>
): { nodes: TreeNode[]; autoExpandIds: Set<string> } {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return { nodes, autoExpandIds: new Set() };
  }

  const autoExpandIds = new Set<string>();

  const walk = (list: TreeNode[]): TreeNode[] => {
    const out: TreeNode[] = [];
    for (const n of list) {
      const resolvedChildren = loadedChildren[n.id] ?? n.children;
      const filteredChildren = resolvedChildren ? walk(resolvedChildren) : [];
      const selfMatches = n.label.toLowerCase().includes(trimmed);

      if (selfMatches || filteredChildren.length > 0) {
        if (filteredChildren.length > 0) {
          autoExpandIds.add(n.id);
        }
        out.push({
          ...n,
          children:
            filteredChildren.length > 0 ? filteredChildren : resolvedChildren,
        });
      }
    }
    return out;
  };

  return { nodes: walk(nodes), autoExpandIds };
}

export function TreeViewRoot({
  nodes,
  expandedIds: expandedProp,
  defaultExpandedIds = [],
  onExpandedIdsChange,
  selectedIds: selectedProp,
  defaultSelectedIds = [],
  onSelectedIdsChange,
  selectionMode = "single",
  variant = "default",
  query = "",
  onLoadChildren,
  onNodeActivate,
  onActiveNodeChange,
  renderLabel,
  renderMeta,
  className,
  ref,
  ...rest
}: TreeViewRootProps) {
  const baseId = useId();
  const treeRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useMergedRefs(treeRef, ref);

  const [expandedIds, setExpandedIds] = useControllableState<string[]>({
    prop: expandedProp,
    defaultProp: defaultExpandedIds,
    onChange: onExpandedIdsChange,
  });

  const [selectedIds, setSelectedIds] = useControllableState<string[]>({
    prop: selectedProp,
    defaultProp: defaultSelectedIds,
    onChange: onSelectedIdsChange,
  });

  const [loadedChildrenMap, setLoadedChildrenMap] = useState<
    Record<string, TreeNode[]>
  >({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [hoveredBranchId, setHoveredBranchId] = useState<string | null>(null);

  const { nodes: visibleRootNodes, autoExpandIds } = useMemo(
    () => filterTreeNodes(nodes, query, loadedChildrenMap),
    [loadedChildrenMap, nodes, query]
  );

  const effectiveExpandedSet = useMemo(() => {
    const set = new Set(expandedIds);
    for (const id of autoExpandIds) {
      set.add(id);
    }
    return set;
  }, [autoExpandIds, expandedIds]);

  const flatItems = useMemo<FlatTreeItem[]>(() => {
    const flat: FlatTreeItem[] = [];

    const walk = (
      list: TreeNode[],
      depth: number,
      parentId: string | null,
      ancestorIds: string[]
    ) => {
      const siblingIds = list.map((n) => n.id);
      list.forEach((node, idx) => {
        const resolvedChildren = loadedChildrenMap[node.id] ?? node.children;
        const hasBranchChildren = Boolean(
          (resolvedChildren && resolvedChildren.length > 0) || node.hasChildren
        );
        const isExpanded =
          hasBranchChildren && effectiveExpandedSet.has(node.id);

        flat.push({
          node,
          depth,
          parentId,
          siblingIds,
          setSize: list.length,
          posInSet: idx + 1,
          hasBranchChildren,
          isExpanded,
          ancestorIds,
        });

        if (isExpanded && resolvedChildren && resolvedChildren.length > 0) {
          walk(resolvedChildren, depth + 1, node.id, [...ancestorIds, node.id]);
        }
      });
    };

    walk(visibleRootNodes, 1, null, []);
    return flat;
  }, [effectiveExpandedSet, loadedChildrenMap, visibleRootNodes]);

  const firstEnabledId = useMemo(
    () => flatItems.find((item) => !item.node.disabled)?.node.id ?? null,
    [flatItems]
  );

  const [focusedId, setFocusedId] = useState<string | null>(
    selectedIds[0] ?? firstEnabledId
  );

  useEffect(() => {
    if (
      focusedId &&
      flatItems.some((item) => item.node.id === focusedId && !item.node.disabled)
    ) {
      return;
    }
    setFocusedId(firstEnabledId);
  }, [firstEnabledId, flatItems, focusedId]);

  useEffect(() => {
    onActiveNodeChange?.(focusedId);
  }, [focusedId, onActiveNodeChange]);

  const typeaheadBufferRef = useRef("");
  const typeaheadTimerRef = useRef<number | null>(null);
  const itemRefsMap = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    return () => {
      if (typeaheadTimerRef.current !== null) {
        window.clearTimeout(typeaheadTimerRef.current);
      }
    };
  }, []);

  const focusNodeById = useCallback((id: string) => {
    setFocusedId(id);
    window.requestAnimationFrame(() => {
      const el = itemRefsMap.current.get(id);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "nearest" });
    });
  }, []);

  const toggleExpand = useCallback(
    async (item: FlatTreeItem, forceExpand?: boolean) => {
      const { node, isExpanded, hasBranchChildren } = item;
      if (!hasBranchChildren || node.disabled) return;

      const shouldExpand = forceExpand ?? !isExpanded;
      if (!shouldExpand) {
        setExpandedIds((prev) => prev.filter((id) => id !== node.id));
        return;
      }

      const existingChildren = loadedChildrenMap[node.id] ?? node.children;
      if (
        (!existingChildren || existingChildren.length === 0) &&
        node.hasChildren &&
        onLoadChildren
      ) {
        if (loadingIds[node.id]) return;
        setLoadingIds((prev) => ({ ...prev, [node.id]: true }));
        try {
          const loaded = await onLoadChildren(node);
          setLoadedChildrenMap((prev) => ({ ...prev, [node.id]: loaded }));
          setExpandedIds((prev) =>
            prev.includes(node.id) ? prev : [...prev, node.id]
          );
        } finally {
          setLoadingIds((prev) => ({ ...prev, [node.id]: false }));
        }
        return;
      }

      setExpandedIds((prev) =>
        prev.includes(node.id) ? prev : [...prev, node.id]
      );
    },
    [loadedChildrenMap, loadingIds, onLoadChildren, setExpandedIds]
  );

  const selectNode = useCallback(
    (node: TreeNode) => {
      if (node.disabled) return;
      if (selectionMode === "multiple") {
        setSelectedIds((prev) =>
          prev.includes(node.id)
            ? prev.filter((id) => id !== node.id)
            : [...prev, node.id]
        );
      } else {
        setSelectedIds([node.id]);
      }
      onNodeActivate?.(node);
    },
    [onNodeActivate, selectionMode, setSelectedIds]
  );

  const handleRowKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    item: FlatTreeItem,
    index: number
  ) => {
    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        for (let i = index + 1; i < flatItems.length; i++) {
          if (!flatItems[i].node.disabled) {
            focusNodeById(flatItems[i].node.id);
            return;
          }
        }
        return;
      }
      case "ArrowUp": {
        e.preventDefault();
        for (let i = index - 1; i >= 0; i--) {
          if (!flatItems[i].node.disabled) {
            focusNodeById(flatItems[i].node.id);
            return;
          }
        }
        return;
      }
      case "ArrowRight": {
        e.preventDefault();
        if (!item.hasBranchChildren) return;
        if (!item.isExpanded) {
          void toggleExpand(item, true);
        } else {
          const firstChild = flatItems[index + 1];
          if (
            firstChild &&
            firstChild.parentId === item.node.id &&
            !firstChild.node.disabled
          ) {
            focusNodeById(firstChild.node.id);
          }
        }
        return;
      }
      case "ArrowLeft": {
        e.preventDefault();
        if (item.hasBranchChildren && item.isExpanded) {
          void toggleExpand(item, false);
        } else if (item.parentId) {
          focusNodeById(item.parentId);
        }
        return;
      }
      case "Home": {
        e.preventDefault();
        if (firstEnabledId) focusNodeById(firstEnabledId);
        return;
      }
      case "End": {
        e.preventDefault();
        for (let i = flatItems.length - 1; i >= 0; i--) {
          if (!flatItems[i].node.disabled) {
            focusNodeById(flatItems[i].node.id);
            return;
          }
        }
        return;
      }
      case "*": {
        e.preventDefault();
        const siblingBranches = flatItems
          .filter(
            (candidate) =>
              candidate.parentId === item.parentId &&
              candidate.hasBranchChildren &&
              !candidate.node.disabled
          )
          .map((c) => c.node.id);
        if (siblingBranches.length > 0) {
          setExpandedIds((prev) =>
            Array.from(new Set([...prev, ...siblingBranches]))
          );
        }
        return;
      }
      case "Enter":
      case " ": {
        e.preventDefault();
        selectNode(item.node);
        return;
      }
      default: {
        if (
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          e.key !== " "
        ) {
          if (typeaheadTimerRef.current !== null) {
            window.clearTimeout(typeaheadTimerRef.current);
          }
          typeaheadBufferRef.current += e.key.toLowerCase();
          typeaheadTimerRef.current = window.setTimeout(() => {
            typeaheadBufferRef.current = "";
          }, 500);

          const prefix = typeaheadBufferRef.current;
          for (let offset = 1; offset <= flatItems.length; offset++) {
            const candidate = flatItems[(index + offset) % flatItems.length];
            if (
              !candidate.node.disabled &&
              candidate.node.label.toLowerCase().startsWith(prefix)
            ) {
              e.preventDefault();
              focusNodeById(candidate.node.id);
              return;
            }
          }
        }
      }
    }
  };

  return (
    <div
      ref={mergedRef}
      role="tree"
      aria-multiselectable={selectionMode === "multiple" || undefined}
      data-slot="tree-view-root"
      data-variant={variant}
      onMouseLeave={() => setHoveredBranchId(null)}
      className={cn(
        "flex w-full flex-col gap-0.5 rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] p-2 shadow-[var(--ui-input-shadow)]",
        className
      )}
      {...rest}
    >
      {flatItems.length === 0 ? (
        <div className="px-3 py-6 text-center text-[13px] text-[var(--ui-fg-muted)]">
          No matching nodes.
        </div>
      ) : (
        flatItems.map((item, idx) => {
          const { node, depth, hasBranchChildren, isExpanded, ancestorIds } =
            item;
          const isSelected = selectedIds.includes(node.id);
          const isFocused = focusedId === node.id;
          const isLoading = Boolean(loadingIds[node.id]);

          return (
            <div
              key={node.id}
              ref={(el) => {
                if (el) itemRefsMap.current.set(node.id, el);
                else itemRefsMap.current.delete(node.id);
              }}
              id={`${baseId}-node-${node.id}`}
              role="treeitem"
              tabIndex={isFocused && !node.disabled ? 0 : -1}
              aria-level={depth}
              aria-setsize={item.setSize}
              aria-posinset={item.posInSet}
              aria-expanded={hasBranchChildren ? isExpanded : undefined}
              aria-selected={isSelected}
              aria-disabled={node.disabled || undefined}
              data-slot="tree-view-item"
              data-selected={isSelected ? "true" : undefined}
              data-expanded={isExpanded ? "true" : undefined}
              onMouseEnter={() =>
                setHoveredBranchId(
                  hasBranchChildren ? node.id : item.parentId ?? null
                )
              }
              onFocus={() => setFocusedId(node.id)}
              onClick={() => {
                if (node.disabled) return;
                setFocusedId(node.id);
                selectNode(node);
                if (hasBranchChildren) {
                  void toggleExpand(item);
                }
              }}
              onKeyDown={(e) => handleRowKeyDown(e, item, idx)}
              className={cn(
                "relative flex h-9 cursor-pointer items-center gap-2 rounded-[10px] pr-3 text-[13px] outline-none select-none",
                "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                "focus-visible:shadow-[inset_0_0_0_2px_var(--ui-focus-ring)]",
                node.disabled
                  ? "opacity-40 cursor-not-allowed text-[var(--ui-fg-disabled)]"
                  : isSelected
                  ? variant === "accent"
                    ? "bg-[var(--ui-accent-tint)] font-medium text-[var(--ui-fg)]"
                    : "bg-[var(--ui-tile)] font-medium text-[var(--ui-fg)]"
                  : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)]/55 hover:text-[var(--ui-fg)]"
              )}
              style={{ paddingLeft: `${8 + (depth - 1) * 18}px` }}
            >
              {/* Architectural Vertical Indent Guides */}
              {Array.from({ length: depth - 1 }).map((_, guideIdx) => {
                const guideOwnerId = ancestorIds[guideIdx];
                const isSubtreeHovered =
                  hoveredBranchId !== null &&
                  (guideOwnerId === hoveredBranchId ||
                    ancestorIds.includes(hoveredBranchId));
                return (
                  <span
                    key={guideIdx}
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute bottom-0 top-0 w-px transition-colors duration-[var(--ui-dur-fast)]",
                      isSubtreeHovered
                        ? "bg-[var(--ui-hairline-strong)]"
                        : "bg-[var(--ui-hairline)]"
                    )}
                    style={{ left: `${15 + guideIdx * 18}px` }}
                  />
                );
              })}

              {variant === "accent" && isSelected ? (
                <span
                  aria-hidden="true"
                  className="absolute bottom-1.5 left-1 top-1.5 w-[2.5px] rounded-full bg-[var(--ui-accent)]"
                />
              ) : null}

              {/* Fixed-width disclosure slot (zero layout shift on async spinner) */}
              <button
                type="button"
                tabIndex={-1}
                aria-hidden={!hasBranchChildren}
                disabled={!hasBranchChildren || node.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasBranchChildren) {
                    setFocusedId(node.id);
                    void toggleExpand(item);
                  }
                }}
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] text-[var(--ui-fg-muted)] outline-none",
                  !hasBranchChildren && "pointer-events-none opacity-0"
                )}
              >
                {isLoading ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-[var(--ui-fg-secondary)]"
                    strokeWidth={1.6}
                  />
                ) : (
                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                      isExpanded && "rotate-90 text-[var(--ui-fg)]"
                    )}
                    strokeWidth={1.6}
                  />
                )}
              </button>

              {node.icon ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center",
                    isSelected ? "text-[var(--ui-fg)]" : "text-[var(--ui-fg-muted)]"
                  )}
                >
                  {node.icon}
                </span>
              ) : null}

              <span className="min-w-0 flex-1 truncate">
                {renderLabel ? renderLabel(node) : node.label}
              </span>

              {renderMeta ? (
                renderMeta(node)
              ) : node.meta ? (
                <span className="shrink-0 font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
                  {node.meta}
                </span>
              ) : null}
            </div>
          );
        })
      )}
    </div>
  );
}

export const TreeView = {
  Root: TreeViewRoot,
};
