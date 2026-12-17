"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_TRANSITION } from "@/lib/motion";
import type { RegistryItem } from "@/lib/registry";
import { CodeBlock, type CodeLanguage } from "@/components/workbench/code-block";

type InstallTab = "cli" | "manual";
type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

const PACKAGE_MANAGERS: readonly PackageManager[] = [
  "pnpm",
  "npm",
  "yarn",
  "bun",
];

const SHORT_ITEM_LABELS: Record<string, string> = {
  slider: "Slider",
  "radial-slider": "Radial Slider",
  "slider-suite": "Full Suite",
  calendar: "Calendar",
  "date-picker": "Date Picker",
  "time-slot-picker": "Time Slots",
  "date-time-suite": "Full Suite",
  select: "Select",
  combobox: "Combobox",
  "combobox-suite": "Full Suite",
  "number-stepper": "Number Stepper",
  "command-palette": "Command Palette",
  "dropdown-menu": "Dropdown Menu",
  "context-menu": "Context Menu",
  "menu-suite": "Full Suite",
  drawer: "Adaptive Drawer",
  accordion: "Accordion",
  "tree-view": "Tree View",
  "disclosure-suite": "Full Suite",
  "data-table": "Data Table",
  toast: "Toast Stack",
  sparkline: "Sparkline",
  "split-pane": "Split Pane",
  tokens: "Tokens",
};

function getShortItemLabel(item: RegistryItem): string {
  return SHORT_ITEM_LABELS[item.name] ?? item.title;
}

function getShortFilename(filePath: string): string {
  return filePath.split("/").pop() ?? filePath;
}

function inferCodeLanguage(filePath: string): CodeLanguage {
  if (filePath.endsWith(".css")) return "css";
  if (filePath.endsWith(".tsx")) return "tsx";
  if (filePath.endsWith(".ts")) return "ts";
  if (filePath.endsWith(".json")) return "json";
  return "tsx";
}

function buildCliCommand(
  pm: PackageManager,
  baseUrl: string,
  itemName: string
): string {
  const url = `${baseUrl}/r/${itemName}.json`;
  switch (pm) {
    case "pnpm":
      return `pnpm dlx shadcn@latest add ${url}`;
    case "npm":
      return `npx shadcn@latest add ${url}`;
    case "yarn":
      return `yarn dlx shadcn@latest add ${url}`;
    case "bun":
      return `bunx --bun shadcn@latest add ${url}`;
  }
}

function buildDepsCommand(pm: PackageManager, deps: string[]): string {
  const list = deps.join(" ");
  switch (pm) {
    case "pnpm":
      return `pnpm add ${list}`;
    case "npm":
      return `npm install ${list}`;
    case "yarn":
      return `yarn add ${list}`;
    case "bun":
      return `bun add ${list}`;
  }
}

export interface InstallSectionProps {
  /** Registry items relevant to this component page */
  items: RegistryItem[];
  /** Default selected item name */
  defaultItem?: string;
  /** Optional title override */
  title?: string;
  /** Optional subtitle override */
  description?: string;
}

