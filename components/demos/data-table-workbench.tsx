"use client";

import React, { useMemo, useState } from "react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { DataTable, type DataTableColumn } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

interface DeploymentRow extends Record<string, unknown> {
  id: string;
  service: string;
  region: string;
  status: "Healthy" | "Degraded" | "Syncing";
  latencyMs: number;
  rpm: number;
  bundleKb: number;
  commit: string;
  notes: string;
}

const DEPLOYMENT_DATA: DeploymentRow[] = [
  { id: "dep-901", service: "edge-router", region: "fra1", status: "Healthy", latencyMs: 14, rpm: 48200, bundleKb: 18.4, commit: "a91f3c", notes: "Zero cold starts across 12 POP shards." },
  { id: "dep-902", service: "auth-gateway", region: "iad1", status: "Healthy", latencyMs: 19, rpm: 31900, bundleKb: 24.1, commit: "b402de", notes: "JWT key rotation verified without dropped sessions." },
  { id: "dep-903", service: "registry-cdn", region: "lhr1", status: "Healthy", latencyMs: 11, rpm: 64120, bundleKb: 12.8, commit: "c78e11", notes: "Stale-while-revalidate edge hits at 99.4%." },
  { id: "dep-904", service: "search-index", region: "sfo1", status: "Syncing", latencyMs: 42, rpm: 14500, bundleKb: 38.6, commit: "d105aa", notes: "Incremental fuzzy shard rehydration in progress." },
  { id: "dep-905", service: "metrics-ingest", region: "hnd1", status: "Healthy", latencyMs: 28, rpm: 52300, bundleKb: 21.0, commit: "e62b90", notes: "Ring-buffer flush batching tuned to 250ms." },
  { id: "dep-906", service: "billing-worker", region: "iad1", status: "Healthy", latencyMs: 31, rpm: 6840, bundleKb: 29.5, commit: "f03c44", notes: "Idempotent webhook queue nominal." },
  { id: "dep-907", service: "asset-optimizer", region: "fra1", status: "Degraded", latencyMs: 84, rpm: 9200, bundleKb: 46.2, commit: "92a7bc", notes: "High AVIF encode queue on worker pool B." },
  { id: "dep-908", service: "webhook-relay", region: "lhr1", status: "Healthy", latencyMs: 22, rpm: 18400, bundleKb: 16.9, commit: "88f12e", notes: "Retry exponential backoff active." },
  { id: "dep-909", service: "session-store", region: "sfo1", status: "Healthy", latencyMs: 9, rpm: 72100, bundleKb: 14.3, commit: "71d40f", notes: "In-memory quorum sync latency under 2ms." },
  { id: "dep-910", service: "vector-cache", region: "fra1", status: "Healthy", latencyMs: 26, rpm: 24800, bundleKb: 34.7, commit: "65c891", notes: "HNSW cosine index warmed on 32 shards." },
  { id: "dep-911", service: "cron-scheduler", region: "iad1", status: "Healthy", latencyMs: 17, rpm: 4120, bundleKb: 19.8, commit: "54b203", notes: "Distributed lock lease jitter < 4ms." },
  { id: "dep-912", service: "realtime-ws", region: "hnd1", status: "Syncing", latencyMs: 39, rpm: 29600, bundleKb: 27.4, commit: "43a018", notes: "Draining WebSocket connections on node-4." },
  { id: "dep-913", service: "media-proxy", region: "lhr1", status: "Healthy", latencyMs: 24, rpm: 21300, bundleKb: 22.6, commit: "31e77d", notes: "Range request chunk caching enabled." },
  { id: "dep-914", service: "audit-ledger", region: "iad1", status: "Healthy", latencyMs: 33, rpm: 8450, bundleKb: 26.2, commit: "20d55c", notes: "Append-only Merkle digest verified." },
  { id: "dep-915", service: "policy-eval", region: "fra1", status: "Healthy", latencyMs: 12, rpm: 58900, bundleKb: 15.1, commit: "19c44b", notes: "Zero allocation ACL evaluation path." },
  { id: "dep-916", service: "canary-probe", region: "sfo1", status: "Healthy", latencyMs: 16, rpm: 11200, bundleKb: 13.5, commit: "08b33a", notes: "Synthetic regional health probes green." },
];

