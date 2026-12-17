"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Compass,
  Copy,
  GitBranch,
  Globe,
  Layers,
  Loader2,
  Moon,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  UserCheck,
} from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { useUISystem } from "@/components/providers/ui-system-provider";
import { Command, type CommandTelemetry } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { RegistryItem } from "@/lib/registry";

const GLOBAL_MODAL_CODE = `import { useState } from "react";
import { Globe, Moon, Rocket } from "lucide-react";
import { Command } from "@/components/ui/command-palette";

export function GlobalCommandPalette() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        <span>Open Command Palette</span>
        <Command.Shortcut keys={["⌘", "K"]} />
      </button>

      <Command.Dialog open={open} onOpenChange={setOpen}>
        <Command.Input placeholder="Type a command or search..." />
        <Command.List>
          <Command.Page id="root">
            <Command.Group heading="Actions">
              <Command.Item
                value="deploy-region"
                label="Deploy to Region…"
                icon={<Globe className="h-4 w-4" />}
                onSelect={(_, api) => api.pushPage("region", "Region")}
              />
              <Command.Item
                value="switch-theme"
                label="Switch Theme…"
                icon={<Moon className="h-4 w-4" />}
                onSelect={(_, api) => api.pushPage("theme", "Theme")}
              />
            </Command.Group>
          </Command.Page>

          <Command.Page id="region">
            <Command.Group heading="Regions">
              <Command.Item
                value="fra1"
                label="Frankfurt · fra1"
                meta="28 ms"
                icon={<Rocket className="h-4 w-4" />}
                onSelect={(_, api) => api.close()}
              />
            </Command.Group>
          </Command.Page>
          <Command.Empty />
        </Command.List>
        <Command.Footer />
      </Command.Dialog>
    </>
  );
}`;

const INLINE_SURFACE_CODE = `import { GitBranch, Rocket, Terminal } from "lucide-react";
import { Command } from "@/components/ui/command-palette";

export function EmbeddedCommandSurface() {
  return (
    <Command.Root>
      <Command.Input placeholder="Filter workspace commands..." />
      <Command.List className="max-h-[240px]">
        <Command.Page id="root">
          <Command.Group heading="Workspace">
            <Command.Item value="telemetry" label="Search Telemetry" icon={<Terminal className="h-4 w-4" />} />
            <Command.Item
              value="branch"
              label="Switch Branch…"
              icon={<GitBranch className="h-4 w-4" />}
              onSelect={(_, api) => api.pushPage("branch", "Branch")}
            />
          </Command.Group>
          <Command.Separator />
          <Command.Group heading="Deploy">
            <Command.Item value="promote" label="Promote to Production" icon={<Rocket className="h-4 w-4" />} />
          </Command.Group>
        </Command.Page>
        <Command.Page id="branch">
          <Command.Group heading="Branches">
            <Command.Item value="main" label="main" meta="default" />
            <Command.Item value="feat-overlays" label="feat/overlays" meta="2 ahead" />
          </Command.Group>
        </Command.Page>
        <Command.Empty />
      </Command.List>
      <Command.Footer />
    </Command.Root>
  );
}`;

const ACCENT_SURFACE_CODE = `import { Command } from "@/components/ui/command-palette";

export function AccentQuickActions({ loading }: { loading: boolean }) {
  return (
    <Command.Root variant="accent" loading={loading}>
      <Command.Input placeholder="Run quick action..." />
      <Command.List className="max-h-[240px]">
        <Command.Group heading="Quick Actions">
          <Command.Item value="rebuild-registry" label="Rebuild Open-Code Registry" />
          <Command.Item value="inspect-tokens" label="Inspect Surface Tokens" />
        </Command.Group>
        <Command.Empty />
      </Command.List>
      <Command.Footer />
    </Command.Root>
  );
}`;

const TELEMETRY_CHORDS_CODE = `import { Command } from "@/components/ui/command-palette";

export function ShortcutLegend() {
  return (
    <div className="flex items-center gap-3">
      <Command.Shortcut keys={["⌘", "K"]} />
      <Command.Shortcut keys={["⌘", "⇧", "P"]} />
      <Command.Shortcut keys={["G", "D"]} />
    </div>
  );
}`;

