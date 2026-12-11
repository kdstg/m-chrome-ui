"use client";

import React, { useState } from "react";
import { FileCode2, Folder, FolderTree, Layers, ShieldCheck, Zap } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { Accordion, TreeView, type TreeNode } from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const REPO_TREE_NODES: TreeNode[] = [
  {
    id: "app",
    label: "app",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    meta: "14 routes",
    children: [
      {
        id: "app-layout",
        label: "layout.tsx",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "1.8 KB",
      },
      {
        id: "app-page",
        label: "page.tsx",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "0.6 KB",
      },
    ],
  },
  {
    id: "components",
    label: "components",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    children: [
      {
        id: "components-ui",
        label: "ui",
        icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
        children: [
          {
            id: "ui-accordion",
            label: "accordion.tsx",
            icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
            meta: "8.2 KB",
          },
          {
            id: "ui-tree",
            label: "tree-view.tsx",
            icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
            meta: "11.4 KB",
          },
          {
            id: "ui-command",
            label: "command-palette.tsx",
            icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
            meta: "19.1 KB",
          },
        ],
      },
    ],
  },
  {
    id: "hooks",
    label: "hooks",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    children: [
      {
        id: "hook-focus",
        label: "use-focus-trap.ts",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "4.1 KB",
      },
      {
        id: "hook-float",
        label: "use-floating-position.ts",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "3.9 KB",
      },
    ],
  },
  {
    id: "lib",
    label: "lib",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    children: [
      {
        id: "lib-geometry",
        label: "geometry.ts",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "1.9 KB",
      },
      {
        id: "lib-fuzzy",
        label: "fuzzy.ts",
        icon: <FileCode2 className="h-4 w-4" strokeWidth={1.5} />,
        meta: "3.4 KB",
      },
    ],
  },
  {
    id: "node-modules-async",
    label: "node_modules (async)",
    icon: <FolderTree className="h-4 w-4" strokeWidth={1.5} />,
    meta: "lazy",
    hasChildren: true,
  },
];

const KEYBOARD_INSPECTOR_NODES: TreeNode[] = [
  {
    id: "tokens",
    label: "tokens",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    children: [
      { id: "obsidian", label: "obsidian-dark.css", meta: "#0C0A09" },
      { id: "alabaster", label: "alabaster-light.css", meta: "#F8F9FC" },
    ],
  },
  {
    id: "registry",
    label: "registry",
    icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
    children: [
      { id: "config", label: "registry.config.mjs", meta: "ESM" },
      { id: "manifest", label: "registry.json", meta: "Output" },
    ],
  },
];

const REPO_TREE_CODE = `import { TreeView, type TreeNode } from "@/components/ui/tree-view";

const NODES: TreeNode[] = [
  {
    id: "components",
    label: "components",
    children: [
      { id: "accordion", label: "accordion.tsx", meta: "8.2 KB" },
      { id: "tree-view", label: "tree-view.tsx", meta: "11.4 KB" },
    ],
  },
  { id: "async-deps", label: "node_modules (async)", hasChildren: true },
];

export function RepoExplorerTree() {
  return (
    <TreeView.Root
      nodes={NODES}
      defaultExpandedIds={["components"]}
      onLoadChildren={async () => [
        { id: "motion", label: "motion", meta: "12.0.0" },
        { id: "lucide", label: "lucide-react", meta: "0.475.0" },
      ]}
    />
  );
}`;

const SEPARATED_ACCORDION_CODE = `import { Accordion } from "@/components/ui/accordion";

export function ArchitectureAccordion() {
  return (
    <Accordion.Root type="single" collapsible appearance="separated" defaultValue="tokens">
      <Accordion.Item value="tokens">
        <Accordion.Trigger subtitle="CSS Vars">Token Luminance Architecture</Accordion.Trigger>
        <Accordion.Content> Surfaces step cleanly across canvas, card, and tile luminance.</Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="zero-deps">
        <Accordion.Trigger subtitle="TS Only">Zero External UI Dependencies</Accordion.Trigger>
        <Accordion.Content>Every hook and keyboard matrix lives cleanly inside your repository.</Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}`;