const STATUS_DOT_MAP: Record<DeploymentRow["status"], string> = {
  Healthy: "bg-[var(--ui-status-positive)]",
  Syncing: "bg-[var(--ui-status-warning)]",
  Degraded: "bg-[var(--ui-status-danger)]",
};

const LEDGER_CODE = `import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

export function EdgeLedgerTable({ rows, columns }: { rows: any[]; columns: DataTableColumn<any>[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      searchable
      selectable
      paginated
      defaultPageSize={5}
      columnToggle
      exportCsv
      stickyHeader
    />
  );
}`;

const COMPACT_METRICS_CODE = `import { DataTable } from "@/components/ui/data-table";

export function CompactLatencyTable({ rows, columns }: { rows: any[]; columns: any[] }) {
  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      searchable={false}
      stickyHeader
      maxHeight={240}
    />
  );
}`;

const ACCENT_SELECT_CODE = `import { DataTable } from "@/components/ui/data-table";

export function AccentSelectableTable({ rows, columns, loading }: { rows: any[]; columns: any[]; loading: boolean }) {
  return (
    <DataTable
      variant="accent"
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      selectable
      loading={loading}
      searchable={false}
    />
  );
}`;

const EMPTY_GUARD_CODE = `import { DataTable } from "@/components/ui/data-table";

export function EmptyStateTable({ columns }: { columns: any[] }) {
  return (
    <DataTable
      data={[]}
      columns={columns}
      getRowId={(r) => r.id}
      emptyTitle="Zero deployments queued"
      emptyDescription="Push a commit or adjust filter predicates to populate records."
    />
  );
}`;

export interface DataTableWorkbenchProps {
  registryItems: RegistryItem[];
}

