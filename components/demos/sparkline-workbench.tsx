"use client";

import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { Sparkline } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const RPS_DATA = [
  { value: 1840, label: "08:00" },
  { value: 2120, label: "09:00" },
  { value: 2680, label: "10:00" },
  { value: 2490, label: "11:00" },
  { value: 3140, label: "12:00" },
  { value: 3590, label: "13:00" },
  { value: 3320, label: "14:00" },
  { value: 3980, label: "15:00" },
  { value: 4210, label: "16:00" },
  { value: 4090, label: "17:00" },
  { value: 4460, label: "18:00" },
  { value: 4680, label: "19:00" },
];

const LATENCY_DATA = [
  { value: 24, label: "08:00" },
  { value: 22, label: "09:00" },
  { value: 29, label: "10:00" },
  { value: 18, label: "11:00" },
  { value: 21, label: "12:00" },
  { value: 34, label: "13:00" },
  { value: 27, label: "14:00" },
  { value: 19, label: "15:00" },
  { value: 17, label: "16:00" },
  { value: 20, label: "17:00" },
  { value: 16, label: "18:00" },
  { value: 15, label: "19:00" },
];

const INSTALLS_DATA = [
  { value: 42, label: "Mon" },
  { value: 58, label: "Tue" },
  { value: 51, label: "Wed" },
  { value: 76, label: "Thu" },
  { value: 94, label: "Fri" },
  { value: 68, label: "Sat" },
  { value: 89, label: "Sun" },
  { value: 112, label: "Mon" },
  { value: 124, label: "Tue" },
  { value: 118, label: "Wed" },
];

const SPIKY_DATA = [12, 88, 88, 18, 92, 14, 14, 76, 32, 95, 22, 64];

const LEDGER_SERIES = [
  { name: "edge-router", value: "14 ms", delta: "-12.5%", data: [22, 20, 19, 17, 16, 15, 14, 14] },
  { name: "registry-cdn", value: "11 ms", delta: "-18.2%", data: [19, 17, 15, 14, 13, 12, 12, 11] },
  { name: "auth-gateway", value: "19 ms", delta: "+4.1%", data: [16, 17, 18, 17, 19, 20, 19, 19] },
  { name: "vector-cache", value: "26 ms", delta: "-6.4%", data: [31, 30, 29, 28, 28, 27, 27, 26] },
];

const KPI_ROW_CODE = `import { useState } from "react";
import { Sparkline } from "@/components/ui/sparkline";

export function ScrubbableKpiCard({ data }: { data: { value: number; label: string }[] }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const current = data[activeIdx ?? data.length - 1];

  return (
    <div className="rounded-[16px] bg-[var(--ui-card)] p-4">
      <div className="text-[24px] font-medium tabular-nums">{current.value.toLocaleString()}</div>
      <Sparkline
        data={data}
        type="area"
        curve="smooth"
        onActiveIndexChange={setActiveIdx}
        formatValue={(v) => \`\${v.toLocaleString()} req/s\`}
      />
    </div>
  );
}`;

const CURVE_COMPARE_CODE = `import { Sparkline } from "@/components/ui/sparkline";

export function CurveComparison({ data }: { data: number[] }) {
  return (
    <div className="flex flex-col gap-4">
      <Sparkline data={data} type="line" curve="smooth" showMinMaxDots />
      <Sparkline data={data} type="line" curve="linear" showMinMaxDots />
    </div>
  );
}`;

const ACCENT_THROUGHPUT_CODE = `import { Sparkline } from "@/components/ui/sparkline";

export function AccentThroughputSparkline({ series }: { series: number[] }) {
  return (
    <Sparkline
      data={series}
      type="area"
      variant="accent"
      height={88}
      referenceLine="mean"
      formatValue={(v) => \`\${v} MB/s\`}
    />
  );
}`;

const TABLE_SPARKLINE_CODE = `import { Sparkline } from "@/components/ui/sparkline";

export function MicroTableSparkline({ values }: { values: number[] }) {
  return <Sparkline data={values} type="line" height={32} showTooltip={false} />;
}`;

