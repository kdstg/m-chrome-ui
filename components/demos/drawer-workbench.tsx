"use client";

import React, { useState } from "react";
import { Layers, PanelBottom, PanelRight, SlidersHorizontal } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { Drawer, type ResolvedDrawerSide } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const ADAPTIVE_STACK_CODE = `import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";

export function AdaptiveInspectorDrawer() {
  const [open, setOpen] = useState(false);
  const [nestedOpen, setNestedOpen] = useState(false);

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger>Open Inspector Drawer</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Deployment Inspector</Drawer.Title>
          <Drawer.Description>Side panel on desktop, swipeable sheet on mobile.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>
          <Drawer.Root nested open={nestedOpen} onOpenChange={setNestedOpen}>
            <Drawer.Trigger>Open Nested Confirmation</Drawer.Trigger>
            <Drawer.Content>
              <Drawer.Header>
                <Drawer.Title>Confirm Rollback</Drawer.Title>
              </Drawer.Header>
            </Drawer.Content>
          </Drawer.Root>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}`;

const SNAP_SHEET_CODE = `import { useState } from "react";
import { Drawer } from "@/components/ui/drawer";

export function MultiDetentSheet() {
  const [snap, setSnap] = useState(0.38);

  return (
    <Drawer.Root
      forceSide="bottom"
      snapPoints={[0.38, 0.72, 0.94]}
      activeSnapPoint={snap}
      onSnapPointChange={setSnap}
    >
      <Drawer.Trigger>Open Bottom Sheet</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Handle />
        <Drawer.Header>
          <Drawer.Title>Telemetry Feed</Drawer.Title>
          <Drawer.Description>Drag handle between 38%, 72%, and 94% detents.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body>…</Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}`;

const ACCENT_FILTER_DRAWER_CODE = `import { Drawer } from "@/components/ui/drawer";

export function AccentFilterDrawer() {
  return (
    <Drawer.Root variant="accent">
      <Drawer.Trigger>Open Filter Sheet</Drawer.Trigger>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Filter Deployments</Drawer.Title>
        </Drawer.Header>
        <Drawer.Body>…</Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}`;

const DIRECTIONAL_MATRIX_CODE = `import { useState } from "react";
import { Drawer, type ResolvedDrawerSide } from "@/components/ui/drawer";

export function DirectionalDrawerMatrix() {
  const [side, setSide] = useState<ResolvedDrawerSide>("right");
  const [open, setOpen] = useState(false);

  return (
    <Drawer.Root open={open} onOpenChange={setOpen} side={side}>
      <Drawer.Content>
        <Drawer.Header>
          <Drawer.Title>Docked {side} Panel</Drawer.Title>
        </Drawer.Header>
      </Drawer.Content>
    </Drawer.Root>
  );
}`;

export interface DrawerWorkbenchProps {
  registryItems: RegistryItem[];
}