const ACCENT_ACCORDION_CODE = `import { Accordion } from "@/components/ui/accordion";

export function MultiExpandAccentAccordion() {
  return (
    <Accordion.Root
      type="multiple"
      variant="accent"
      appearance="flush"
      defaultValue={["aria", "motion"]}
    >
      <Accordion.Item value="aria">
        <Accordion.Trigger>WAI-ARIA 1.2 Disclosure</Accordion.Trigger>
        <Accordion.Content>Full arrow-key traversal and semantic region wiring.</Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}`;

const KEYBOARD_TREE_CODE = `import { TreeView } from "@/components/ui/tree-view";

export function KeyboardTreeInspector({ nodes }: { nodes: any[] }) {
  return (
    <TreeView.Root
      nodes={nodes}
      defaultExpandedIds={["tokens", "registry"]}
      defaultSelectedIds={["obsidian"]}
    />
  );
}`;

export interface AccordionTreeWorkbenchProps {
  registryItems: RegistryItem[];
}

export function AccordionTreeWorkbench({
  registryItems,
}: AccordionTreeWorkbenchProps) {
  // Card 1: TreeView Repository Explorer
  const [multiSelect, setMultiSelect] = useState(false);
  const [selectedTreeIds, setSelectedTreeIds] = useState<string[]>(["ui-tree"]);

  // Card 4: Keyboard Inspector Telemetry
  const [kbExpanded, setKbExpanded] = useState<string[]>(["tokens"]);
  const [kbActiveId, setKbActiveId] = useState<string | null>("obsidian");

  const handleLazyLoad = async (node: TreeNode): Promise<TreeNode[]> => {
    await new Promise((resolve) => setTimeout(resolve, 450));
    if (node.id === "node-modules-async") {
      return [
        {
          id: "nm-motion",
          label: "motion",
          icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
          meta: "12.0.0",
        },
        {
          id: "nm-lucide",
          label: "lucide-react",
          icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
          meta: "0.475.0",
        },
        {
          id: "nm-twmerge",
          label: "tailwind-merge",
          icon: <Folder className="h-4 w-4" strokeWidth={1.5} />,
          meta: "3.0.2",
        },
      ];
    }
    return [];
  };

  return (
    <WorkbenchShell
      activePath="/components/accordion-tree"
      breadcrumb="Overlays / Accordion & Tree"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Accordion &amp; Tree
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Progressive disclosure primitives pairing separated or flush
            architectural Accordions with a full WAI-ARIA 1.2 TreeView supporting
            indent guides and async lazy branches.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): WAI-ARIA Repository & File Explorer */}
          <ShowcaseCard
            className="md:col-span-2"
            title="WAI-ARIA Repository Explorer"
            description="Architectural indent guides, tabular file metrics, single or multi-selection, and fixed-width 450ms async lazy loading."
            code={REPO_TREE_CODE}
            codeFilename="repo-explorer-tree.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <TreeView.Root
                nodes={REPO_TREE_NODES}
                defaultExpandedIds={["components", "components-ui"]}
                selectedIds={selectedTreeIds}
                onSelectedIdsChange={setSelectedTreeIds}
                selectionMode={multiSelect ? "multiple" : "single"}
                onLoadChildren={handleLazyLoad}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Selected ({selectedTreeIds.length}):{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {selectedTreeIds.join(", ") || "none"}
                  </span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={multiSelect}
                  onClick={() => setMultiSelect((v) => !v)}
                  className="inline-flex h-8 items-center gap-2 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <span>Multi-select: {multiSelect ? "On" : "Off"}</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Separated Architectural Accordion */}
          <ShowcaseCard
            title="Separated Architectural Accordion"
            description="Collapsible single-expand panels separated cleanly across recessed Bento cards with UI_EASE height motion."
            code={SEPARATED_ACCORDION_CODE}
            codeFilename="architecture-accordion.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Accordion.Root
                type="single"
                collapsible
                appearance="separated"
                defaultValue="tokens"
              >
                <Accordion.Item value="tokens">
                  <Accordion.Trigger
                    icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                    subtitle="CSS Vars"
                  >
                    Luminance Stepping Architecture
                  </Accordion.Trigger>
                  <Accordion.Content>
                    Every outer card, recessed tile stage, and interactive input
                    steps distinctly across Obsidian Dark and Alabaster Light
                    tokens without flat chalk wireframes.
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="zero-deps">
                  <Accordion.Trigger
                    icon={<ShieldCheck className="h-4 w-4" strokeWidth={1.5} />}
                    subtitle="Zero Deps"
                  >
                    First-Principles Ownership
                  </Accordion.Trigger>
                  <Accordion.Content>
                    Zero heavy third-party wrapper lock-in—keyboard focus rings,
                    typeahead buffers, and height transitions live directly inside
                    your codebase.
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="motion">
                  <Accordion.Trigger
                    icon={<Zap className="h-4 w-4" strokeWidth={1.5} />}
                    subtitle="240ms"
                  >
                    Exponential Deceleration Motion
                  </Accordion.Trigger>
                  <Accordion.Content>
                    Calibrated UI_EASE cubic curves keep layout expansion tactile
                    with zero synthetic spring bounce.
                  </Accordion.Content>
                </Accordion.Item>
              </Accordion.Root>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                type=&quot;single&quot; · appearance=&quot;separated&quot;
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Multi-Expand Accordion */}
          <ShowcaseCard
            title="Focal Accent Multi-Expand"
            description="Single focal accent flush accordion allowing multiple simultaneous sections with crisp active left indicators."
            code={ACCENT_ACCORDION_CODE}
            codeFilename="multi-expand-accent-accordion.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Accordion.Root
                type="multiple"
                variant="accent"
                appearance="flush"
                defaultValue={["aria", "guides"]}
              >
                <Accordion.Item value="aria">
                  <Accordion.Trigger subtitle="WAI-ARIA">
                    Semantic Region Contracts
                  </Accordion.Trigger>
                  <Accordion.Content>
                    Every trigger links directly via aria-controls and supports
                    ArrowUp, ArrowDown, Home, and End navigation.
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="guides">
                  <Accordion.Trigger subtitle="Flush">
                    Unified Hairline Grouping
                  </Accordion.Trigger>
                  <Accordion.Content>
                    Flush dividers nest cleanly inside recessed Bento tiles
                    with subtle 2.5px focal accent indicators when active.
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="disabled" disabled>
                  <Accordion.Trigger subtitle="Locked">
                    Archived Configuration (Disabled)
                  </Accordion.Trigger>
                  <Accordion.Content>Hidden</Accordion.Content>
                </Accordion.Item>
              </Accordion.Root>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                type=&quot;multiple&quot; · variant=&quot;accent&quot;
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Interactive Tree Keyboard Inspector */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Interactive Tree Keyboard Inspector"
            description="WAI-ARIA 1.2 tree keyboard matrix supporting arrow expansion, asterisk sibling expansion, and 500ms typeahead."
            code={KEYBOARD_TREE_CODE}
            codeFilename="keyboard-tree-inspector.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <TreeView.Root
                nodes={KEYBOARD_INSPECTOR_NODES}
                expandedIds={kbExpanded}
                onExpandedIdsChange={setKbExpanded}
                defaultSelectedIds={["obsidian"]}
                onActiveNodeChange={setKbActiveId}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] pt-3.5 text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                <span className="font-mono">
                  ↑↓ Move · → Expand · ← Collapse · * Expand Siblings
                </span>
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  Active: {kbActiveId ?? "none"} · Expanded: {kbExpanded.length}
                </span>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection
          items={registryItems}
          defaultItem="disclosure-suite"
        />
      </div>
    </WorkbenchShell>
  );
}