export function InstallSection({
  items,
  defaultItem,
  title = "Installation & Source",
  description = "Install directly via CLI into your repository or copy the standalone source files.",
}: InstallSectionProps) {
  const instanceId = useId();
  const shouldReduceMotion = useReducedMotion();

  const [tab, setTab] = useState<InstallTab>("cli");
  const [pm, setPm] = useState<PackageManager>("pnpm");
  const [selectedName, setSelectedName] = useState<string>(
    defaultItem ?? items[0]?.name ?? ""
  );
  const [selectedFileIndex, setSelectedFileIndex] = useState<number>(0);
  const [originUrl, setOriginUrl] = useState<string>(
    process.env.NEXT_PUBLIC_REGISTRY_URL?.replace(/\/$/, "") ||
      "http://localhost:3000"
  );

  useEffect(() => {
    const envUrl = process.env.NEXT_PUBLIC_REGISTRY_URL?.replace(/\/$/, "");
    if (envUrl) {
      setOriginUrl(envUrl);
    } else if (typeof window !== "undefined" && window.location.origin) {
      setOriginUrl(window.location.origin);
    }
  }, []);

  const selectedItem = useMemo(
    () => items.find((item) => item.name === selectedName) ?? items[0],
    [items, selectedName]
  );

  useEffect(() => {
    setSelectedFileIndex(0);
  }, [selectedItem?.name]);

  if (!selectedItem) {
    return null;
  }

  const hasTokensItem = items.some((item) => item.name === "tokens");
  const activeFile =
    selectedItem.files[selectedFileIndex] ?? selectedItem.files[0];

  const cliCommand = buildCliCommand(pm, originUrl, selectedItem.name);

  return (
    <section
      aria-labelledby={`${instanceId}-title`}
      className="isolate flex flex-col gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]"
    >
      {/* Header Row */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h2
            id={`${instanceId}-title`}
            className="text-[24px] font-medium leading-[1.30] tracking-[0.06px] text-[var(--ui-fg)]"
          >
            {title}
          </h2>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            {description}
          </p>
        </div>

        {/* CLI | Manual Segmented Pill Switch */}
        <div
          role="tablist"
          aria-label="Installation method"
          className="relative flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
        >
          {(
            [
              { id: "cli", label: "CLI" },
              { id: "manual", label: "Manual" },
            ] as const
          ).map((mode) => {
            const active = tab === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(mode.id)}
                className={cn(
                  "relative z-10 flex h-8 items-center rounded-[100px] px-4 text-[13px] font-medium",
                  "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                  "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                  active
                    ? "text-[var(--ui-fg)]"
                    : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId={`install-mode-${instanceId}`}
                    transition={UI_TRANSITION.base}
                    className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                  />
                ) : null}
                {mode.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Recessed Nested Stage */}
      <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
        {/* Top Control Bar: Registry Item Selector + Package Manager Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {items.length > 1 ? (
            <div
              role="group"
              aria-label="Registry package"
              className="relative flex flex-wrap items-center gap-1.5 rounded-2xl bg-[var(--ui-track)] p-2 sm:gap-1 sm:rounded-full sm:p-[4px]"
            >
              {items.map((item) => {
                const active = item.name === selectedItem.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedName(item.name)}
                    className={cn(
                      "relative z-10 inline-flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium sm:h-8 sm:px-3.5 sm:text-[13px]",
                      "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                      "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                      active
                        ? "text-[var(--ui-fg)]"
                        : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId={`install-item-${instanceId}`}
                        transition={UI_TRANSITION.base}
                        className="absolute inset-0 -z-10 rounded-full bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                      />
                    ) : null}
                    {getShortItemLabel(item)}
                  </button>
                );
              })}
            </div>
          ) : (
            <span className="text-[14px] font-medium text-[var(--ui-fg-secondary)]">
              {selectedItem.title}
            </span>
          )}

          {/* Package Manager Pill Switcher */}
          <div
            role="group"
            aria-label="Package manager"
            className="relative flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
          >
            {PACKAGE_MANAGERS.map((manager) => {
              const active = pm === manager;
              return (
                <button
                  key={manager}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPm(manager)}
                  className={cn(
                    "relative z-10 flex h-8 items-center rounded-[100px] px-3 font-mono text-[12px] font-medium",
                    "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                    "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                    active
                      ? "text-[var(--ui-fg)]"
                      : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId={`install-pm-${instanceId}`}
                      transition={UI_TRANSITION.base}
                      className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                    />
                  ) : null}
                  {manager}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Body */}
        <AnimatePresence mode="wait" initial={false}>
          {tab === "cli" ? (
            <motion.div
              key="cli"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
              exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-2">
                <CodeBlock
                  code={cliCommand}
                  language="bash"
                  showLineNumbers={false}
                />
                <p className="px-1 text-[12px] text-[var(--ui-fg-muted)]">
                  Serving live from your active origin — updates automatically
                  when deployed.
                </p>
              </div>

              {/* Quiet 2-Column Info Footer */}
              <div className="grid grid-cols-1 gap-5 border-t border-[var(--ui-hairline)] pt-4 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                      Files written ({selectedItem.files.length})
                    </span>
                    <a
                      href={`/r/${selectedItem.name}.json`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] text-[var(--ui-fg-secondary)] underline decoration-[var(--ui-hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--ui-fg)]"
                    >
                      <span>Inspect raw JSON</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <ul className="flex flex-col gap-1 font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                    {selectedItem.files.map((file) => (
                      <li key={file.target}>{file.target}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col justify-between gap-2">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                      Theme tokens
                    </span>
                    <p className="text-[13px] leading-relaxed text-[var(--ui-fg-muted)]">
                      Import <code className="font-mono text-[var(--ui-fg-secondary)]">styles/tokens.css</code> once in your root layout for Obsidian Dark &amp; Warm Alabaster theme parity.
                    </p>
                  </div>
                  {hasTokensItem && selectedItem.name !== "tokens" ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedName("tokens")}
                        className="text-[12px] font-medium text-[var(--ui-fg-secondary)] underline decoration-[var(--ui-hairline-strong)] underline-offset-4 transition-colors hover:text-[var(--ui-fg)]"
                      >
                        Switch to Tokens package →
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="manual"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
              exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
              className="flex flex-col gap-5"
            >
              {/* Step 1: Peer Dependencies */}
              <div className="flex flex-col gap-2">
                <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                  1. Install peer dependencies
                </span>
                {selectedItem.dependencies.length > 0 ? (
                  <CodeBlock
                    code={buildDepsCommand(pm, selectedItem.dependencies)}
                    language="bash"
                    showLineNumbers={false}
                  />
                ) : (
                  <p className="text-[13px] text-[var(--ui-fg-muted)]">
                    Zero external dependencies required.
                  </p>
                )}
              </div>

              {/* Step 2: Copy Source Files */}
              <div className="flex flex-col gap-3">
                <span className="text-[12px] font-medium uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                  2. Copy source files
                </span>

                {/* Scrollable File Selector Pills */}
                <div
                  role="tablist"
                  aria-label="Source files"
                  className="flex items-center gap-1 overflow-x-auto rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                >
                  {selectedItem.files.map((file, idx) => {
                    const active = idx === selectedFileIndex;
                    return (
                      <button
                        key={file.target}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedFileIndex(idx)}
                        className={cn(
                          "relative z-10 shrink-0 rounded-[100px] px-3 py-1.5 font-mono text-[12px] font-medium",
                          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                          "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                          active
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {getShortFilename(file.target)}
                      </button>
                    );
                  })}
                </div>

                {activeFile ? (
                  <CodeBlock
                    code={activeFile.content}
                    language={inferCodeLanguage(activeFile.target)}
                    filename={activeFile.target}
                    allowDownload={true}
                    maxHeight={420}
                  />
                ) : null}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
