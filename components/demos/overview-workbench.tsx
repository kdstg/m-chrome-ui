"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Code2, Compass, Layers } from "lucide-react";
import { motion } from "motion/react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { CodeBlock } from "@/components/workbench/code-block";
import { DatePicker, RadialSlider, Slider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { UI_TRANSITION } from "@/lib/motion";
import type { DateRange } from "@/lib/date";
import type { RegistryCatalog } from "@/lib/registry";

type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

const PACKAGE_MANAGERS: readonly PackageManager[] = [
  "pnpm",
  "npm",
  "yarn",
  "bun",
];

const QUICKSTART_PRIMITIVES = [
  { name: "slider", label: "Slider" },
  { name: "radial-slider", label: "Radial Slider" },
  { name: "date-picker", label: "Date Picker" },
  { name: "calendar", label: "Calendar" },
  { name: "time-slot-picker", label: "Time Slots" },
  { name: "select", label: "Select" },
  { name: "combobox", label: "Combobox" },
  { name: "number-stepper", label: "Number Stepper" },
  { name: "command-palette", label: "Command Palette" },
] as const;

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

export interface OverviewWorkbenchProps {
  catalog: RegistryCatalog;
}

export function OverviewWorkbench({ catalog }: OverviewWorkbenchProps) {
  const quickstartId = useId();

  // Live Hero Interactive Controls
  const [heroRange, setHeroRange] = useState<number[]>([240, 1480]);
  const [outputLevel, setOutputLevel] = useState<number>(74);
  const [heroDates, setHeroDates] = useState<DateRange>({
    from: new Date(2026, 11, 8),
    to: new Date(2026, 11, 16),
  });

  // Quickstart State
  const [pm, setPm] = useState<PackageManager>("pnpm");
  const [selectedPrimitive, setSelectedPrimitive] = useState<string>("slider");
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

  const liveSuitesCount = 5;
  const livePrimitivesCount = catalog.items.filter(
    (item) =>
      item.name === "slider" ||
      item.name === "radial-slider" ||
      item.name === "calendar" ||
      item.name === "date-picker" ||
      item.name === "time-slot-picker" ||
      item.name === "select" ||
      item.name === "combobox" ||
      item.name === "number-stepper" ||
      item.name === "command-palette"
  ).length;

  const tokensCommand = buildCliCommand(pm, originUrl, "tokens");
  const primitiveCommand = buildCliCommand(pm, originUrl, selectedPrimitive);

  return (
    <WorkbenchShell activePath="/" breadcrumb="Overview">
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Section 1: Hero Bento Card */}
        <section className="isolate flex flex-col rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]">
          <div className="flex flex-col gap-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
              OPEN-CODE REACT 19 PRIMITIVES
            </span>

            <h1 className="max-w-[18ch] text-[36px] font-medium leading-[1.14] tracking-[0.06px] text-[var(--ui-fg)] md:text-[44px]">
              Quiet, milled UI primitives you actually own.
            </h1>

            <p className="max-w-[58ch] text-[16px] font-normal leading-[1.6] tracking-[0.06px] text-[var(--ui-fg-secondary)]">
              M-Chrome UI is a monochrome-first React component system built
              from first principles—zero heavy third-party wrappers, strict
              WAI-ARIA ergonomics, and first-class Obsidian Dark and Alabaster
              Light parity. Install any primitive straight into your codebase
              with one command.
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/components/slider"
                className="inline-flex h-[46px] items-center rounded-[100px] bg-[var(--ui-cta-bg)] px-6 text-[15px] font-medium text-[var(--ui-cta-fg)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-cta-bg-hover)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-card),0_0_0_4px_var(--ui-focus-ring)]"
              >
                Explore Components
              </Link>

              <a
                href="#quickstart"
                className="inline-flex h-[46px] items-center rounded-[100px] bg-[var(--ui-tile)] ui-bento-surface px-6 text-[15px] font-medium text-[var(--ui-fg)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-card),0_0_0_4px_var(--ui-focus-ring)]"
              >
                60-Second Quickstart
              </a>
            </div>
          </div>

          {/* Live Tactile Preview Strip */}
          <div className="mt-8 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              {/* Left: Live Dual-Thumb Monochrome Slider */}
              <div className="lg:col-span-5">
                <Slider.Root
                  value={heroRange}
                  onValueChange={setHeroRange}
                  min={0}
                  max={2000}
                  step={20}
                  minStepsBetweenThumbs={4}
                  formatValue={(v) => `$${v.toLocaleString()}`}
                  className="gap-3.5"
                >
                  <Slider.Header>
                    <Slider.Label>Budget Cap</Slider.Label>
                    <Slider.Value />
                  </Slider.Header>
                  <Slider.Control>
                    <Slider.Track>
                      <Slider.Range />
                    </Slider.Track>
                    <Slider.Thumb index={0} aria-label="Minimum budget cap">
                      <Slider.Tooltip visibility="dragging" />
                    </Slider.Thumb>
                    <Slider.Thumb index={1} aria-label="Maximum budget cap">
                      <Slider.Tooltip visibility="dragging" />
                    </Slider.Thumb>
                  </Slider.Control>
                </Slider.Root>
              </div>

              {/* Middle: Single Focal Accent Radial Dial */}
              <div className="flex justify-center lg:col-span-3">
                <RadialSlider.Root
                  value={outputLevel}
                  onValueChange={setOutputLevel}
                  min={0}
                  max={100}
                  step={1}
                  size={148}
                  ticks={21}
                  variant="accent"
                  label="Output"
                  formatValue={(v) => `${v}%`}
                />
              </div>

              {/* Right: Live Press-Drag-Release Range DatePicker */}
              <div className="flex flex-col gap-2 lg:col-span-4">
                <span className="text-[13px] font-medium text-[var(--ui-fg-secondary)]">
                  Schedule Window
                </span>
                <DatePicker.Root
                  mode="range"
                  numberOfMonths={2}
                  value={heroDates}
                  onValueChange={setHeroDates}
                >
                  <DatePicker.Trigger placeholder="Select dates" clearable />
                  <DatePicker.Content placement="bottom-end" />
                </DatePicker.Root>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Why M-Chrome UI Exists */}
        <section
          aria-label="Design philosophy"
          className="grid grid-cols-1 gap-[var(--ui-grid-gap)] md:grid-cols-3"
        >
          <article className="flex flex-col gap-3 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]">
            <Layers
              className="h-[18px] w-[18px] text-[var(--ui-fg-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h2 className="text-[20px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
              Luminance Over Wireframes
            </h2>
            <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
              Dark interfaces shouldn&apos;t look like flat grey grids. Surfaces
              separate through calibrated tonal depth, dual inner-shadow glass
              sheen, and a strict 90/10 monochrome rule.
            </p>
          </article>

          <article className="flex flex-col gap-3 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]">
            <Compass
              className="h-[18px] w-[18px] text-[var(--ui-fg-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h2 className="text-[20px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
              Engineered From First Principles
            </h2>
            <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
              No bloated slider or date dependencies hiding bugs underneath.
              Precision step snapping, DST-safe calendar arithmetic, polar
              deadzone math, and roving keyboard focus—written cleanly in
              TypeScript.
            </p>
          </article>

          <article className="flex flex-col gap-3 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]">
            <Code2
              className="h-[18px] w-[18px] text-[var(--ui-fg-secondary)]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h2 className="text-[20px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
              Full Source Ownership
            </h2>
            <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
              Install via the shadcn-compatible CLI or copy individual files
              directly into your repo. Every component consumes{" "}
              <code className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
                --ui-*
              </code>{" "}
              CSS variables so you can retheme or customize without fighting a
              black box.
            </p>
          </article>
        </section>

        {/* Section 3: Live Component Library */}
        <section
          aria-label="Available primitives"
          className="flex flex-col gap-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 px-1">
            <h2 className="text-[24px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
              Available Primitives
            </h2>
            <span className="font-mono text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
              {livePrimitivesCount} primitives · {liveSuitesCount} suites live
            </span>
          </div>

          <div className="grid grid-cols-1 gap-[var(--ui-grid-gap)] md:grid-cols-2">
            <Link
              href="/components/slider"
              className="group flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:-translate-y-0.5 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
                    Slider Suite
                  </h3>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ui-fg)]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
                  Linear, dual-thumb range, interactive ticks, vertical channels,
                  bidirectional synced inputs, and concentric rotary dials.
                </p>
              </div>
              <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                Slider · RadialSlider
              </span>
            </Link>

            <Link
              href="/components/date-picker"
              className="group flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:-translate-y-0.5 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
                    Date &amp; Time Picker
                  </h3>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ui-fg)]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
                  Single and dual-month calendars with press-drag-release
                  ranges, endpoint resizing, blackout guards, portal popovers,
                  and time-slot grids.
                </p>
              </div>
              <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                Calendar · DatePicker · TimeSlotPicker
              </span>
            </Link>

            <Link
              href="/components/combobox"
              className="group flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:-translate-y-0.5 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
                    Combobox &amp; Select
                  </h3>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ui-fg)]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
                  Typeahead listboxes and searchable single or multi-select
                  comboboxes with subsequence fuzzy ranking, milled chips, and
                  inline creation.
                </p>
              </div>
              <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                Select · Combobox
              </span>
            </Link>

            <Link
              href="/components/number-stepper"
              className="group flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:-translate-y-0.5 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
                    Number Stepper
                  </h3>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ui-fg)]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
                  Exact-decimal spinbuttons with hold-to-accelerate physics,
                  horizontal label scrubbing, wheel tuning, and boundary detent
                  feedback.
                </p>
              </div>
              <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                NumberStepper
              </span>
            </Link>

            <Link
              href="/components/command-palette"
              className="group flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:-translate-y-0.5 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)] md:col-span-2"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <h3 className="text-[22px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
                      Command Palette
                    </h3>
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                      Overlays
                    </span>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 text-[var(--ui-fg-muted)] transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ui-fg)]"
                    strokeWidth={1.5}
                  />
                </div>
                <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
                  Global ⌘K smoked-glass modal and inline command surface with
                  subsequence fuzzy matching, nested sub-page stacks, milled
                  shortcut keycaps, and zero-shift scroll locking.
                </p>
              </div>
              <span className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                Command · Command.Dialog
              </span>
            </Link>
          </div>

          {/* Quiet Up Next Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-card)] ui-bento-surface p-6">
            <span className="text-[13px] font-medium text-[var(--ui-fg-secondary)]">
              Up Next
            </span>
            <span className="text-[14px] text-[var(--ui-fg-muted)]">
              Context &amp; Dropdown · Adaptive Drawer · Data Table
            </span>
          </div>
        </section>

        {/* Section 4: 60-Second Quickstart Bento Card */}
        <section
          id="quickstart"
          className="isolate flex scroll-mt-6 flex-col gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]"
        >
          <header className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[24px] font-medium leading-[1.3] tracking-[0.06px] text-[var(--ui-fg)]">
              Start Using M-Chrome UI
            </h2>

            {/* Package Manager Pill Switch */}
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
                        layoutId={`overview-pm-${quickstartId}`}
                        transition={UI_TRANSITION.base}
                        className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                      />
                    ) : null}
                    {manager}
                  </button>
                );
              })}
            </div>
          </header>

          <div className="flex flex-col gap-6 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
            {/* Step 1: Tokens */}
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[14px] font-medium text-[var(--ui-fg)]">
                  1. Install the theme tokens once
                </span>
                <span className="text-[13px] text-[var(--ui-fg-muted)]">
                  Import{" "}
                  <code className="font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                    styles/tokens.css
                  </code>{" "}
                  in your root layout
                </span>
              </div>
              <CodeBlock
                code={tokensCommand}
                language="bash"
                showLineNumbers={false}
              />
            </div>

            {/* Step 2: Add Any Primitive */}
            <div className="flex flex-col gap-3 border-t border-[var(--ui-hairline)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[14px] font-medium text-[var(--ui-fg)]">
                  2. Add any primitive directly to your repo
                </span>

                <div
                  role="group"
                  aria-label="Select primitive"
                  className="relative flex flex-wrap items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                >
                  {QUICKSTART_PRIMITIVES.map((item) => {
                    const active = selectedPrimitive === item.name;
                    return (
                      <button
                        key={item.name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedPrimitive(item.name)}
                        className={cn(
                          "relative z-10 flex h-7 items-center rounded-[100px] px-3 text-[12px] font-medium",
                          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                          "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                          active
                            ? "text-[var(--ui-fg)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {active ? (
                          <motion.span
                            layoutId={`overview-prim-${quickstartId}`}
                            transition={UI_TRANSITION.base}
                            className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                          />
                        ) : null}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <CodeBlock
                code={primitiveCommand}
                language="bash"
                showLineNumbers={false}
              />
            </div>
          </div>
        </section>
      </div>
    </WorkbenchShell>
  );
}
