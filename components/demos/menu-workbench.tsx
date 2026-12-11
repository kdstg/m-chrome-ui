"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  Copy,
  FileCode2,
  FolderOutput,
  Layers,
  MousePointerClick,
  Share2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { ContextMenu, DropdownMenu } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const CONTEXT_CANVAS_CODE = `import { useState } from "react";
import { Copy, FolderOutput, Trash2 } from "lucide-react";
import { ContextMenu } from "@/components/ui/context-menu";

export function ArtboardContextCanvas() {
  const [showGrid, setShowGrid] = useState(true);
  const [density, setDensity] = useState("default");

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="flex h-44 items-center justify-center rounded-[16px] bg-[var(--ui-card)]">
        Right-click anywhere on this canvas
      </ContextMenu.Trigger>
      <ContextMenu.Content>
        <ContextMenu.Item icon={<Copy className="h-4 w-4" />} shortcut={["⌘", "C"]}>
          Copy Node
        </ContextMenu.Item>
        <ContextMenu.Sub>
          <ContextMenu.SubTrigger icon={<FolderOutput className="h-4 w-4" />}>
            Export As
          </ContextMenu.SubTrigger>
          <ContextMenu.SubContent>
            <ContextMenu.Item>SVG Vector</ContextMenu.Item>
            <ContextMenu.Item>PNG 2×</ContextMenu.Item>
            <ContextMenu.Item>JSON Tokens</ContextMenu.Item>
          </ContextMenu.SubContent>
        </ContextMenu.Sub>
        <ContextMenu.Separator />
        <ContextMenu.CheckboxItem checked={showGrid} onCheckedChange={setShowGrid}>
          Show Grid
        </ContextMenu.CheckboxItem>
        <ContextMenu.RadioGroup value={density} onValueChange={setDensity}>
          <ContextMenu.RadioItem value="compact">Compact</ContextMenu.RadioItem>
          <ContextMenu.RadioItem value="default">Default</ContextMenu.RadioItem>
          <ContextMenu.RadioItem value="comfortable">Comfort</ContextMenu.RadioItem>
        </ContextMenu.RadioGroup>
        <ContextMenu.Separator />
        <ContextMenu.Item destructive icon={<Trash2 className="h-4 w-4" />} shortcut={["⌫"]}>
          Delete Node
        </ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Root>
  );
}`;

const DROPDOWN_ACTION_CODE = `import { ChevronDown, Layers, Share2 } from "lucide-react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function WorkspaceActionMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <span>Workspace Actions</span>
        <ChevronDown className="h-4 w-4 text-[var(--ui-fg-muted)]" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Label>Project</DropdownMenu.Label>
        <DropdownMenu.Item icon={<Layers className="h-4 w-4" />} shortcut={["⌘", "D"]}>
          Duplicate Layer
        </DropdownMenu.Item>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger icon={<Share2 className="h-4 w-4" />}>
            Share Surface
          </DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent>
            <DropdownMenu.Item>Copy Public Link</DropdownMenu.Item>
            <DropdownMenu.Item>Export Registry JSON</DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}`;

const ACCENT_FILTER_CODE = `import { useState } from "react";
import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function AccentFilterMenu() {
  const [timestamps, setTimestamps] = useState(true);
  const [sortOrder, setSortOrder] = useState("newest");

  return (
    <DropdownMenu.Root variant="accent">
      <DropdownMenu.Trigger>View Options</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.CheckboxItem checked={timestamps} onCheckedChange={setTimestamps}>
          Show Timestamps
        </DropdownMenu.CheckboxItem>
        <DropdownMenu.Separator />
        <DropdownMenu.RadioGroup value={sortOrder} onValueChange={setSortOrder}>
          <DropdownMenu.RadioItem value="newest">Newest</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="active">Most Active</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="alpha">Alphabetical</DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}`;

const KEYBOARD_MENU_CODE = `import { DropdownMenu } from "@/components/ui/dropdown-menu";

export function TypeaheadMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>Inspect Keyboard Nav</DropdownMenu.Trigger>
      <DropdownMenu.Content>
        <DropdownMenu.Item shortcut={["⌘", "1"]}>Analytics Node</DropdownMenu.Item>
        <DropdownMenu.Item shortcut={["⌘", "2"]}>Build Pipeline</DropdownMenu.Item>
        <DropdownMenu.Item shortcut={["⌘", "3"]}>Cache Layer</DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}`;

export interface MenuWorkbenchProps {
  registryItems: RegistryItem[];
}

