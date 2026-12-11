"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Download,
  Minus,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { fuzzyMatch } from "@/lib/fuzzy";
import { UI_EASE } from "@/lib/motion";
import { useControllableState } from "@/hooks/use-controllable-state";
import { DropdownMenu } from "./dropdown-menu";

export type DataTableVariant = "default" | "accent";

export interface SortRule {
  id: string;
  desc: boolean;
}

export interface DataTableColumn<T> {
  id: string;
  header: string;
  accessorKey?: keyof T;
  accessorFn?: (row: T) => unknown;
  cell?: (row: T, value: unknown) => React.ReactNode;
  sortable?: boolean;
  sortFn?: (a: T, b: T) => number;
  filterable?: boolean;
  align?: "left" | "center" | "right";
  width?: string | number;
  minWidth?: number;
  pinned?: "left" | "right";
  hideable?: boolean;
  defaultHidden?: boolean;
  numeric?: boolean;
}

export interface DataTableProps<T extends Record<string, unknown>> {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string;
  variant?: DataTableVariant;
  searchable?: boolean;
  searchPlaceholder?: string;
  selectable?: boolean;
  selectedIds?: string[];
  onSelectedIdsChange?: (ids: string[]) => void;
  paginated?: boolean;
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  defaultSort?: SortRule[];
  renderExpandedRow?: (row: T) => React.ReactNode;
  columnToggle?: boolean;
  exportCsv?: boolean;
  csvFilename?: string;
  stickyHeader?: boolean;
  maxHeight?: number | string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarEnd?: React.ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

function getCellRawValue<T extends Record<string, unknown>>(
  row: T,
  col: DataTableColumn<T>
): unknown {
  if (col.accessorFn) return col.accessorFn(row);
  if (col.accessorKey) return row[col.accessorKey];
  return row[col.id];
}

function compareUnknown(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  getRowId,
  variant = "default",
  searchable = true,
  searchPlaceholder = "Filter records...",
  selectable = false,
  selectedIds: selectedProp,
  onSelectedIdsChange,
  paginated = false,
  pageSizeOptions = [5, 10, 25],
  defaultPageSize,
  defaultSort = [],
  renderExpandedRow,
  columnToggle = false,
  exportCsv = false,
  csvFilename = "m-chrome-export.csv",
  stickyHeader = false,
  maxHeight,
  loading = false,
  emptyTitle = "No matching records",
  emptyDescription = "Try clearing filters or adjusting your search query.",
  toolbarEnd,
  onRowClick,
  className,
}: DataTableProps<T>) {
  const shouldReduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [sorts, setSorts] = useState<SortRule[]>(defaultSort);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<number>(
    defaultPageSize ?? pageSizeOptions[0] ?? 10
  );
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [hiddenCols, setHiddenCols] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const col of columns) {
      if (col.defaultHidden) initial[col.id] = true;
    }
    return initial;
  });

  const [selectedIds, setSelectedIds] = useControllableState<string[]>({
    prop: selectedProp,
    defaultProp: [],
    onChange: onSelectedIdsChange,
  });

  const lastAnchorIdRef = useRef<string | null>(null);

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenCols[col.id]),
    [columns, hiddenCols]
  );

  // Fuzzy filter across filterable columns
  const filteredRows = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return data;
    const filterableCols = columns.filter((c) => c.filterable !== false);

    return data.filter((row) =>
      filterableCols.some((col) => {
        const val = getCellRawValue(row, col);
        if (val === null || val === undefined) return false;
        return fuzzyMatch(trimmed, String(val)).matched;
      })
    );
  }, [columns, data, query]);

  // Multi-column sort
  const sortedRows = useMemo(() => {
    if (sorts.length === 0) return filteredRows;
    const colMap = new Map(columns.map((c) => [c.id, c]));
    return [...filteredRows].sort((rowA, rowB) => {
      for (const rule of sorts) {
        const col = colMap.get(rule.id);
        if (!col) continue;
        const cmp = col.sortFn
          ? col.sortFn(rowA, rowB)
          : compareUnknown(getCellRawValue(rowA, col), getCellRawValue(rowB, col));
        if (cmp !== 0) {
          return rule.desc ? -cmp : cmp;
        }
      }
      return 0;
    });
  }, [columns, filteredRows, sorts]);

  // Pagination slice
  const totalPages = paginated
    ? Math.max(1, Math.ceil(sortedRows.length / pageSize))
    : 1;
  const clampedPage = Math.min(page, totalPages - 1);

  const displayedRows = useMemo(() => {
    if (!paginated) return sortedRows;
    const start = clampedPage * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [clampedPage, pageSize, paginated, sortedRows]);

  const handleSortClick = (
    colId: string,
    shiftKey: boolean
  ) => {
    setSorts((prev) => {
      const existingIdx = prev.findIndex((r) => r.id === colId);
      if (shiftKey) {
        if (existingIdx === -1) {
          return [...prev, { id: colId, desc: false }];
        }
        const current = prev[existingIdx];
        if (!current.desc) {
          const next = [...prev];
          next[existingIdx] = { id: colId, desc: true };
          return next;
        }
        return prev.filter((r) => r.id !== colId);
      }

      if (existingIdx === -1) {
        return [{ id: colId, desc: false }];
      }
      const current = prev[existingIdx];
      if (!current.desc) {
        return [{ id: colId, desc: true }];
      }
      return [];
    });
  };

  const displayedIds = useMemo(
    () => displayedRows.map((r) => getRowId(r)),
    [displayedRows, getRowId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedOnPageCount = displayedIds.filter((id) =>
    selectedSet.has(id)
  ).length;
  const allOnPageSelected =
    displayedIds.length > 0 && selectedOnPageCount === displayedIds.length;
  const someOnPageSelected =
    selectedOnPageCount > 0 && selectedOnPageCount < displayedIds.length;

  const toggleAllVisible = () => {
    if (allOnPageSelected) {
      const visibleSet = new Set(displayedIds);
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...displayedIds]))
      );
    }
  };

  const toggleRowSelection = (rowId: string, shiftKey: boolean) => {
    if (shiftKey && lastAnchorIdRef.current) {
      const anchorIdx = displayedIds.indexOf(lastAnchorIdRef.current);
      const targetIdx = displayedIds.indexOf(rowId);
      if (anchorIdx !== -1 && targetIdx !== -1) {
        const [from, to] =
          anchorIdx <= targetIdx
            ? [anchorIdx, targetIdx]
            : [targetIdx, anchorIdx];
        const rangeIds = displayedIds.slice(from, to + 1);
        const shouldSelect = !selectedSet.has(rowId);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const id of rangeIds) {
            if (shouldSelect) next.add(id);
            else next.delete(id);
          }
          return Array.from(next);
        });
        lastAnchorIdRef.current = rowId;
        return;
      }
    }

    lastAnchorIdRef.current = rowId;
    setSelectedIds((prev) =>
      prev.includes(rowId) ? prev.filter((id) => id !== rowId) : [...prev, rowId]
    );
  };

  const handleExportCsv = () => {
    const exportRows =
      selectedIds.length > 0
        ? sortedRows.filter((r) => selectedSet.has(getRowId(r)))
        : sortedRows;

    const headerRow = visibleColumns.map((c) => escapeCsvCell(c.header)).join(",");
    const bodyRows = exportRows.map((row) =>
      visibleColumns
        .map((col) => escapeCsvCell(getCellRawValue(row, col)))
        .join(",")
    );
    const csvContent = [headerRow, ...bodyRows].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", csvFilename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const showToolbar =
    searchable || columnToggle || exportCsv || Boolean(toolbarEnd);

  const extraLeadingCols =
    (selectable ? 1 : 0) + (renderExpandedRow ? 1 : 0);
  const totalColSpan = visibleColumns.length + extraLeadingCols;

  const startRecord = sortedRows.length === 0 ? 0 : clampedPage * pageSize + 1;
  const endRecord = Math.min(
    sortedRows.length,
    (clampedPage + 1) * pageSize
  );

  return (
    <div
      data-slot="data-table-root"
      data-variant={variant}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-[var(--ui-radius-control)] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]",
        className
      )}
    >
      {/* Top Toolbar */}
      {showToolbar ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-hairline)] px-4 py-3">
          {searchable ? (
            <div className="flex h-9 w-full max-w-[280px] items-center gap-2 rounded-[12px] bg-[var(--ui-tile)] px-3 transition-[box-shadow] focus-within:shadow-[0_0_0_2px_var(--ui-focus-ring)]">
              <Search
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-[var(--ui-fg-muted)]"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ui-fg)] placeholder:text-[var(--ui-fg-muted)] outline-none"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  aria-label="Clear table filter"
                  onClick={() => {
                    setQuery("");
                    setPage(0);
                  }}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg)] outline-none"
                >
                  <X className="h-3 w-3" strokeWidth={1.75} />
                </button>
              ) : null}
            </div>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {toolbarEnd}

            {columnToggle ? (
              <DropdownMenu.Root variant={variant}>
                <DropdownMenu.Trigger className="h-9 rounded-[12px] bg-[var(--ui-tile)] px-3 text-[12px] shadow-none">
                  <Columns3 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>Columns</span>
                </DropdownMenu.Trigger>
                <DropdownMenu.Content placement="bottom-end">
                  <DropdownMenu.Label>Visible Columns</DropdownMenu.Label>
                  {columns
                    .filter((c) => c.hideable !== false)
                    .map((col) => (
                      <DropdownMenu.CheckboxItem
                        key={col.id}
                        checked={!hiddenCols[col.id]}
                        onCheckedChange={(checked) =>
                          setHiddenCols((prev) => ({
                            ...prev,
                            [col.id]: !checked,
                          }))
                        }
                      >
                        {col.header}
                      </DropdownMenu.CheckboxItem>
                    ))}
                </DropdownMenu.Content>
              </DropdownMenu.Root>
            ) : null}

            {exportCsv ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-9 items-center gap-1.5 rounded-[12px] bg-[var(--ui-tile)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>
                  {selectedIds.length > 0
                    ? `Export (${selectedIds.length})`
                    : "Export CSV"}
                </span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Contextual Selection Bar */}
      {selectable && selectedIds.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-hairline)] bg-[var(--ui-tile)]/65 px-4 py-2 text-[12px] tabular-nums">
          <span className="font-medium text-[var(--ui-fg)]">
            {selectedIds.length}{" "}
            {selectedIds.length === 1 ? "row selected" : "rows selected"}
          </span>
          <div className="flex items-center gap-2">
            {exportCsv ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="rounded-[8px] bg-[var(--ui-card)] px-2.5 py-1 font-medium text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] outline-none"
              >
                Export Selected
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-[8px] px-2 py-1 font-medium text-[var(--ui-fg-muted)] transition-colors hover:text-[var(--ui-fg)] outline-none"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* Scrollable Table Viewport */}
      <div
        className="w-full overflow-x-auto overflow-y-auto"
        style={maxHeight ? { maxHeight } : undefined}
      >
        <table className="w-full border-collapse text-left">
          <thead
            className={cn(
              stickyHeader &&
                "sticky top-0 z-10 bg-[var(--ui-card)] shadow-[0_1px_0_0_var(--ui-hairline)]"
            )}
          >
            <tr className="border-b border-[var(--ui-hairline)]">
              {selectable ? (
                <th scope="col" className="w-11 px-3 py-3 text-center">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={
                      someOnPageSelected
                        ? "mixed"
                        : allOnPageSelected
                    }
                    aria-label="Select all visible rows"
                    onClick={toggleAllVisible}
                    className={cn(
                      "mx-auto flex h-4 w-4 items-center justify-center rounded-[5px] border transition-colors outline-none",
                      "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                      allOnPageSelected || someOnPageSelected
                        ? variant === "accent"
                          ? "border-[var(--ui-accent-active)] bg-[var(--ui-accent-active)] text-[var(--ui-accent-fg)]"
                          : "border-[var(--ui-cta-bg)] bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)]"
                        : "border-[var(--ui-hairline-strong)] bg-transparent text-transparent"
                    )}
                  >
                    {someOnPageSelected ? (
                      <Minus className="h-3 w-3" strokeWidth={2.2} />
                    ) : (
                      <Check className="h-3 w-3" strokeWidth={2.2} />
                    )}
                  </button>
                </th>
              ) : null}

              {renderExpandedRow ? (
                <th scope="col" className="w-10 px-2 py-3">
                  <span className="sr-only">Expand row</span>
                </th>
              ) : null}

              {visibleColumns.map((col) => {
                const sortIdx = sorts.findIndex((r) => r.id === col.id);
                const sortRule = sortIdx !== -1 ? sorts[sortIdx] : null;
                const align = col.align ?? (col.numeric ? "right" : "left");

                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={
                      sortRule
                        ? sortRule.desc
                          ? "descending"
                          : "ascending"
                        : col.sortable
                        ? "none"
                        : undefined
                    }
                    style={{
                      width: col.width,
                      minWidth: col.minWidth,
                    }}
                    className={cn(
                      "px-3.5 py-3 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)] select-none whitespace-nowrap",
                      align === "right" && "text-right",
                      align === "center" && "text-center",
                      col.pinned === "left" &&
                        "sticky left-0 z-10 bg-[var(--ui-card)]",
                      col.pinned === "right" &&
                        "sticky right-0 z-10 bg-[var(--ui-card)]"
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={(e) => handleSortClick(col.id, e.shiftKey)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-[6px] py-0.5 transition-colors outline-none",
                          "hover:text-[var(--ui-fg)] focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                          sortRule &&
                            (variant === "accent"
                              ? "text-[var(--ui-accent)]"
                              : "text-[var(--ui-fg)]"),
                          align === "right" && "flex-row-reverse"
                        )}
                      >
                        <span>{col.header}</span>
                        <span className="inline-flex items-center gap-0.5 tabular-nums">
                          {sortRule ? (
                            sortRule.desc ? (
                              <ArrowDown className="h-3 w-3" strokeWidth={1.8} />
                            ) : (
                              <ArrowUp className="h-3 w-3" strokeWidth={1.8} />
                            )
                          ) : (
                            <ArrowUpDown
                              className="h-3 w-3 opacity-45"
                              strokeWidth={1.5}
                            />
                          )}
                          {sorts.length > 1 && sortRule ? (
                            <span className="font-mono text-[10px] opacity-80">
                              {sortIdx + 1}
                            </span>
                          ) : null}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--ui-hairline)]">
            {loading ? (
              Array.from({ length: Math.min(6, pageSize) }).map((_, rIdx) => (
                <tr key={`skeleton-${rIdx}`}>
                  {selectable ? (
                    <td className="px-3 py-3.5">
                      <div className="mx-auto h-4 w-4 animate-pulse rounded-[5px] bg-[var(--ui-tile)]" />
                    </td>
                  ) : null}
                  {renderExpandedRow ? (
                    <td className="px-2 py-3.5">
                      <div className="mx-auto h-4 w-4 animate-pulse rounded-[4px] bg-[var(--ui-tile)]" />
                    </td>
                  ) : null}
                  {visibleColumns.map((col, cIdx) => (
                    <td key={col.id} className="px-3.5 py-3.5">
                      <div
                        className={cn(
                          "h-3.5 animate-pulse rounded-[6px] bg-[var(--ui-tile)]",
                          col.numeric ? "ml-auto w-14" : cIdx === 0 ? "w-24" : "w-28"
                        )}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : displayedRows.length === 0 ? (
              <tr>
                <td colSpan={totalColSpan} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[14px] font-medium text-[var(--ui-fg)]">
                      {emptyTitle}
                    </span>
                    <span className="text-[13px] text-[var(--ui-fg-muted)]">
                      {emptyDescription}
                    </span>
                    {query.trim().length > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setPage(0);
                        }}
                        className="mt-2 inline-flex h-8 items-center rounded-[100px] bg-[var(--ui-tile)] px-3.5 text-[12px] font-medium text-[var(--ui-fg)] hover:bg-[var(--ui-tab-active)] outline-none"
                      >
                        Reset search
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ) : (
              displayedRows.map((row) => {
                const rowId = getRowId(row);
                const isSelected = selectedSet.has(rowId);
                const isExpanded = Boolean(expandedMap[rowId]);

                return (
                  <React.Fragment key={rowId}>
                    <tr
                      data-slot="data-table-row"
                      data-selected={isSelected ? "true" : undefined}
                      onClick={() => onRowClick?.(row)}
                      className={cn(
                        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                        isSelected
                          ? variant === "accent"
                            ? "bg-[var(--ui-accent-tint)]"
                            : "bg-[var(--ui-tile)]/75"
                          : "hover:bg-[var(--ui-tile)]/45",
                        onRowClick && "cursor-pointer"
                      )}
                    >
                      {selectable ? (
                        <td
                          className="w-11 px-3 py-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Select row ${rowId}`}
                            onClick={(e) => toggleRowSelection(rowId, e.shiftKey)}
                            className={cn(
                              "mx-auto flex h-4 w-4 items-center justify-center rounded-[5px] border transition-colors outline-none",
                              "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                              isSelected
                                ? variant === "accent"
                                  ? "border-[var(--ui-accent-active)] bg-[var(--ui-accent-active)] text-[var(--ui-accent-fg)]"
                                  : "border-[var(--ui-cta-bg)] bg-[var(--ui-cta-bg)] text-[var(--ui-cta-fg)]"
                                : "border-[var(--ui-hairline-strong)] bg-transparent text-transparent"
                            )}
                          >
                            <Check className="h-3 w-3" strokeWidth={2.2} />
                          </button>
                        </td>
                      ) : null}

                      {renderExpandedRow ? (
                        <td
                          className="w-10 px-2 py-3 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`Toggle details for row ${rowId}`}
                            onClick={() =>
                              setExpandedMap((prev) => ({
                                ...prev,
                                [rowId]: !prev[rowId],
                              }))
                            }
                            className="mx-auto flex h-6 w-6 items-center justify-center rounded-[6px] text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none"
                          >
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                                isExpanded && "rotate-180 text-[var(--ui-fg)]"
                              )}
                              strokeWidth={1.6}
                            />
                          </button>
                        </td>
                      ) : null}

                      {visibleColumns.map((col) => {
                        const rawVal = getCellRawValue(row, col);
                        const align =
                          col.align ?? (col.numeric ? "right" : "left");

                        return (
                          <td
                            key={col.id}
                            className={cn(
                              "px-3.5 py-3 text-[13px] text-[var(--ui-fg-secondary)]",
                              col.numeric && "tabular-nums font-mono",
                              align === "right" && "text-right",
                              align === "center" && "text-center",
                              col.pinned === "left" &&
                                "sticky left-0 bg-[var(--ui-card)] font-medium text-[var(--ui-fg)]",
                              col.pinned === "right" &&
                                "sticky right-0 bg-[var(--ui-card)]"
                            )}
                          >
                            {col.cell
                              ? col.cell(row, rawVal)
                              : rawVal === null || rawVal === undefined
                              ? "—"
                              : String(rawVal)}
                          </td>
                        );
                      })}
                    </tr>

                    {renderExpandedRow && isExpanded ? (
                      <tr className="bg-[var(--ui-tile)]/35">
                        <td colSpan={totalColSpan} className="p-0">
                          <AnimatePresence initial={false}>
                            <motion.div
                              initial={
                                shouldReduceMotion
                                  ? { opacity: 0 }
                                  : { height: 0, opacity: 0 }
                              }
                              animate={
                                shouldReduceMotion
                                  ? { opacity: 1 }
                                  : {
                                      height: "auto",
                                      opacity: 1,
                                      transition: { duration: 0.2, ease: UI_EASE },
                                    }
                              }
                              className="overflow-hidden px-5 py-3.5"
                            >
                              {renderExpandedRow(row)}
                            </motion.div>
                          </AnimatePresence>
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {paginated ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] px-4 py-3 text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
          <span>
            Showing{" "}
            <span className="font-mono text-[var(--ui-fg-secondary)]">
              {startRecord}–{endRecord}
            </span>{" "}
            of{" "}
            <span className="font-mono text-[var(--ui-fg-secondary)]">
              {sortedRows.length}
            </span>
          </span>

          <div className="flex items-center gap-3">
            {pageSizeOptions.length > 1 ? (
              <div className="flex items-center gap-1 rounded-[100px] bg-[var(--ui-tile)] p-[3px]">
                {pageSizeOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setPageSize(opt);
                      setPage(0);
                    }}
                    className={cn(
                      "h-6 rounded-[100px] px-2 font-mono text-[11px] transition-colors outline-none",
                      pageSize === opt
                        ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                        : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={clampedPage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ui-tile)] text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] disabled:opacity-35 disabled:cursor-not-allowed outline-none"
              >
                <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
              <span className="px-1.5 font-mono text-[11px] text-[var(--ui-fg-secondary)]">
                {clampedPage + 1}/{totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={clampedPage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--ui-tile)] text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] disabled:opacity-35 disabled:cursor-not-allowed outline-none"
              >
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
