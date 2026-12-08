"use client";

import React, { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import { Combobox, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { RegistryItem } from "@/lib/registry";

const INITIAL_STACK_TAGS = [
  "TypeScript",
  "React 19",
  "Next.js",
  "Rust",
  "Tailwind CSS",
  "PostgreSQL",
  "Prisma",
  "Django",
  "Python",
  "WebAssembly",
  "GraphQL",
  "Docker",
  "Redis",
  "motion/react",
];

const MODEL_ITEMS = [
  {
    value: "obsidian-pro",
    label: "Obsidian Pro",
    monogram: "OP",
    role: "High-precision reasoning · 200k context",
    disabled: false,
  },
  {
    value: "alabaster-fast",
    label: "Alabaster Flash",
    monogram: "AF",
    role: "Low-latency edge routing · 80k context",
    disabled: false,
  },
  {
    value: "monolith-embed",
    label: "Monolith Embed",
    monogram: "ME",
    role: "Dense semantic vectors · 3072d",
    disabled: false,
  },
  {
    value: "cobalt-vision",
    label: "Cobalt Vision",
    monogram: "CV",
    role: "Scheduled maintenance · offline",
    disabled: true,
  },
] as const;

const MULTI_STACK_CODE = `import { useState } from "react";
import { Combobox } from "@/components/ui/combobox";

const INITIAL_TAGS = [
  "TypeScript", "React 19", "Next.js", "Rust", "Tailwind CSS",
  "PostgreSQL", "Prisma", "Django", "Python", "WebAssembly",
  "GraphQL", "Docker", "Redis", "motion/react",
];

export function StackTagCombobox() {
  const [tags, setTags] = useState(INITIAL_TAGS);
  const [selected, setSelected] = useState<string[]>(["TypeScript", "Next.js"]);

  return (
    <Combobox.Root
      mode="multiple"
      creatable
      value={selected}
      onValueChange={setSelected}
      onCreateOption={(next) => setTags((prev) => [...prev, next])}
    >
      <Combobox.Control>
        <Combobox.Chips />
        <Combobox.Input placeholder="Filter or create tags..." />
        <Combobox.Clear />
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        <Combobox.List>
          {tags.map((tag) => (
            <Combobox.Item key={tag} value={tag} label={tag}>
              <Combobox.Highlight />
            </Combobox.Item>
          ))}
          <Combobox.Create />
          <Combobox.Empty />
        </Combobox.List>
      </Combobox.Content>
    </Combobox.Root>
  );
}`;

const REGION_SELECT_CODE = `import { useState } from "react";
import { Select } from "@/components/ui/select";

export function RegionSelectExample() {
  const [region, setRegion] = useState<string | null>("fra1");

  return (
    <Select.Root value={region} onValueChange={setRegion}>
      <Select.Trigger>
        <Select.Value placeholder="Choose edge region" />
      </Select.Trigger>
      <Select.Content>
        <Select.Group>
          <Select.Label>Americas</Select.Label>
          <Select.Item value="iad1" meta="14 ms">Washington, D.C. · iad1</Select.Item>
          <Select.Item value="sfo1" meta="46 ms">San Francisco · sfo1</Select.Item>
          <Select.Item value="gru1" meta="Maint." disabled>São Paulo · gru1</Select.Item>
        </Select.Group>
        <Select.Separator />
        <Select.Group>
          <Select.Label>Europe</Select.Label>
          <Select.Item value="fra1" meta="28 ms">Frankfurt · fra1</Select.Item>
          <Select.Item value="lhr1" meta="31 ms">London · lhr1</Select.Item>
        </Select.Group>
        <Select.Separator />
        <Select.Group>
          <Select.Label>Asia-Pacific</Select.Label>
          <Select.Item value="hnd1" meta="94 ms">Tokyo · hnd1</Select.Item>
        </Select.Group>
      </Select.Content>
    </Select.Root>
  );
}`;

const ACCENT_PICKER_CODE = `import { useState } from "react";
import { Combobox } from "@/components/ui/combobox";

export function AccentCommandPicker() {
  const [model, setModel] = useState<string | null>("obsidian-pro");

  return (
    <Combobox.Root variant="accent" value={model} onValueChange={setModel}>
      <Combobox.Control>
        <Combobox.Input placeholder="Choose deployment model..." />
        <Combobox.Clear />
        <Combobox.Trigger />
      </Combobox.Control>
      <Combobox.Content>
        <Combobox.List>
          <Combobox.Item
            value="obsidian-pro"
            label="Obsidian Pro"
            description="High-precision reasoning · 200k context"
          />
          <Combobox.Item
            value="alabaster-fast"
            label="Alabaster Flash"
            description="Low-latency edge routing · 80k context"
          />
        </Combobox.List>
      </Combobox.Content>
    </Combobox.Root>
  );
}`;

const FORM_COMBOBOX_CODE = `import { useState } from "react";
import { Combobox } from "@/components/ui/combobox";
import { Select } from "@/components/ui/select";

export function FormProfileFields() {
  const [role, setRole] = useState<string | null>("design-engineer");
  const [timezone, setTimezone] = useState<string | null>("utc+1");

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Combobox.Root name="role" value={role} onValueChange={setRole}>
        <Combobox.Control>
          <Combobox.Input placeholder="Select role..." />
          <Combobox.Clear />
          <Combobox.Trigger />
        </Combobox.Control>
        <Combobox.Content>
          <Combobox.List>
            <Combobox.Item value="design-engineer" label="Design Engineer" />
            <Combobox.Item value="frontend-architect" label="Frontend Architect" />
            <Combobox.Item value="systems-lead" label="Systems Lead" />
          </Combobox.List>
        </Combobox.Content>
      </Combobox.Root>

      <Select.Root name="timezone" value={timezone} onValueChange={setTimezone} clearable>
        <Select.Trigger>
          <Select.Value placeholder="Select timezone" />
        </Select.Trigger>
        <Select.Content>
          <Select.Item value="utc-8" meta="PST">UTC-08:00 · Pacific</Select.Item>
          <Select.Item value="utc+0" meta="GMT">UTC+00:00 · London</Select.Item>
          <Select.Item value="utc+1" meta="WAT">UTC+01:00 · Lagos</Select.Item>
        </Select.Content>
      </Select.Root>
    </div>
  );
}`;

export interface ComboboxWorkbenchProps {
  registryItems: RegistryItem[];
}

export function ComboboxWorkbench({ registryItems }: ComboboxWorkbenchProps) {
  // Card 1: Multi-Select Stack & Tag Combobox
  const [stackTags, setStackTags] = useState<string[]>(INITIAL_STACK_TAGS);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "TypeScript",
    "Next.js",
  ]);

  // Card 2: Grouped Region & Edge Select
  const [region, setRegion] = useState<string | null>("fra1");

  // Card 3: Focal Accent Command Picker
  const [selectedModel, setSelectedModel] = useState<string | null>(
    "obsidian-pro"
  );
  const [isSimulatingAsync, setIsSimulatingAsync] = useState(false);
  const asyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (asyncTimerRef.current) clearTimeout(asyncTimerRef.current);
    };
  }, []);

  const triggerAsyncRefresh = () => {
    if (isSimulatingAsync) return;
    setIsSimulatingAsync(true);
    if (asyncTimerRef.current) clearTimeout(asyncTimerRef.current);
    asyncTimerRef.current = setTimeout(() => {
      setIsSimulatingAsync(false);
    }, 300);
  };

  // Card 4: Clearable Form Combobox + Live Payload
  const [formRole, setFormRole] = useState<string | null>("design-engineer");
  const [formTimezone, setFormTimezone] = useState<string | null>("utc+1");

  return (
    <WorkbenchShell
      activePath="/components/combobox"
      breadcrumb="Controls / Combobox & Select"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Combobox &amp; Select
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            WAI-ARIA 1.2 listboxes engineered from first principles with
            subsequence fuzzy ranking, 500ms typeahead buffering, inline milled
            chips, and stationary-cursor scroll protection.
          </p>
        </header>

        {/* Bento Showcase Grid */}
        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1: Multi-Select Stack & Tag Combobox */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Multi-Select Stack & Tag Combobox"
            description="Subsequence fuzzy ranking with monochrome character emphasis, Backspace chip removal, and inline creation of custom tags."
            code={MULTI_STACK_CODE}
            codeFilename="stack-tag-combobox.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="max-w-[560px]">
                <Combobox.Root
                  mode="multiple"
                  creatable
                  value={selectedTags}
                  onValueChange={setSelectedTags}
                  onCreateOption={(nextTag) => {
                    setStackTags((prev) =>
                      prev.some(
                        (t) => t.toLowerCase() === nextTag.toLowerCase()
                      )
                        ? prev
                        : [...prev, nextTag]
                    );
                  }}
                >
                  <Combobox.Control>
                    <Combobox.Chips />
                    <Combobox.Input placeholder="Filter or create tags..." />
                    <Combobox.Clear />
                    <Combobox.Trigger />
                  </Combobox.Control>
                  <Combobox.Content>
                    <Combobox.List>
                      {stackTags.map((tag) => (
                        <Combobox.Item key={tag} value={tag} label={tag}>
                          <Combobox.Highlight />
                        </Combobox.Item>
                      ))}
                      <Combobox.Create />
                      <Combobox.Empty />
                    </Combobox.List>
                  </Combobox.Content>
                </Combobox.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  {selectedTags.length}{" "}
                  {selectedTags.length === 1 ? "tag" : "tags"} selected
                </span>
                <span className="font-mono text-[12px]">
                  Type &ldquo;rst&rdquo; → Rust · Backspace removes chip
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2: Grouped Region & Edge Select */}
          <ShowcaseCard
            title="Grouped Region Select"
            description="Pure listbox with 500ms keyboard typeahead buffering, latency metadata, and zero-shift portal flipping."
            code={REGION_SELECT_CODE}
            codeFilename="region-select.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Select.Root value={region} onValueChange={setRegion}>
                <Select.Trigger>
                  <Select.Value placeholder="Choose edge region" />
                </Select.Trigger>
                <Select.Content>
                  <Select.Group>
                    <Select.Label>Americas</Select.Label>
                    <Select.Item value="iad1" meta="14 ms">
                      Washington, D.C. · iad1
                    </Select.Item>
                    <Select.Item value="sfo1" meta="46 ms">
                      San Francisco · sfo1
                    </Select.Item>
                    <Select.Item value="gru1" meta="Maint." disabled>
                      São Paulo · gru1
                    </Select.Item>
                  </Select.Group>
                  <Select.Separator />
                  <Select.Group>
                    <Select.Label>Europe</Select.Label>
                    <Select.Item value="fra1" meta="28 ms">
                      Frankfurt · fra1
                    </Select.Item>
                    <Select.Item value="lhr1" meta="31 ms">
                      London · lhr1
                    </Select.Item>
                  </Select.Group>
                  <Select.Separator />
                  <Select.Group>
                    <Select.Label>Asia-Pacific</Select.Label>
                    <Select.Item value="hnd1" meta="94 ms">
                      Tokyo · hnd1
                    </Select.Item>
                  </Select.Group>
                </Select.Content>
              </Select.Root>

              <p className="text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Active node:{" "}
                <span className="font-mono text-[var(--ui-fg-secondary)]">
                  {region ?? "none"}
                </span>
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3: Focal Accent Command Picker */}
          <ShowcaseCard
            title="Focal Accent Model Picker"
            description="Single focal accent combobox featuring monogram leading badges, descriptions, and fixed-width async loading state."
            code={ACCENT_PICKER_CODE}
            codeFilename="accent-command-picker.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Combobox.Root
                variant="accent"
                loading={isSimulatingAsync}
                value={selectedModel}
                onValueChange={setSelectedModel}
              >
                <Combobox.Control>
                  <Combobox.Input placeholder="Choose deployment model..." />
                  <Combobox.Clear />
                  <Combobox.Trigger />
                </Combobox.Control>
                <Combobox.Content>
                  <Combobox.List>
                    {MODEL_ITEMS.map((item) => (
                      <Combobox.Item
                        key={item.value}
                        value={item.value}
                        label={item.label}
                        disabled={item.disabled}
                        description={item.role}
                        leading={
                          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--ui-track)] font-mono text-[11px] font-medium text-[var(--ui-fg-secondary)]">
                            {item.monogram}
                          </span>
                        }
                      >
                        <Combobox.Highlight />
                      </Combobox.Item>
                    ))}
                    <Combobox.Empty />
                  </Combobox.List>
                </Combobox.Content>
              </Combobox.Root>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <p>
                  Selected model:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {selectedModel ?? "none"}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={triggerAsyncRefresh}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <RefreshCw
                    className={cn(
                      "h-3.5 w-3.5",
                      isSimulatingAsync && "animate-spin"
                    )}
                    strokeWidth={1.5}
                  />
                  <span>Simulate 300ms</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4: Clearable Form Combobox + Live Payload */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Clearable Form Controls & Payload"
            description="Single-select clearable Combobox paired with a clearable Select emitting native hidden form inputs."
            code={FORM_COMBOBOX_CODE}
            codeFilename="form-profile-fields.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <span className="text-[13px] font-medium text-[var(--ui-fg-secondary)]">
                    Role
                  </span>
                  <Combobox.Root
                    name="role"
                    value={formRole}
                    onValueChange={setFormRole}
                  >
                    <Combobox.Control>
                      <Combobox.Input placeholder="Select role..." />
                      <Combobox.Clear />
                      <Combobox.Trigger />
                    </Combobox.Control>
                    <Combobox.Content>
                      <Combobox.List>
                        <Combobox.Item
                          value="design-engineer"
                          label="Design Engineer"
                        >
                          <Combobox.Highlight />
                        </Combobox.Item>
                        <Combobox.Item
                          value="frontend-architect"
                          label="Frontend Architect"
                        >
                          <Combobox.Highlight />
                        </Combobox.Item>
                        <Combobox.Item
                          value="systems-lead"
                          label="Systems Lead"
                        >
                          <Combobox.Highlight />
                        </Combobox.Item>
                        <Combobox.Item
                          value="product-designer"
                          label="Product Designer"
                        >
                          <Combobox.Highlight />
                        </Combobox.Item>
                        <Combobox.Empty />
                      </Combobox.List>
                    </Combobox.Content>
                  </Combobox.Root>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-[13px] font-medium text-[var(--ui-fg-secondary)]">
                    Timezone
                  </span>
                  <Select.Root
                    name="timezone"
                    value={formTimezone}
                    onValueChange={setFormTimezone}
                    clearable
                  >
                    <Select.Trigger>
                      <Select.Value placeholder="Select timezone" />
                    </Select.Trigger>
                    <Select.Content>
                      <Select.Item value="utc-8" meta="PST">
                        UTC-08:00 · Pacific
                      </Select.Item>
                      <Select.Item value="utc-5" meta="EST">
                        UTC-05:00 · Eastern
                      </Select.Item>
                      <Select.Item value="utc+0" meta="GMT">
                        UTC+00:00 · London
                      </Select.Item>
                      <Select.Item value="utc+1" meta="WAT">
                        UTC+01:00 · Lagos
                      </Select.Item>
                      <Select.Item value="utc+9" meta="JST">
                        UTC+09:00 · Tokyo
                      </Select.Item>
                    </Select.Content>
                  </Select.Root>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ui-hairline)] pt-3.5 font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Payload:{" "}
                  <span className="text-[var(--ui-fg-secondary)]">
                    {JSON.stringify({
                      role: formRole,
                      timezone: formTimezone,
                    })}
                  </span>
                </span>
                <span>Native hidden inputs: name=&quot;role&quot;, name=&quot;timezone&quot;</span>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        {/* CLI Installation & Open-Code Source */}
        <InstallSection items={registryItems} defaultItem="combobox" />
      </div>
    </WorkbenchShell>
  );
}