export function DrawerWorkbench({ registryItems }: DrawerWorkbenchProps) {
  // Card 1: Adaptive + Nested Stack
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [nestedOpen, setNestedOpen] = useState(false);
  const [regionInput, setRegionInput] = useState("fra1 · Frankfurt");

  // Card 2: Multi-Detent Bottom Sheet
  const [snapPoint, setSnapPoint] = useState<number>(0.38);

  // Card 4: Directional Matrix
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [matrixSide, setMatrixSide] = useState<ResolvedDrawerSide>("right");
  const [lastMatrixSide, setLastMatrixSide] =
    useState<ResolvedDrawerSide>("right");

  const openDirectional = (side: ResolvedDrawerSide) => {
    setMatrixSide(side);
    setLastMatrixSide(side);
    setMatrixOpen(true);
  };

  return (
    <WorkbenchShell
      activePath="/components/adaptive-drawer"
      breadcrumb="Overlays / Adaptive Drawer"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Adaptive Drawer
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Responsive edge-docked panel that morphs into a velocity-tracked
            swipeable bottom sheet on narrow viewports with multi-detent snap
            points and nested depth scaling.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Adaptive Inspector & Nested Stack */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Adaptive Inspector & Nested Stack"
            description="Renders as an edge-docked panel on desktop (>=768px) and bottom sheet on mobile, with parent recess scaling when nested."
            code={ADAPTIVE_STACK_CODE}
            codeFilename="adaptive-inspector-drawer.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Drawer.Root
                  open={inspectorOpen}
                  onOpenChange={setInspectorOpen}
                >
                  <Drawer.Trigger>
                    <PanelRight className="h-4 w-4 text-[var(--ui-fg-muted)]" strokeWidth={1.5} />
                    <span>Open Inspector Drawer</span>
                  </Drawer.Trigger>
                  <Drawer.Content>
                    <Drawer.Header>
                      <Drawer.Title>Deployment Inspector</Drawer.Title>
                      <Drawer.Description>
                        Edge cluster configuration and nested rollback confirmation.
                      </Drawer.Description>
                    </Drawer.Header>
                    <Drawer.Body className="flex flex-col gap-5">
                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor="drawer-region-input"
                          className="text-[13px] font-medium text-[var(--ui-fg-secondary)]"
                        >
                          Target Cluster
                        </label>
                        <input
                          id="drawer-region-input"
                          type="text"
                          value={regionInput}
                          onChange={(e) => setRegionInput(e.target.value)}
                          className="h-10 rounded-[12px] bg-[var(--ui-tile)] px-3 text-[13px] text-[var(--ui-fg)] outline-none focus:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                        />
                      </div>

                      <div className="rounded-[16px] bg-[var(--ui-tile)] ui-bento-surface p-4 flex flex-col gap-3">
                        <span className="text-[13px] font-medium text-[var(--ui-fg)]">
                          Nested Confirmation Stack
                        </span>
                        <p className="text-[12px] leading-[1.5] text-[var(--ui-fg-muted)]">
                          Opening a child drawer smoothly scales and insets the
                          parent drawer underneath without layout shift.
                        </p>

                        <Drawer.Root
                          nested
                          open={nestedOpen}
                          onOpenChange={setNestedOpen}
                        >
                          <Drawer.Trigger className="w-fit bg-[var(--ui-card)] text-[13px]">
                            <Layers className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>Open Nested Confirmation</span>
                          </Drawer.Trigger>
                          <Drawer.Content>
                            <Drawer.Header>
                              <Drawer.Title>Confirm Rollback</Drawer.Title>
                              <Drawer.Description>
                                Revert {regionInput} back to previous release v4.0.2?
                              </Drawer.Description>
                            </Drawer.Header>
                            <Drawer.Body className="text-[13px] text-[var(--ui-fg-secondary)]">
                              All active edge workers will drain gracefully within
                              15 seconds before switching traffic routing.
                            </Drawer.Body>
                            <Drawer.Footer>
                              <Drawer.Close>Cancel</Drawer.Close>
                              <button
                                type="button"
                                onClick={() => {
                                  setNestedOpen(false);
                                  setInspectorOpen(false);
                                }}
                                className="inline-flex h-9 items-center rounded-[100px] bg-[var(--ui-cta-bg)] px-4 text-[13px] font-medium text-[var(--ui-cta-fg)] hover:bg-[var(--ui-cta-bg-hover)]"
                              >
                                Confirm Rollback
                              </button>
                            </Drawer.Footer>
                          </Drawer.Content>
                        </Drawer.Root>
                      </div>
                    </Drawer.Body>
                    <Drawer.Footer>
                      <Drawer.Close>Close</Drawer.Close>
                    </Drawer.Footer>
                  </Drawer.Content>
                </Drawer.Root>

                <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                  Target: <span className="text-[var(--ui-fg-secondary)]">{regionInput}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-hairline)] pt-3.5 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>Focus trapped · Escape closes topmost surface</span>
                <span className="font-mono text-[12px]">
                  0px horizontal scrollbar shift
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Multi-Detent Bottom Sheet */}
          <ShowcaseCard
            title="Multi-Detent Bottom Sheet"
            description="Drag the milled grab handle across 38%, 72%, and 94% height snap detents or flick downward to dismiss."
            code={SNAP_SHEET_CODE}
            codeFilename="multi-detent-sheet.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center justify-center py-4">
                <Drawer.Root
                  forceSide="bottom"
                  snapPoints={[0.38, 0.72, 0.94]}
                  activeSnapPoint={snapPoint}
                  onSnapPointChange={setSnapPoint}
                >
                  <Drawer.Trigger>
                    <PanelBottom className="h-4 w-4 text-[var(--ui-fg-muted)]" strokeWidth={1.5} />
                    <span>Open Bottom Sheet</span>
                  </Drawer.Trigger>
                  <Drawer.Content>
                    <Drawer.Handle />
                    <Drawer.Header>
                      <Drawer.Title>Live Telemetry Feed</Drawer.Title>
                      <Drawer.Description>
                        Active snap detent: {Math.round(snapPoint * 100)}% of viewport height.
                      </Drawer.Description>
                    </Drawer.Header>
                    <Drawer.Body className="flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {[0.38, 0.72, 0.94].map((pt) => (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => setSnapPoint(pt)}
                            className={
                              snapPoint === pt
                                ? "inline-flex h-8 items-center gap-1.5 rounded-[100px] border border-[var(--ui-accent)] bg-[color-mix(in_srgb,var(--ui-accent)_12%,transparent)] px-3.5 font-mono text-[12px] font-medium text-[var(--ui-fg)]"
                                : "inline-flex h-8 items-center rounded-[100px] border border-transparent bg-[var(--ui-tile)] px-3.5 font-mono text-[12px] text-[var(--ui-fg-secondary)]"
                            }
                          >
                            {Math.round(pt * 100)}%
                          </button>
                        ))}
                      </div>
                      <p className="text-[13px] leading-[1.6] text-[var(--ui-fg-secondary)]">
                        Drag the grab handle above vertically or click any snap
                        fraction button. Flicking downward past 38% smoothly
                        dismisses the sheet.
                      </p>
                    </Drawer.Body>
                  </Drawer.Content>
                </Drawer.Root>
              </div>

              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Active detent:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {Math.round(snapPoint * 100)}%
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Quick-Filter Sheet */}
          <ShowcaseCard
            title="Focal Accent Quick-Filter"
            description="Single focal accent drawer featuring accent grab/focus detailing and contained scrollable Header/Body/Footer slots."
            code={ACCENT_FILTER_DRAWER_CODE}
            codeFilename="accent-filter-drawer.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center justify-center py-4">
                <Drawer.Root variant="accent" side="right">
                  <Drawer.Trigger>
                    <SlidersHorizontal
                      className="h-4 w-4 text-[var(--ui-accent)]"
                      strokeWidth={1.6}
                    />
                    <span>Open Accent Filter Sheet</span>
                  </Drawer.Trigger>
                  <Drawer.Content>
                    <Drawer.Header>
                      <Drawer.Title>Filter Telemetry</Drawer.Title>
                      <Drawer.Description>
                        Focused slice configuration with Header, scrollable Body, and pinned Footer.
                      </Drawer.Description>
                    </Drawer.Header>
                    <Drawer.Body className="flex flex-col gap-3 text-[13px] text-[var(--ui-fg-secondary)]">
                      {[
                        "Production Edge Clusters",
                        "Zero-Drift Numeric Steppers",
                        "Sub-10ms Regional Reads",
                        "Strict WAI-ARIA Focus Rings",
                      ].map((row) => (
                        <div
                          key={row}
                          className="rounded-[12px] bg-[var(--ui-tile)] px-3.5 py-3 text-[var(--ui-fg)]"
                        >
                          {row}
                        </div>
                      ))}
                    </Drawer.Body>
                    <Drawer.Footer>
                      <Drawer.Close>Done</Drawer.Close>
                    </Drawer.Footer>
                  </Drawer.Content>
                </Drawer.Root>
              </div>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                variant=&quot;accent&quot; · right rail
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Directional Matrix */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Directional Edge Matrix"
            description="Supports anchoring cleanly from any viewport edge with directional drag-to-dismiss velocity detection."
            code={DIRECTIONAL_MATRIX_CODE}
            codeFilename="directional-drawer-matrix.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-wrap items-center gap-3">
                {(["left", "right", "bottom", "top"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => openDirectional(side)}
                    className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-5 text-[13px] font-medium capitalize text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                  >
                    {side}
                  </button>
                ))}
              </div>

              <Drawer.Root
                open={matrixOpen}
                onOpenChange={setMatrixOpen}
                side={matrixSide}
              >
                <Drawer.Content>
                  {matrixSide === "bottom" ? <Drawer.Handle /> : null}
                  <Drawer.Header>
                    <Drawer.Title>
                      Docked {matrixSide.charAt(0).toUpperCase() + matrixSide.slice(1)} Drawer
                    </Drawer.Title>
                    <Drawer.Description>
                      Swipe or drag outward toward the {matrixSide} edge to dismiss.
                    </Drawer.Description>
                  </Drawer.Header>
                  <Drawer.Body className="text-[13px] text-[var(--ui-fg-secondary)]">
                    Directional spring entry and pointer rubber-banding adapt
                    automatically to the active viewport edge.
                  </Drawer.Body>
                  <Drawer.Footer>
                    <Drawer.Close>Close</Drawer.Close>
                  </Drawer.Footer>
                </Drawer.Content>
              </Drawer.Root>

              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Last opened edge:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {lastMatrixSide}
                </span>
              </p>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="drawer" />
      </div>
    </WorkbenchShell>
  );
}