export function MenuWorkbench({ registryItems }: MenuWorkbenchProps) {
  // Card 1: ContextMenu Canvas
  const [showGrid, setShowGrid] = useState(true);
  const [snapPixels, setSnapPixels] = useState(true);
  const [density, setDensity] = useState("default");
  const [lastContextAction, setLastContextAction] = useState(
    "Right-click the artboard to test"
  );

  // Card 2: Dropdown Action Menu
  const [lastDropdownAction, setLastDropdownAction] = useState("Idle");

  // Card 3: Focal Accent View & Filter Menu
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [compactRows, setCompactRows] = useState(false);
  const [inlineDiffs, setInlineDiffs] = useState(true);
  const [sortOrder, setSortOrder] = useState("newest");

  // Card 4: Keyboard & Aim-Cone Telemetry
  const [lastKeyMenuAction, setLastKeyMenuAction] = useState("None yet");

  return (
    <WorkbenchShell
      activePath="/components/context-dropdown"
      breadcrumb="Overlays / Context & Dropdown"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Context &amp; Dropdown
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Shared smoked-glass menu primitives engineered with safe-triangle
            diagonal aim-cone sub-menu tolerance, rolling 500ms typeahead, and
            edge-aware viewport flipping.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Interactive Context Menu Canvas */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Artboard Context Menu Canvas"
            description="Captures native right-click coordinates, Shift+F10 keyboard trigger, and touch long-press with nested safe-triangle sub-menus."
            code={CONTEXT_CANVAS_CODE}
            codeFilename="artboard-context-canvas.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <ContextMenu.Root>
                <ContextMenu.Trigger className="flex min-h-[196px] w-full flex-col items-center justify-center gap-2.5 rounded-[16px] bg-[var(--ui-card)] p-6 text-center shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)]">
                  <MousePointerClick
                    className="h-5 w-5 text-[var(--ui-fg-muted)]"
                    strokeWidth={1.5}
                  />
                  <span className="text-[14px] font-medium text-[var(--ui-fg)]">
                    Right-click anywhere on this artboard
                  </span>
                  <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                    Grid: {showGrid ? "On" : "Off"} · Snap:{" "}
                    {snapPixels ? "On" : "Off"} · Density: {density}
                  </span>
                </ContextMenu.Trigger>

                <ContextMenu.Content>
                  <ContextMenu.Label>Node Actions</ContextMenu.Label>
                  <ContextMenu.Item
                    icon={<Copy className="h-4 w-4" strokeWidth={1.5} />}
                    shortcut={["⌘", "C"]}
                    onSelect={() => setLastContextAction("Copy Node")}
                  >
                    Copy Node
                  </ContextMenu.Item>
                  <ContextMenu.Item
                    icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                    shortcut={["⌘", "D"]}
                    onSelect={() => setLastContextAction("Duplicate Node")}
                  >
                    Duplicate Node
                  </ContextMenu.Item>

                  <ContextMenu.Sub>
                    <ContextMenu.SubTrigger
                      icon={<FolderOutput className="h-4 w-4" strokeWidth={1.5} />}
                    >
                      Export As
                    </ContextMenu.SubTrigger>
                    <ContextMenu.SubContent>
                      <ContextMenu.Item
                        onSelect={() => setLastContextAction("Export → SVG Vector")}
                      >
                        SVG Vector
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        onSelect={() => setLastContextAction("Export → PNG 2×")}
                      >
                        PNG 2×
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        onSelect={() => setLastContextAction("Export → JSON Tokens")}
                      >
                        JSON Tokens
                      </ContextMenu.Item>
                    </ContextMenu.SubContent>
                  </ContextMenu.Sub>

                  <ContextMenu.Sub>
                    <ContextMenu.SubTrigger
                      icon={<FileCode2 className="h-4 w-4" strokeWidth={1.5} />}
                    >
                      Move to Workspace
                    </ContextMenu.SubTrigger>
                    <ContextMenu.SubContent>
                      <ContextMenu.Item
                        onSelect={() =>
                          setLastContextAction("Move → Obsidian Core")
                        }
                      >
                        Obsidian Core
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        onSelect={() =>
                          setLastContextAction("Move → Edge Runtime")
                        }
                      >
                        Edge Runtime
                      </ContextMenu.Item>
                      <ContextMenu.Item
                        disabled
                        onSelect={() => {}}
                      >
                        Archived Vault
                      </ContextMenu.Item>
                    </ContextMenu.SubContent>
                  </ContextMenu.Sub>

                  <ContextMenu.Separator />
                  <ContextMenu.Label>Canvas Options</ContextMenu.Label>
                  <ContextMenu.CheckboxItem
                    checked={showGrid}
                    onCheckedChange={(checked) => {
                      setShowGrid(checked);
                      setLastContextAction(
                        `Show Grid → ${checked ? "Enabled" : "Disabled"}`
                      );
                    }}
                  >
                    Show Grid
                  </ContextMenu.CheckboxItem>
                  <ContextMenu.CheckboxItem
                    checked={snapPixels}
                    onCheckedChange={(checked) => {
                      setSnapPixels(checked);
                      setLastContextAction(
                        `Snap to Pixels → ${checked ? "Enabled" : "Disabled"}`
                      );
                    }}
                  >
                    Snap to Pixels
                  </ContextMenu.CheckboxItem>

                  <ContextMenu.Separator />
                  <ContextMenu.Label>Density</ContextMenu.Label>
                  <ContextMenu.RadioGroup
                    value={density}
                    onValueChange={(next) => {
                      setDensity(next);
                      setLastContextAction(`Density → ${next}`);
                    }}
                  >
                    <ContextMenu.RadioItem value="compact">
                      Compact
                    </ContextMenu.RadioItem>
                    <ContextMenu.RadioItem value="default">
                      Default
                    </ContextMenu.RadioItem>
                    <ContextMenu.RadioItem value="comfortable">
                      Comfort
                    </ContextMenu.RadioItem>
                  </ContextMenu.RadioGroup>

                  <ContextMenu.Separator />
                  <ContextMenu.Item
                    destructive
                    icon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
                    shortcut={["⌫"]}
                    onSelect={() => setLastContextAction("Delete Node")}
                  >
                    Delete Node
                  </ContextMenu.Item>
                </ContextMenu.Content>
              </ContextMenu.Root>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Last command:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {lastContextAction}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  Right-click or press Shift+F10
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Dropdown Action Menu */}
          <ShowcaseCard
            title="Dropdown Action Menu"
            description="Floating portal menu anchored with auto-flip geometry, nested sub-menus, and 500ms typeahead lookup."
            code={DROPDOWN_ACTION_CODE}
            codeFilename="workspace-action-menu.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center justify-center py-4">
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger>
                    <span>Workspace Actions</span>
                    <ChevronDown
                      className="h-4 w-4 text-[var(--ui-fg-muted)]"
                      strokeWidth={1.6}
                    />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content>
                    <DropdownMenu.Label>Project</DropdownMenu.Label>
                    <DropdownMenu.Item
                      icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "D"]}
                      onSelect={() => setLastDropdownAction("Duplicate Layer")}
                    >
                      Duplicate Layer
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      icon={<Copy className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "K"]}
                      onSelect={() => setLastDropdownAction("Copy Definition")}
                    >
                      Copy Definition
                    </DropdownMenu.Item>

                    <DropdownMenu.Sub>
                      <DropdownMenu.SubTrigger
                        icon={<Share2 className="h-4 w-4" strokeWidth={1.5} />}
                      >
                        Share Surface
                      </DropdownMenu.SubTrigger>
                      <DropdownMenu.SubContent>
                        <DropdownMenu.Item
                          onSelect={() =>
                            setLastDropdownAction("Share → Public Link")
                          }
                        >
                          Copy Public Link
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() =>
                            setLastDropdownAction("Share → Registry JSON")
                          }
                        >
                          Export Registry JSON
                        </DropdownMenu.Item>
                      </DropdownMenu.SubContent>
                    </DropdownMenu.Sub>

                    <DropdownMenu.Separator />
                    <DropdownMenu.Item
                      destructive
                      icon={<Trash2 className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={() => setLastDropdownAction("Archive Project")}
                    >
                      Archive Project
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              </div>

              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Selected:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {lastDropdownAction}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent View & Filter Menu */}
          <ShowcaseCard
            title="Focal Accent View & Filter"
            description="Single focal accent dropdown combining multi-toggle checkboxes and single-select radio ordering."
            code={ACCENT_FILTER_CODE}
            codeFilename="accent-filter-menu.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center justify-center py-4">
                <DropdownMenu.Root variant="accent">
                  <DropdownMenu.Trigger>
                    <SlidersHorizontal
                      className="h-4 w-4 text-[var(--ui-fg-secondary)]"
                      strokeWidth={1.5}
                    />
                    <span>View Options</span>
                    <ChevronDown
                      className="h-4 w-4 text-[var(--ui-fg-muted)]"
                      strokeWidth={1.6}
                    />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content>
                    <DropdownMenu.Label>Display</DropdownMenu.Label>
                    <DropdownMenu.CheckboxItem
                      checked={showTimestamps}
                      onCheckedChange={setShowTimestamps}
                    >
                      Show Timestamps
                    </DropdownMenu.CheckboxItem>
                    <DropdownMenu.CheckboxItem
                      checked={compactRows}
                      onCheckedChange={setCompactRows}
                    >
                      Compact Rows
                    </DropdownMenu.CheckboxItem>
                    <DropdownMenu.CheckboxItem
                      checked={inlineDiffs}
                      onCheckedChange={setInlineDiffs}
                    >
                      Inline Diffs
                    </DropdownMenu.CheckboxItem>

                    <DropdownMenu.Separator />
                    <DropdownMenu.Label>Sort Order</DropdownMenu.Label>
                    <DropdownMenu.RadioGroup
                      value={sortOrder}
                      onValueChange={setSortOrder}
                    >
                      <DropdownMenu.RadioItem value="newest">
                        Newest
                      </DropdownMenu.RadioItem>
                      <DropdownMenu.RadioItem value="most-active">
                        Most Active
                      </DropdownMenu.RadioItem>
                      <DropdownMenu.RadioItem value="alphabetical">
                        Alphabetical
                      </DropdownMenu.RadioItem>
                    </DropdownMenu.RadioGroup>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Sort:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {sortOrder}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  {[showTimestamps, compactRows, inlineDiffs].filter(Boolean)
                    .length}{" "}
                  flags active
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Keyboard & Aim-Cone Telemetry */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Keyboard Navigation & Safe Aim-Cone"
            description="Full WAI-ARIA menu role hierarchy with ArrowRight/ArrowLeft sub-menu traversal and 220ms diagonal pointer grace."
            code={KEYBOARD_MENU_CODE}
            codeFilename="typeahead-menu.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger>
                    <span>Open Typeahead Menu</span>
                    <ChevronDown
                      className="h-4 w-4 text-[var(--ui-fg-muted)]"
                      strokeWidth={1.6}
                    />
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Content>
                    <DropdownMenu.Item
                      shortcut={["⌘", "1"]}
                      onSelect={() => setLastKeyMenuAction("Analytics Node")}
                    >
                      Analytics Node
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      shortcut={["⌘", "2"]}
                      onSelect={() => setLastKeyMenuAction("Build Pipeline")}
                    >
                      Build Pipeline
                    </DropdownMenu.Item>
                    <DropdownMenu.Item
                      shortcut={["⌘", "3"]}
                      onSelect={() => setLastKeyMenuAction("Cache Layer")}
                    >
                      Cache Layer
                    </DropdownMenu.Item>
                    <DropdownMenu.Sub>
                      <DropdownMenu.SubTrigger>
                        Edge Diagnostics
                      </DropdownMenu.SubTrigger>
                      <DropdownMenu.SubContent>
                        <DropdownMenu.Item
                          onSelect={() =>
                            setLastKeyMenuAction("Diagnostics → Latency Trace")
                          }
                        >
                          Latency Trace
                        </DropdownMenu.Item>
                        <DropdownMenu.Item
                          onSelect={() =>
                            setLastKeyMenuAction("Diagnostics → Heap Snapshot")
                          }
                        >
                          Heap Snapshot
                        </DropdownMenu.Item>
                      </DropdownMenu.SubContent>
                    </DropdownMenu.Sub>
                  </DropdownMenu.Content>
                </DropdownMenu.Root>

                <span className="font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                  Last triggered:{" "}
                  <span className="text-[var(--ui-fg-secondary)]">
                    {lastKeyMenuAction}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[var(--ui-hairline)] pt-4 sm:grid-cols-4 tabular-nums">
                {[
                  { key: "↑ / ↓", desc: "Roving item focus" },
                  { key: "→ / ←", desc: "Open / exit sub-menu" },
                  { key: "a–z", desc: "500ms typeahead jump" },
                  { key: "ESC", desc: "Close & restore trigger" },
                ].map((hint) => (
                  <div key={hint.key} className="flex flex-col gap-0.5">
                    <span className="font-mono text-[12px] text-[var(--ui-fg)]">
                      {hint.key}
                    </span>
                    <span className="text-[12px] text-[var(--ui-fg-muted)]">
                      {hint.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="menu-suite" />
      </div>
    </WorkbenchShell>
  );
}