const SHORTCUT_PATTERNS = [
  { label: "Toggle Palette", keys: ["⌘", "K"] },
  { label: "Command Actions", keys: ["⌘", "⇧", "P"] },
  { label: "Go to Docs", keys: ["G", "D"] },
  { label: "Step Priority", keys: ["⌥", "↑"] },
];

export interface CommandPaletteWorkbenchProps {
  registryItems: RegistryItem[];
}

export function CommandPaletteWorkbench({
  registryItems,
}: CommandPaletteWorkbenchProps) {
  const router = useRouter();
  const { setTheme } = useUISystem();

  // Card 1: Global ⌘K Modal
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lastExecuted, setLastExecuted] = useState<string>(
    "Idle — press ⌘K or click launcher"
  );

  // Card 2: Embedded Inline Surface + Card 4 Telemetry
  const [activeBranch, setActiveBranch] = useState<string>("main");
  const [inlineTelemetry, setInlineTelemetry] = useState<CommandTelemetry>({
    query: "",
    pages: [],
    activeValue: "telemetry",
    visibleCount: 5,
  });

  // Card 3: Focal Accent Quick-Actions + Async Hairline
  const [accentLoading, setAccentLoading] = useState(false);
  const [selectedQuickAction, setSelectedQuickAction] =
    useState<string>("None selected");
  const asyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (asyncTimerRef.current) clearTimeout(asyncTimerRef.current);
    };
  }, []);

  const triggerAccentAsync = () => {
    if (asyncTimerRef.current) clearTimeout(asyncTimerRef.current);
    setAccentLoading((prev) => {
      const next = !prev;
      if (next) {
        asyncTimerRef.current = setTimeout(() => {
          setAccentLoading(false);
        }, 1800);
      }
      return next;
    });
  };

  return (
    <WorkbenchShell
      activePath="/components/command-palette"
      breadcrumb="Overlays / Command Palette"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Command Palette
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Zero-dependency{" "}
            <code className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
              ⌘K
            </code>{" "}
            modal dialog and inline command surface with subsequence fuzzy
            ranking, nested sub-page stacks, trapped focus, and zero-shift body
            scroll locking.
          </p>
        </header>

        {/* Bento Showcase Grid */}
        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Global ⌘K Modal & Nested Sub-Pages */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Global ⌘K Modal & Nested Sub-Pages"
            description="Portal-rendered smoked-glass dialog triggered globally via ⌘K or Ctrl+K, featuring nested navigation breadcrumbs and zero-twitch body lock."
            code={GLOBAL_MODAL_CODE}
            codeFilename="global-command-palette.tsx"
          >
            <div className="flex h-auto min-h-[220px] flex-col justify-between gap-6 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)] pb-5 sm:pb-[var(--ui-tile-pad)]">
              <div className="flex flex-col items-center justify-center gap-4 py-4 sm:py-6">
                <button
                  type="button"
                  onClick={() => setDialogOpen(true)}
                  className="inline-flex min-h-[44px] max-w-full items-center justify-center gap-3 whitespace-nowrap rounded-[100px] bg-[var(--ui-card)] ui-bento-surface px-4 py-2.5 text-sm font-medium text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)] sm:h-12 sm:gap-4 sm:px-5 sm:py-0 sm:text-[15px]"
                >
                  <span className="whitespace-nowrap">
                    Open Command Palette
                  </span>
                  <Command.Shortcut
                    keys={["⌘", "K"]}
                    className="hidden sm:inline-flex"
                  />
                </button>

                <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] text-[var(--ui-fg-muted)]">
                  {[
                    { text: 'Try "reg" → Enter', desktopOnly: false },
                    { text: "Press ⌫ to go back", desktopOnly: false },
                    { text: "Press ⌘K anywhere", desktopOnly: true },
                  ].map((hint) => (
                    <span
                      key={hint.text}
                      className={cn(
                        "items-center whitespace-nowrap rounded-[100px] bg-[var(--ui-card)] px-3 py-1 font-mono text-[11px] text-[var(--ui-fg-secondary)]",
                        hint.desktopOnly ? "hidden sm:inline-flex" : "inline-flex"
                      )}
                    >
                      {hint.text}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-hairline)] pt-3.5 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Last executed:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {lastExecuted}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  0px scrollbar shift · focus trapped
                </span>
              </div>
            </div>

            <Command.Dialog
              open={dialogOpen}
              onOpenChange={setDialogOpen}
              label="Global M-Chrome UI command palette"
            >
              <Command.Input placeholder="Type a command or search..." />
              <Command.List>
                <Command.Page id="root">
                  <Command.Group heading="Navigation">
                    <Command.Item
                      value="nav-overview"
                      label="Overview"
                      icon={<Compass className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["G", "O"]}
                      onSelect={(_, api) => {
                        setLastExecuted("Navigate → Overview (/)");
                        api.close();
                        router.push("/");
                      }}
                    />
                    <Command.Item
                      value="nav-slider"
                      label="Slider Suite"
                      icon={
                        <SlidersHorizontal
                          className="h-4 w-4"
                          strokeWidth={1.5}
                        />
                      }
                      onSelect={(_, api) => {
                        setLastExecuted(
                          "Navigate → Slider Suite (/components/slider)"
                        );
                        api.close();
                        router.push("/components/slider");
                      }}
                    />
                    <Command.Item
                      value="nav-date-picker"
                      label="Date & Time Picker"
                      icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted(
                          "Navigate → Date & Time Picker (/components/date-picker)"
                        );
                        api.close();
                        router.push("/components/date-picker");
                      }}
                    />
                    <Command.Item
                      value="nav-combobox"
                      label="Combobox & Select"
                      icon={<Terminal className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted(
                          "Navigate → Combobox & Select (/components/combobox)"
                        );
                        api.close();
                        router.push("/components/combobox");
                      }}
                    />
                    <Command.Item
                      value="nav-number-stepper"
                      label="Number Stepper"
                      icon={<Sparkles className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted(
                          "Navigate → Number Stepper (/components/number-stepper)"
                        );
                        api.close();
                        router.push("/components/number-stepper");
                      }}
                    />
                  </Command.Group>

                  <Command.Separator />

                  <Command.Group heading="Actions">
                    <Command.Item
                      value="action-deploy-region"
                      label="Deploy to Region…"
                      keywords={["region", "edge", "server", "deploy"]}
                      icon={<Globe className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "R"]}
                      onSelect={(_, api) => api.pushPage("region", "Region")}
                    />
                    <Command.Item
                      value="action-switch-theme"
                      label="Switch Theme…"
                      keywords={["dark", "light", "obsidian", "alabaster"]}
                      icon={<Moon className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "T"]}
                      onSelect={(_, api) => api.pushPage("theme", "Theme")}
                    />
                    <Command.Item
                      value="action-copy-registry"
                      label="Copy Registry URL"
                      keywords={["clipboard", "cli", "install"]}
                      icon={<Copy className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "C"]}
                      onSelect={(_, api) => {
                        const origin =
                          typeof window !== "undefined"
                            ? window.location.origin
                            : "http://localhost:3000";
                        const url = `${origin}/r/command-palette.json`;
                        void navigator.clipboard?.writeText(url).catch(() => {});
                        setLastExecuted(`Copied ${url}`);
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="action-assign-reviewer"
                      label="Assign Reviewer…"
                      keywords={["team", "review", "owner"]}
                      icon={
                        <UserCheck className="h-4 w-4" strokeWidth={1.5} />
                      }
                      onSelect={(_, api) =>
                        api.pushPage("reviewer", "Reviewer")
                      }
                    />
                  </Command.Group>
                </Command.Page>

                <Command.Page id="region">
                  <Command.Group heading="Regions">
                    <Command.Item
                      value="region-iad1"
                      label="Washington, D.C. · iad1"
                      meta="14 ms"
                      icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted("Deployed → Washington, D.C. (iad1)");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="region-fra1"
                      label="Frankfurt · fra1"
                      meta="28 ms"
                      icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted("Deployed → Frankfurt (fra1)");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="region-hnd1"
                      label="Tokyo · hnd1"
                      meta="94 ms"
                      icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted("Deployed → Tokyo (hnd1)");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="region-lhr1"
                      label="London · lhr1"
                      meta="31 ms"
                      icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setLastExecuted("Deployed → London (lhr1)");
                        api.close();
                      }}
                    />
                  </Command.Group>
                </Command.Page>

                <Command.Page id="theme">
                  <Command.Group heading="Surface Theme">
                    <Command.Item
                      value="theme-obsidian"
                      label="Obsidian Dark"
                      meta="#0C0A09"
                      icon={<Moon className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setTheme("dark");
                        setLastExecuted("Theme → Obsidian Dark");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="theme-alabaster"
                      label="Alabaster Light"
                      meta="#F8F9FC"
                      icon={<Sparkles className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={(_, api) => {
                        setTheme("light");
                        setLastExecuted("Theme → Alabaster Light");
                        api.close();
                      }}
                    />
                  </Command.Group>
                </Command.Page>

                <Command.Page id="reviewer">
                  <Command.Group heading="Maintainers">
                    <Command.Item
                      value="rev-divine"
                      label="Divine Sam"
                      meta="Owner"
                      icon={
                        <UserCheck className="h-4 w-4" strokeWidth={1.5} />
                      }
                      onSelect={(_, api) => {
                        setLastExecuted("Assigned reviewer → Divine Sam");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="rev-kds"
                      label="KDS Studio"
                      meta="Design"
                      icon={
                        <UserCheck className="h-4 w-4" strokeWidth={1.5} />
                      }
                      onSelect={(_, api) => {
                        setLastExecuted("Assigned reviewer → KDS Studio");
                        api.close();
                      }}
                    />
                    <Command.Item
                      value="rev-core"
                      label="Core Maintainer"
                      meta="Systems"
                      icon={
                        <UserCheck className="h-4 w-4" strokeWidth={1.5} />
                      }
                      onSelect={(_, api) => {
                        setLastExecuted("Assigned reviewer → Core Maintainer");
                        api.close();
                      }}
                    />
                  </Command.Group>
                </Command.Page>

                <Command.Empty />
              </Command.List>
              <Command.Footer />
            </Command.Dialog>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Embedded Inline Command Surface */}
          <ShowcaseCard
            title="Embedded Inline Command Surface"
            description="Standalone command palette mounted directly inside a Bento card with live group pruning and nested branch switching."
            code={INLINE_SURFACE_CODE}
            codeFilename="embedded-command-surface.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Command.Root onStatsChange={setInlineTelemetry}>
                <Command.Input placeholder="Filter workspace commands..." />
                <Command.List className="max-h-[236px]">
                  <Command.Page id="root">
                    <Command.Group heading="Workspace">
                      <Command.Item
                        value="telemetry"
                        label="Search Telemetry"
                        icon={<Terminal className="h-4 w-4" strokeWidth={1.5} />}
                        shortcut={["G", "T"]}
                        onSelect={() => setActiveBranch((b) => b)}
                      />
                      <Command.Item
                        value="build-logs"
                        label="Open Build Logs"
                        icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                        shortcut={["⌘", "L"]}
                      />
                      <Command.Item
                        value="switch-branch"
                        label="Switch Branch…"
                        keywords={["git", "checkout", "branch"]}
                        icon={
                          <GitBranch className="h-4 w-4" strokeWidth={1.5} />
                        }
                        meta={activeBranch}
                        onSelect={(_, api) => api.pushPage("branch", "Branch")}
                      />
                    </Command.Group>

                    <Command.Separator />

                    <Command.Group heading="Deploy">
                      <Command.Item
                        value="promote-prod"
                        label="Promote to Production"
                        icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      />
                      <Command.Item
                        value="rollback-canary"
                        label="Rollback Canary"
                        icon={<Compass className="h-4 w-4" strokeWidth={1.5} />}
                      />
                    </Command.Group>
                  </Command.Page>

                  <Command.Page id="branch">
                    <Command.Group heading="Branches">
                      {[
                        { id: "main", label: "main", meta: "default" },
                        {
                          id: "feat/overlays",
                          label: "feat/overlays",
                          meta: "2 ahead",
                        },
                        {
                          id: "release/v4.0",
                          label: "release/v4.0",
                          meta: "protected",
                        },
                      ].map((br) => (
                        <Command.Item
                          key={br.id}
                          value={br.id}
                          label={br.label}
                          meta={br.meta}
                          icon={
                            <GitBranch
                              className="h-4 w-4"
                              strokeWidth={1.5}
                            />
                          }
                          onSelect={(_, api) => {
                            setActiveBranch(br.label);
                            api.popPage();
                          }}
                        />
                      ))}
                    </Command.Group>
                  </Command.Page>

                  <Command.Empty />
                </Command.List>
                <Command.Footer />
              </Command.Root>

              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Active branch:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {activeBranch}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Quick-Actions */}
          <ShowcaseCard
            title="Focal Accent Quick-Actions"
            description="Single focal accent command surface with subtle left active-row indicator, accent ring, and non-shifting async hairline shimmer."
            code={ACCENT_SURFACE_CODE}
            codeFilename="accent-quick-actions.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Command.Root variant="accent" loading={accentLoading}>
                <Command.Input placeholder="Run quick action..." />
                <Command.List className="max-h-[236px]">
                  <Command.Group heading="Quick Actions">
                    <Command.Item
                      value="rebuild-registry"
                      label="Rebuild Open-Code Registry"
                      keywords={["json", "manifest", "build"]}
                      icon={<Layers className="h-4 w-4" strokeWidth={1.5} />}
                      shortcut={["⌘", "B"]}
                      onSelect={() =>
                        setSelectedQuickAction("Rebuild Open-Code Registry")
                      }
                    />
                    <Command.Item
                      value="switch-alabaster"
                      label="Switch to Alabaster Light"
                      keywords={["theme", "light"]}
                      icon={<Sparkles className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={() => {
                        setTheme("light");
                        setSelectedQuickAction("Switch to Alabaster Light");
                      }}
                    />
                    <Command.Item
                      value="inspect-tokens"
                      label="Inspect Surface Tokens"
                      keywords={["css", "obsidian", "color"]}
                      icon={<Terminal className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={() =>
                        setSelectedQuickAction("Inspect Surface Tokens")
                      }
                    />
                    <Command.Item
                      value="export-reel"
                      label="Export 60fps Social Reel"
                      keywords={["video", "mp4", "gif"]}
                      icon={<Rocket className="h-4 w-4" strokeWidth={1.5} />}
                      onSelect={() =>
                        setSelectedQuickAction("Export 60fps Social Reel")
                      }
                    />
                  </Command.Group>
                  <Command.Empty />
                </Command.List>
                <Command.Footer />
              </Command.Root>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <p>
                  Selected:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {selectedQuickAction}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={triggerAccentAsync}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <Loader2
                    className={cn(
                      "h-3.5 w-3.5",
                      accentLoading && "animate-spin"
                    )}
                    strokeWidth={1.5}
                  />
                  <span>{accentLoading ? "Streaming…" : "Simulate async"}</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Shortcut Keycaps & Live Engine Telemetry */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Shortcut Keycaps & Live Engine Telemetry"
            description="Reusable milled keyboard chord caps paired with live telemetry subscribed from the embedded Command engine."
            code={TELEMETRY_CHORDS_CODE}
            codeFilename="shortcut-keycaps.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SHORTCUT_PATTERNS.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--ui-card)] px-4 py-3 shadow-[var(--ui-input-shadow)]"
                  >
                    <span className="text-[13px] font-medium text-[var(--ui-fg-secondary)]">
                      {item.label}
                    </span>
                    <Command.Shortcut keys={item.keys} />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[var(--ui-hairline)] pt-4 sm:grid-cols-4 tabular-nums">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                    Active ID
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                    {inlineTelemetry.activeValue ?? "null"}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                    Page Stack
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                    {inlineTelemetry.pages.length > 0
                      ? `root / ${inlineTelemetry.pages.join(" / ")}`
                      : "root"}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                    Visible Matches
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                    {inlineTelemetry.visibleCount}
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                    Query
                  </span>
                  <span className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                    {inlineTelemetry.query
                      ? `"${inlineTelemetry.query}"`
                      : '""'}
                  </span>
                </div>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        {/* CLI Installation & Open-Code Source */}
        <InstallSection items={registryItems} defaultItem="command-palette" />
      </div>
    </WorkbenchShell>
  );
}
