"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { SplitPane } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const IDE_SPLIT_CODE = `import { useState } from "react";
import { SplitPane } from "@/components/ui/split-pane";

export function IdeWorkbenchSplit() {
  const [outerSizes, setOuterSizes] = useState([24, 52, 24]);

  return (
    <div className="h-[320px] rounded-[16px] bg-[var(--ui-card)]">
      <SplitPane.Root orientation="horizontal" sizes={outerSizes} onSizesChange={setOuterSizes}>
        <SplitPane.Panel minSize={15} collapsible>Explorer</SplitPane.Panel>
        <SplitPane.Handle />
        <SplitPane.Panel minSize={30}>
          <SplitPane.Root orientation="vertical" defaultSizes={[66, 34]}>
            <SplitPane.Panel minSize={25}>Editor</SplitPane.Panel>
            <SplitPane.Handle />
            <SplitPane.Panel minSize={20} collapsible>Terminal</SplitPane.Panel>
          </SplitPane.Root>
        </SplitPane.Panel>
        <SplitPane.Handle />
        <SplitPane.Panel minSize={15} collapsible>Inspector</SplitPane.Panel>
      </SplitPane.Root>
    </div>
  );
}`;

const VERTICAL_SPLIT_CODE = `import { SplitPane } from "@/components/ui/split-pane";

export function VerticalStackedSplit() {
  return (
    <div className="h-[240px] rounded-[16px] bg-[var(--ui-card)]">
      <SplitPane.Root orientation="vertical" defaultSizes={[60, 40]}>
        <SplitPane.Panel minSize={20}>Preview Canvas</SplitPane.Panel>
        <SplitPane.Handle />
        <SplitPane.Panel minSize={20}>Runtime Console</SplitPane.Panel>
      </SplitPane.Root>
    </div>
  );
}`;

const ACCENT_COLLAPSE_CODE = `import { SplitPane } from "@/components/ui/split-pane";

export function AccentCollapsibleSplit() {
  return (
    <div className="h-[240px] rounded-[16px] bg-[var(--ui-card)]">
      <SplitPane.Root variant="accent" defaultSizes={[34, 66]}>
        <SplitPane.Panel minSize={18} collapsible>Sidebar</SplitPane.Panel>
        <SplitPane.Handle />
        <SplitPane.Panel minSize={35}>Primary Viewport</SplitPane.Panel>
      </SplitPane.Root>
    </div>
  );
}`;

const PERSISTENT_SPLIT_CODE = `import { SplitPane } from "@/components/ui/split-pane";