export interface SparklineWorkbenchProps {
  registryItems: RegistryItem[];
}

export function SparklineWorkbench({ registryItems }: SparklineWorkbenchProps) {
  // Card 1: Interactive KPI Scrubbing
  const [rpsIdx, setRpsIdx] = useState<number | null>(null);
  const [latIdx, setLatIdx] = useState<number | null>(null);
  const [instIdx, setInstIdx] = useState<number | null>(null);

  const activeRps = RPS_DATA[rpsIdx ?? RPS_DATA.length - 1];
  const activeLat = LATENCY_DATA[latIdx ?? LATENCY_DATA.length - 1];
  const activeInst = INSTALLS_DATA[instIdx ?? INSTALLS_DATA.length - 1];

  // Card 3: Focal Accent Series
  const [accentSeries, setAccentSeries] = useState<number[]>([
    240, 310, 295, 380, 420, 390, 470, 515, 488, 560, 610, 594,
  ]);

  const randomizeAccentSeries = () => {
    setAccentSeries((prev) =>
      prev.map((_, idx) =>
        Math.round(240 + Math.sin(idx * 0.7 + Date.now() * 0.01) * 140 + ((idx * 37 + Date.now()) % 180))
      )
    );
  };

  return (
    <WorkbenchShell
      activePath="/components/sparkline-chart"
      breadcrumb="Data / Sparkline Chart"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Sparkline Chart
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Zero-dependency SVG micro-visualizations built with Fritsch–Carlson
            monotone Hermite splines (zero overshoot), responsive{" "}
            <code className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
              ResizeObserver
            </code>{" "}
            aspect preservation, and pointer + keyboard scrub crosshairs.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Interactive KPI Telemetry Row */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Interactive KPI Telemetry Row"
            description="Scrub horizontally across any area, line, or bar series (or focus with ArrowLeft/ArrowRight) to inspect live points."
            code={KPI_ROW_CODE}
            codeFilename="scrubbable-kpi-card.tsx"
          >
            <div className="grid grid-cols-1 gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)] md:grid-cols-3">
              {/* KPI 1: Area */}
              <div className="flex flex-col gap-3 rounded-[16px] bg-[var(--ui-card)] p-4 shadow-[var(--ui-input-shadow)]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium text-[var(--ui-fg-muted)]">
                    Requests / sec
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
                    {activeRps.label}
                  </span>
                </div>
                <div className="mb-1 text-[24px] font-medium leading-none tracking-[0.06px] text-[var(--ui-fg)] tabular-nums">
                  {activeRps.value.toLocaleString()}
                </div>
                <Sparkline
                  data={RPS_DATA}
                  type="area"
                  curve="smooth"
                  variant="accent"
                  height={56}
                  onActiveIndexChange={setRpsIdx}
                  formatValue={(v) => `${v.toLocaleString()} req/s`}
                  ariaLabel="Requests per second sparkline"
                />
              </div>

              {/* KPI 2: Line + Mean Reference */}
              <div className="flex flex-col gap-3 rounded-[16px] bg-[var(--ui-card)] p-4 shadow-[var(--ui-input-shadow)]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium text-[var(--ui-fg-muted)]">
                    P99 Latency
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
                    {activeLat.label}
                  </span>
                </div>
                <div className="mb-1 text-[24px] font-medium leading-none tracking-[0.06px] text-[var(--ui-fg)] tabular-nums">
                  {activeLat.value} ms
                </div>
                <Sparkline
                  data={LATENCY_DATA}
                  type="line"
                  curve="linear"
                  height={56}
                  referenceLine="mean"
                  onActiveIndexChange={setLatIdx}
                  formatValue={(v) => `${v} ms`}
                  ariaLabel="P99 latency sparkline"
                />
              </div>

              {/* KPI 3: Bar */}
              <div className="flex flex-col gap-3 rounded-[16px] bg-[var(--ui-card)] p-4 shadow-[var(--ui-input-shadow)]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium text-[var(--ui-fg-muted)]">
                    Daily Installs
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
                    {activeInst.label}
                  </span>
                </div>
                <div className="mb-1 text-[24px] font-medium leading-none tracking-[0.06px] text-[var(--ui-fg)] tabular-nums">
                  {activeInst.value}
                </div>
                <Sparkline
                  data={INSTALLS_DATA}
                  type="bar"
                  height={56}
                  onActiveIndexChange={setInstIdx}
                  formatValue={(v) => `${v} adds`}
                  ariaLabel="Daily CLI installs bar sparkline"
                />
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Monotone Smooth vs Linear Comparison */}
          <ShowcaseCard
            title="Monotone Smooth vs. Linear"
            description="Fritsch–Carlson Hermite tangents preserve flat plateaus cleanly without cubic overshoot beyond min/max peaks."
            code={CURVE_COMPARE_CODE}
            codeFilename="curve-comparison.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5 rounded-[14px] bg-[var(--ui-card)] p-3.5 shadow-[var(--ui-input-shadow)]">
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)]">
                    curve=&quot;smooth&quot; (zero overshoot)
                  </span>
                  <Sparkline
                    data={SPIKY_DATA}
                    type="line"
                    curve="smooth"
                    height={52}
                    showMinMaxDots
                  />
                </div>

                <div className="flex flex-col gap-1.5 rounded-[14px] bg-[var(--ui-card)] p-3.5 shadow-[var(--ui-input-shadow)]">
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)]">
                    curve=&quot;linear&quot;
                  </span>
                  <Sparkline
                    data={SPIKY_DATA}
                    type="line"
                    curve="linear"
                    height={52}
                    showMinMaxDots
                  />
                </div>
              </div>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                Range: 12 – 95 · showMinMaxDots enabled
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Throughput Curve */}
          <ShowcaseCard
            title="Focal Accent Throughput"
            description="Single focal accent area curve featuring clamped floating crosshair tooltip and mean reference line."
            code={ACCENT_THROUGHPUT_CODE}
            codeFilename="accent-throughput-sparkline.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center rounded-[14px] bg-[var(--ui-card)] p-4 shadow-[var(--ui-input-shadow)]">
                <Sparkline
                  data={accentSeries}
                  type="area"
                  curve="smooth"
                  variant="accent"
                  height={96}
                  referenceLine="mean"
                  formatValue={(v) => `${v} MB/s`}
                  ariaLabel="Focal accent throughput sparkline"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Latest:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {accentSeries[accentSeries.length - 1]} MB/s
                  </span>
                </span>
                <button
                  type="button"
                  onClick={randomizeAccentSeries}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Randomize series</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Inline Table-Density Micro-Sparklines */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Inline Table-Density Ledger"
            description="Compact 32px-tall micro-charts aligned cleanly inside tabular service rows."
            code={TABLE_SPARKLINE_CODE}
            codeFilename="micro-table-sparkline.tsx"
          >
            <div className="overflow-hidden rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="divide-y divide-[var(--ui-hairline)] rounded-[14px] bg-[var(--ui-card)] px-4 shadow-[var(--ui-input-shadow)]">
                {LEDGER_SERIES.map((row) => (
                  <div
                    key={row.name}
                    className="grid grid-cols-[1.2fr_1.4fr_0.7fr_0.7fr] items-center gap-4 py-3 tabular-nums"
                  >
                    <span className="font-mono text-[13px] font-medium text-[var(--ui-fg)]">
                      {row.name}
                    </span>
                    <Sparkline
                      data={row.data}
                      type="line"
                      curve="smooth"
                      height={32}
                      strokeWidth={1.5}
                      showEndDot={false}
                      showTooltip
                      formatValue={(v) => `${v} ms`}
                    />
                    <span className="text-right font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                      {row.value}
                    </span>
                    <span
                      className={
                        row.delta.startsWith("+")
                          ? "text-right font-mono text-[12px] text-[var(--ui-status-warning)]"
                          : "text-right font-mono text-[12px] text-[var(--ui-status-positive)]"
                      }
                    >
                      {row.delta}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="sparkline" />
      </div>
    </WorkbenchShell>
  );
}