export function DataTableWorkbench({ registryItems }: DataTableWorkbenchProps) {
  const [selectedLedgerIds, setSelectedLedgerIds] = useState<string[]>([
    "dep-901",
    "dep-903",
  ]);
  const [accentSelectedIds, setAccentSelectedIds] = useState<string[]>([
    "dep-901",
  ]);
  const [accentLoading, setAccentLoading] = useState(false);

  const ledgerColumns = useMemo<DataTableColumn<DeploymentRow>[]>(
    () => [
      {
        id: "id",
        header: "Deployment",
        accessorKey: "id",
        sortable: true,
        pinned: "left",
        hideable: false,
        cell: (row) => (
          <span className="font-mono text-[12px] text-[var(--ui-fg)]">
            {row.id}
          </span>
        ),
      },
      {
        id: "service",
        header: "Service",
        accessorKey: "service",
        sortable: true,
        cell: (row) => (
          <span className="font-medium text-[var(--ui-fg)]">{row.service}</span>
        ),
      },
      {
        id: "region",
        header: "Region",
        accessorKey: "region",
        sortable: true,
        cell: (row) => <span className="font-mono text-[12px]">{row.region}</span>,
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        sortable: true,
        cell: (row) => (
          <span className="inline-flex items-center gap-2 text-[12px] text-[var(--ui-fg-secondary)]">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_MAP[row.status]}`}
            />
            <span>{row.status}</span>
          </span>
        ),
      },
      {
        id: "latencyMs",
        header: "Latency",
        accessorKey: "latencyMs",
        sortable: true,
        numeric: true,
        cell: (row) => <span>{row.latencyMs} ms</span>,
      },
      {
        id: "rpm",
        header: "Req / min",
        accessorKey: "rpm",
        sortable: true,
        numeric: true,
        cell: (row) => <span>{row.rpm.toLocaleString()}</span>,
      },
      {
        id: "bundleKb",
        header: "Bundle",
        accessorKey: "bundleKb",
        sortable: true,
        numeric: true,
        cell: (row) => <span>{row.bundleKb.toFixed(1)} KB</span>,
      },
    ],
    []
  );

  const compactColumns = useMemo<DataTableColumn<DeploymentRow>[]>(
    () => [
      {
        id: "service",
        header: "Service",
        accessorKey: "service",
        pinned: "left",
        sortable: true,
      },
      {
        id: "region",
        header: "POP",
        accessorKey: "region",
        sortable: true,
      },
      {
        id: "latencyMs",
        header: "P95",
        accessorKey: "latencyMs",
        numeric: true,
        sortable: true,
        cell: (r) => `${r.latencyMs} ms`,
      },
    ],
    []
  );

  const accentColumns = useMemo<DataTableColumn<DeploymentRow>[]>(
    () => [
      {
        id: "service",
        header: "Service",
        accessorKey: "service",
        sortable: true,
      },
      {
        id: "status",
        header: "State",
        accessorKey: "status",
        sortable: true,
        cell: (row) => (
          <span className="inline-flex items-center gap-2 text-[12px]">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_MAP[row.status]}`}
            />
            <span>{row.status}</span>
          </span>
        ),
      },
      {
        id: "bundleKb",
        header: "Size",
        accessorKey: "bundleKb",
        numeric: true,
        sortable: true,
        cell: (r) => `${r.bundleKb.toFixed(1)} KB`,
      },
    ],
    []
  );

  return (
    <WorkbenchShell
      activePath="/components/data-table"
      breadcrumb="Data / Data Table"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Data Table
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Generic TypeScript table engine featuring multi-column Shift+Click
            sorting, fuzzy global filtering, Shift-range row selection, expandable
            detail drawers, column visibility, and RFC-4180 CSV export.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Full-Featured Edge Ledger */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Edge Deployment & Registry Ledger"
            description="Full-featured generic ledger with fuzzy search, Shift+Click multi-sort, Shift-range checkboxes, expandable rows, and CSV export."
            code={LEDGER_CODE}
            codeFilename="edge-ledger-table.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <DataTable
                data={DEPLOYMENT_DATA}
                columns={ledgerColumns}
                getRowId={(r) => r.id}
                searchable
                searchPlaceholder="Fuzzy filter deployments..."
                selectable
                selectedIds={selectedLedgerIds}
                onSelectedIdsChange={setSelectedLedgerIds}
                paginated
                defaultPageSize={5}
                pageSizeOptions={[5, 8, 16]}
                columnToggle
                exportCsv
                csvFilename="edge-deployments.csv"
                stickyHeader
                renderExpandedRow={(row) => (
                  <div className="flex flex-wrap items-center justify-between gap-4 text-[12px] text-[var(--ui-fg-secondary)] tabular-nums">
                    <span>
                      Commit:{" "}
                      <span className="font-mono text-[var(--ui-fg)]">
                        {row.commit}
                      </span>{" "}
                      — {row.notes}
                    </span>
                    <span className="font-mono text-[var(--ui-fg-muted)]">
                      {row.rpm.toLocaleString()} req/min · {row.bundleKb.toFixed(1)} KB
                    </span>
                  </div>
                )}
              />
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Compact Readout Table */}
          <ShowcaseCard
            title="Compact Readout Table"
            description="Sticky column header with left-pinned identifier and right-aligned tabular numeric latency readouts."
            code={COMPACT_METRICS_CODE}
            codeFilename="compact-latency-table.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <DataTable
                data={DEPLOYMENT_DATA.slice(0, 8)}
                columns={compactColumns}
                getRowId={(r) => r.id}
                searchable={false}
                stickyHeader
                maxHeight={240}
              />

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                8 services · pinned identifier · tabular-nums
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Selectable Table */}
          <ShowcaseCard
            title="Focal Accent Selectable Table"
            description="Single focal accent table showcasing accent checkbox states, active sort tinting, and zero-shift skeleton rows."
            code={ACCENT_SELECT_CODE}
            codeFilename="accent-selectable-table.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <DataTable
                variant="accent"
                data={DEPLOYMENT_DATA.slice(0, 4)}
                columns={accentColumns}
                getRowId={(r) => r.id}
                selectable
                selectedIds={accentSelectedIds}
                onSelectedIdsChange={setAccentSelectedIds}
                searchable={false}
                loading={accentLoading}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Selected:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {accentSelectedIds.length}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setAccentLoading((v) => !v)}
                  className="inline-flex h-8 items-center rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  {accentLoading ? "Stop Skeleton" : "Simulate Loading"}
                </button>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Empty & Filtered State Guard */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Empty & Filtered State Guard"
            description="Consistent calm empty-state recovery when queries or data sources yield zero matching rows."
            code={EMPTY_GUARD_CODE}
            codeFilename="empty-state-table.tsx"
          >
            <div className="rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <DataTable
                data={[] as DeploymentRow[]}
                columns={compactColumns}
                getRowId={(r) => r.id}
                emptyTitle="Zero deployments queued"
                emptyDescription="Push a commit or adjust filter predicates to populate edge records."
              />
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="data-table" />
      </div>
    </WorkbenchShell>
  );
}