export function PersistentSplitLayout() {
  return (
    <div className="h-[180px] rounded-[16px] bg-[var(--ui-card)]">
      <SplitPane.Root storageKey="mchrome-demo-split" defaultSizes={[42, 58]}>
        <SplitPane.Panel minSize={20}>Schema Source</SplitPane.Panel>
        <SplitPane.Handle />
        <SplitPane.Panel minSize={20}>Live Output</SplitPane.Panel>
      </SplitPane.Root>
    </div>
  );
}`;

export interface SplitPaneWorkbenchProps {
  registryItems: RegistryItem[];
}

export function SplitPaneWorkbench({ registryItems }: SplitPaneWorkbenchProps) {
  // Card 1: IDE 3-Pane Nested
  const [ideSizes, setIdeSizes] = useState<number[]>([24, 52, 24]);
  const [vertSizes, setVertSizes] = useState<number[]>([65, 35]);

  // Card 3: Accent Collapsible
  const [accentCollapsed, setAccentCollapsed] = useState(false);

  // Card 4: Persistent Layout
  const [persistSizes, setPersistSizes] = useState<number[]>([42, 58]);

  const resetPersistentLayout = () => {
    try {
      window.localStorage.removeItem("mchrome-demo-split");
    } catch {
      // ignore
    }
    setPersistSizes([42, 58]);
  };

  return (
    <WorkbenchShell
      activePath="/components/split-pane"
      breadcrumb="Data / Split Pane"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Split Pane
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Nested horizontal and vertical multi-panel layout engine with pointer
            drag tracking, snap-to-collapse detents, double-click ratio reset,
            and WAI-ARIA separator keyboard control.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): IDE 3-Pane Nested Layout */}
          <ShowcaseCard
            className="md:col-span-2"
            title="IDE 3-Pane Nested Workspace"
            description="Horizontal Explorer | Editor/Terminal | Inspector workspace. Drag seams past half min-width to snap shut, or double-click any handle to reset."
            code={IDE_SPLIT_CODE}
            codeFilename="ide-workbench-split.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="h-[300px] overflow-hidden rounded-[16px] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]">
                <SplitPane.Root
                  orientation="horizontal"
                  sizes={ideSizes}
                  onSizesChange={setIdeSizes}
                >
                  <SplitPane.Panel minSize={15} collapsible>
                    <div className="flex h-full flex-col gap-2 p-4">
                      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                        Explorer
                      </span>
                      <div className="flex flex-col gap-1 font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                        <span>split-pane.tsx</span>
                        <span>sparkline.tsx</span>
                        <span>data-table.tsx</span>
                      </div>
                    </div>
                  </SplitPane.Panel>

                  <SplitPane.Handle />

                  <SplitPane.Panel minSize={30}>
                    <SplitPane.Root
                      orientation="vertical"
                      sizes={vertSizes}
                      onSizesChange={setVertSizes}
                    >
                      <SplitPane.Panel minSize={25}>
                        <div className="flex h-full flex-col justify-between p-4">
                          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                            Editor Buffer
                          </span>
                          <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                            export function SplitPane() {"{ ... }"}
                          </span>
                        </div>
                      </SplitPane.Panel>

                      <SplitPane.Handle />

                      <SplitPane.Panel minSize={20} collapsible>
                        <div className="flex h-full flex-col justify-between p-4">
                          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                            Terminal
                          </span>
                          <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                            ready · 18 routes compiled cleanly
                          </span>
                        </div>
                      </SplitPane.Panel>
                    </SplitPane.Root>
                  </SplitPane.Panel>

                  <SplitPane.Handle />

                  <SplitPane.Panel minSize={15} collapsible>
                    <div className="flex h-full flex-col gap-2 p-4">
                      <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                        Inspector
                      </span>
                      <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)] tabular-nums">
                        Width: {Math.round(ideSizes[2] ?? 24)}%
                      </span>
                    </div>
                  </SplitPane.Panel>
                </SplitPane.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Ratios:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {ideSizes.map((s) => `${Math.round(s)}%`).join(" / ")} ·{" "}
                    {vertSizes.map((s) => `${Math.round(s)}%`).join(" ↕ ")}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  Double-click any handle to reset
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Vertical Stacked Split */}
          <ShowcaseCard
            title="Vertical Stacked Split"
            description="Stacked two-pane layout supporting vertical drag resizing and ArrowUp/ArrowDown keyboard adjustments."
            code={VERTICAL_SPLIT_CODE}
            codeFilename="vertical-stacked-split.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="h-[220px] overflow-hidden rounded-[14px] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]">
                <SplitPane.Root orientation="vertical" defaultSizes={[58, 42]}>
                  <SplitPane.Panel minSize={20}>
                    <div className="flex h-full items-center justify-center text-[13px] font-medium text-[var(--ui-fg)]">
                      Preview Canvas
                    </div>
                  </SplitPane.Panel>
                  <SplitPane.Handle />
                  <SplitPane.Panel minSize={20}>
                    <div className="flex h-full items-center justify-center text-[13px] text-[var(--ui-fg-muted)]">
                      Runtime Console
                    </div>
                  </SplitPane.Panel>
                </SplitPane.Root>
              </div>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                orientation=&quot;vertical&quot;
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Collapsible Split */}
          <ShowcaseCard
            title="Focal Accent Collapsible Split"
            description="Single focal accent handle illuminating during drag or focus with snap-to-collapse sidebar ergonomics."
            code={ACCENT_COLLAPSE_CODE}
            codeFilename="accent-collapsible-split.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="h-[220px] overflow-hidden rounded-[14px] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]">
                <SplitPane.Root variant="accent" defaultSizes={[34, 66]}>
                  <SplitPane.Panel
                    minSize={18}
                    collapsible
                    onCollapseChange={setAccentCollapsed}
                  >
                    <div className="flex h-full flex-col justify-between p-4">
                      <span className="text-[12px] font-medium text-[var(--ui-fg)]">
                        Sidebar
                      </span>
                      <span className="font-mono text-[11px] text-[var(--ui-fg-muted)]">
                        Drag left to snap
                      </span>
                    </div>
                  </SplitPane.Panel>
                  <SplitPane.Handle />
                  <SplitPane.Panel minSize={35}>
                    <div className="flex h-full items-center justify-center p-4 text-[13px] text-[var(--ui-fg-secondary)]">
                      Primary Viewport
                    </div>
                  </SplitPane.Panel>
                </SplitPane.Root>
              </div>

              <div className="flex items-center justify-between text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Sidebar state:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {accentCollapsed ? "Collapsed (0%)" : "Expanded"}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  variant=&quot;accent&quot;
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Persistent Layout + Keyboard Guide */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Persistent Layout & Keyboard Resize"
            description="Client-safe localStorage persistence preserves pane ratios across page reloads alongside full separator keyboard bindings."
            code={PERSISTENT_SPLIT_CODE}
            codeFilename="persistent-split-layout.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="h-[164px] overflow-hidden rounded-[14px] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)]">
                <SplitPane.Root
                  storageKey="mchrome-demo-split"
                  sizes={persistSizes}
                  onSizesChange={setPersistSizes}
                >
                  <SplitPane.Panel minSize={20}>
                    <div className="flex h-full items-center justify-center font-mono text-[12px] text-[var(--ui-fg)] tabular-nums">
                      Schema · {Math.round(persistSizes[0] ?? 42)}%
                    </div>
                  </SplitPane.Panel>
                  <SplitPane.Handle />
                  <SplitPane.Panel minSize={20}>
                    <div className="flex h-full items-center justify-center font-mono text-[12px] text-[var(--ui-fg-secondary)] tabular-nums">
                      Live Output · {Math.round(persistSizes[1] ?? 58)}%
                    </div>
                  </SplitPane.Panel>
                </SplitPane.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] pt-3.5 text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                <span className="font-mono">
                  ←→ ±2% · ⇧ ±10% · ↵ Collapse · Double-Click Reset
                </span>

                <button
                  type="button"
                  onClick={resetPersistentLayout}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Reset Ratio</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="split-pane" />
      </div>
    </WorkbenchShell>
  );
}
