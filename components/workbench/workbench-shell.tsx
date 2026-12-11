"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Menu, Moon, Sun, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_TRANSITION } from "@/lib/motion";
import {
  useUISystem,
  type UIDensity,
  type UITheme,
} from "@/components/providers/ui-system-provider";

interface NavItem {
  label: string;
  href?: string;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    group: "Controls",
    items: [
      { label: "Slider Suite", href: "/components/slider" },
      { label: "Date & Time Picker", href: "/components/date-picker" },
      { label: "Combobox & Select", href: "/components/combobox" },
      { label: "Number Stepper", href: "/components/number-stepper" },
    ],
  },
  {
    group: "Overlays",
    items: [
      { label: "Command Palette", href: "/components/command-palette" },
      { label: "Context & Dropdown", href: "/components/context-dropdown" },
      { label: "Adaptive Drawer", href: "/components/adaptive-drawer" },
      { label: "Accordion & Tree", href: "/components/accordion-tree" },
    ],
  },
  {
    group: "Data",
    items: [
      { label: "Data Table", href: "/components/data-table" },
      { label: "Toast Stack", href: "/components/toast-stack" },
      { label: "Sparkline Chart", href: "/components/sparkline-chart" },
      { label: "Split Pane", href: "/components/split-pane" },
    ],
  },
];

const DENSITY_OPTIONS: ReadonlyArray<{ value: UIDensity; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "default", label: "Default" },
  { value: "comfortable", label: "Comfort" },
];

const ROUTE_BREADCRUMBS: Record<string, string> = {
  "/": "Overview",
  "/components/slider": "Controls / Slider Suite",
  "/components/date-picker": "Controls / Date & Time Picker",
  "/components/combobox": "Controls / Combobox & Select",
  "/components/number-stepper": "Controls / Number Stepper",
  "/components/command-palette": "Overlays / Command Palette",
  "/components/context-dropdown": "Overlays / Context & Dropdown",
  "/components/adaptive-drawer": "Overlays / Adaptive Drawer",
  "/components/accordion-tree": "Overlays / Accordion & Tree",
  "/components/data-table": "Data / Data Table",
  "/components/toast-stack": "Data / Toast Stack",
  "/components/sparkline-chart": "Data / Sparkline Chart",
  "/components/split-pane": "Data / Split Pane",
};

export interface WorkbenchShellProps {
  activePath?: string;
  breadcrumb?: string;
  children: React.ReactNode;
}

function SidebarContent({
  activePath,
  onNavigate,
}: {
  activePath: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex flex-col gap-7">
      {/* Calm Monochrome Brand Header */}
      <Link
        href="/"
        onClick={onNavigate}
        className="flex items-baseline justify-between rounded-[12px] px-3.5 pt-1 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
      >
        <span className="text-[15px] font-medium tracking-[0.06px] text-[var(--ui-fg)]">
          M-Chrome UI
        </span>
        <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
          v4.0
        </span>
      </Link>

      {/* Top-Level Overview + Category Navigation */}
      <div className="flex flex-col gap-6">
        <div>
          <Link
            href="/"
            onClick={onNavigate}
            aria-current={activePath === "/" ? "page" : undefined}
            className={cn(
              "block rounded-[14px] px-3.5 py-2.5 text-[14px] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
              "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
              activePath === "/"
                ? "bg-[var(--ui-tile)] ui-bento-surface font-medium text-[var(--ui-fg)]"
                : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
            )}
          >
            Overview
          </Link>
        </div>

        <nav aria-label="Component catalog" className="flex flex-col gap-6">
          {NAV_GROUPS.map((section) => (
            <div key={section.group} className="flex flex-col gap-1">
              <div className="px-3.5 pb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ui-fg-muted)]">
                {section.group}
              </div>
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const isActive = item.href === activePath;
                  if (item.href) {
                    return (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "block rounded-[14px] px-3.5 py-2.5 text-[14px] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                            "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                            isActive
                              ? "bg-[var(--ui-tile)] ui-bento-surface font-medium text-[var(--ui-fg)]"
                              : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
                          )}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  }

                  return (
                    <li key={item.label}>
                      <span
                        aria-disabled="true"
                        className="block cursor-default select-none px-3.5 py-2 text-[14px] text-[var(--ui-fg-disabled)]"
                      >
                        {item.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function WorkbenchShell({
  activePath,
  breadcrumb,
  children,
}: WorkbenchShellProps) {
  const pathname = usePathname();
  const resolvedPath = activePath ?? pathname ?? "/";
  const resolvedBreadcrumb =
    breadcrumb ?? ROUTE_BREADCRUMBS[resolvedPath] ?? "Overview";

  const {
    theme,
    setTheme,
    density,
    setDensity,
    accentPreset,
    setAccentPresetById,
    presets,
  } = useUISystem();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [accentOpen, setAccentOpen] = useState(false);
  const accentContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!accentOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        accentContainerRef.current &&
        !accentContainerRef.current.contains(e.target as Node)
      ) {
        setAccentOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAccentOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accentOpen]);

  const themeOptions: ReadonlyArray<{
    value: UITheme;
    label: string;
    Icon: typeof Moon;
  }> = [
    { value: "dark", label: "Obsidian", Icon: Moon },
    { value: "light", label: "Alabaster", Icon: Sun },
  ];

  const activeAccentHex =
    theme === "dark" ? accentPreset.dark : accentPreset.light;

  return (
    <div className="flex min-h-screen gap-[24px] bg-[var(--ui-bg)] p-[16px] text-[var(--ui-fg)] xl:gap-[32px] xl:p-[24px]">
      {/* Floating Inset Desktop Sidebar */}
      <aside className="sticky top-[24px] hidden h-[calc(100vh-48px)] w-[256px] shrink-0 flex-col overflow-y-auto rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[20px] lg:flex">
        <SidebarContent activePath={resolvedPath} />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-[var(--ui-z-drawer)] lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: UI_TRANSITION.overlay }}
              exit={{ opacity: 0, transition: UI_TRANSITION.overlayExit }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[var(--ui-scrim)] backdrop-blur-xs"
            />
            <motion.aside
              initial={shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={{
                ...(shouldReduceMotion ? { opacity: 1 } : { x: 0 }),
                transition: UI_TRANSITION.overlay,
              }}
              exit={{
                ...(shouldReduceMotion ? { opacity: 0 } : { x: "-100%" }),
                transition: UI_TRANSITION.overlayExit,
              }}
              className="fixed inset-y-4 left-4 w-[264px] overflow-y-auto rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[20px]"
            >
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-[var(--ui-fg-muted)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent
                activePath={resolvedPath}
                onNavigate={() => setMobileOpen(false)}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Right Column */}
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--ui-grid-gap)]">
        {/* Borderless Floating Top Utility Strip */}
        <header className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-4 pt-1">
          {/* Left: Mobile Drawer Trigger + Quiet Breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ui-track)] text-[var(--ui-fg-secondary)] transition-colors hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
              {resolvedBreadcrumb}
            </span>
          </div>

          {/* Right: Floating Pill Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Theme Segmented Toggle */}
            <div
              role="group"
              aria-label="Theme mode"
              className="relative flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
            >
              {themeOptions.map(({ value, label, Icon }) => {
                const active = theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTheme(value)}
                    aria-pressed={active}
                    className={cn(
                      "relative z-10 flex h-8 items-center gap-1.5 rounded-[100px] px-3 text-[13px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                      "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                      active
                        ? "text-[var(--ui-fg)]"
                        : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="workbench-theme-pill"
                        transition={UI_TRANSITION.base}
                        className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                      />
                    ) : null}
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Density Segmented Toggle */}
            <div
              role="group"
              aria-label="Density scale"
              className="relative hidden items-center rounded-[100px] bg-[var(--ui-track)] p-[4px] md:flex"
            >
              {DENSITY_OPTIONS.map((opt) => {
                const active = density === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDensity(opt.value)}
                    aria-pressed={active}
                    className={cn(
                      "relative z-10 flex h-8 items-center rounded-[100px] px-3 text-[13px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                      "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                      active
                        ? "text-[var(--ui-fg)]"
                        : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                    )}
                  >
                    {active ? (
                      <motion.span
                        layoutId="workbench-density-pill"
                        transition={UI_TRANSITION.base}
                        className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                      />
                    ) : null}
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Compact Accent Popover Pill */}
            <div ref={accentContainerRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accentOpen}
                onClick={() => setAccentOpen((prev) => !prev)}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-[100px] bg-[var(--ui-track)] px-3.5 text-[13px] font-medium text-[var(--ui-fg-secondary)]",
                  "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)] outline-none",
                  "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: activeAccentHex }}
                />
                <span>Accent</span>
              </button>

              <AnimatePresence>
                {accentOpen ? (
                  <motion.div
                    role="menu"
                    aria-label="Accent color presets"
                    initial={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 4, scale: 0.97 }
                    }
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: UI_TRANSITION.fast,
                    }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0, transition: UI_TRANSITION.fastExit }
                        : {
                            opacity: 0,
                            y: 4,
                            scale: 0.97,
                            transition: UI_TRANSITION.fastExit,
                          }
                    }
                    className="ui-overlay-surface absolute right-0 top-full z-[var(--ui-z-popover)] mt-2 w-44 p-1.5"
                  >
                    {presets.map((preset) => {
                      const active = accentPreset.id === preset.id;
                      const swatch =
                        theme === "dark" ? preset.dark : preset.light;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            setAccentPresetById(preset.id);
                            setAccentOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between rounded-[var(--ui-radius-sm)] px-3 py-2 text-[13px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                            active
                              ? "bg-[var(--ui-tile)] text-[var(--ui-fg)]"
                              : "text-[var(--ui-fg-secondary)] hover:bg-[var(--ui-tile)] hover:text-[var(--ui-fg)]"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: swatch }}
                            />
                            <span>{preset.name}</span>
                          </span>
                          {active ? (
                            <Check className="h-3.5 w-3.5 text-[var(--ui-fg-muted)]" />
                          ) : null}
                        </button>
                      );
                    })}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Main Fluid Canvas */}
        <main className="mx-auto w-full max-w-[1160px] flex-1 pb-10">
          {children}
        </main>
      </div>
    </div>
  );
}
