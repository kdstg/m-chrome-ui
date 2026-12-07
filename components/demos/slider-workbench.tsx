"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import {
  RadialSlider,
  Slider,
  type SliderVariant,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { RegistryItem } from "@/lib/registry";

type LabMode = "single" | "dual" | "triple";

const LAB_STEP_OPTIONS = [1, 5, 10, 0.25] as const;

const PRICE_RANGE_CODE = `import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export function PriceRangeExample() {
  const [range, setRange] = useState<number[]>([450, 1750]);
  const [committed, setCommitted] = useState<number[]>([450, 1750]);

  return (
    <Slider.Root
      value={range}
      onValueChange={setRange}
      onValueCommit={setCommitted}
      min={0}
      max={2500}
      step={25}
      minStepsBetweenThumbs={4}
      formatValue={(v) => \`$\${v.toLocaleString()}\`}
    >
      <Slider.Header>
        <Slider.Label>Budget Window</Slider.Label>
        <Slider.Value />
      </Slider.Header>

      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb index={0} aria-label="Minimum budget">
          <Slider.Tooltip visibility="dragging" />
        </Slider.Thumb>
        <Slider.Thumb index={1} aria-label="Maximum budget">
          <Slider.Tooltip visibility="dragging" />
        </Slider.Thumb>
      </Slider.Control>

      <Slider.Ticks marks={[0, 625, 1250, 1875, 2500]} />
      <Slider.Inputs labels={["Min", "Max"]} prefix="$" />
    </Slider.Root>
  );
}`;

const STORAGE_ALLOCATION_CODE = `import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export function StorageAllocationExample() {
  const [storageGb, setStorageGb] = useState<number[]>([256]);

  return (
    <Slider.Root
      value={storageGb}
      onValueChange={setStorageGb}
      min={64}
      max={512}
      step={64}
      variant="accent"
      formatValue={(v) => \`\${v} GB\`}
    >
      <Slider.Header>
        <Slider.Label>NVMe Volume Tier</Slider.Label>
        <Slider.Value />
      </Slider.Header>

      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb index={0}>
          <Slider.Tooltip visibility="auto" />
        </Slider.Thumb>
      </Slider.Control>

      <Slider.Ticks marks={[64, 192, 320, 512]} />
    </Slider.Root>
  );
}`;

const EXPOSURE_COMPENSATION_CODE = `import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export function ExposureCompensationExample() {
  const [exposureEv, setExposureEv] = useState<number[]>([0.35]);

  return (
    <Slider.Root
      value={exposureEv}
      onValueChange={setExposureEv}
      min={-2}
      max={2}
      step={0.05}
      formatValue={(v) => \`\${v > 0 ? "+" : ""}\${v.toFixed(2)} EV\`}
    >
      <Slider.Header>
        <Slider.Label>EV Bias</Slider.Label>
        <Slider.Value />
      </Slider.Header>

      <Slider.Control>
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb index={0}>
          <Slider.Tooltip visibility="auto" />
        </Slider.Thumb>
      </Slider.Control>

      <Slider.Ticks marks={[-2, -1, 0, 1, 2]} />
    </Slider.Root>
  );
}`;

const MIXING_CONSOLE_CODE = `import { useState } from "react";
import { Slider } from "@/components/ui/slider";

export function MixingConsoleExample() {
  const [eq, setEq] = useState({ low: [3.5], mid: [-1.5], high: [4.0] });

  return (
    <div className="grid grid-cols-3 gap-4">
      {(["low", "mid", "high"] as const).map((band) => (
        <Slider.Root
          key={band}
          orientation="vertical"
          min={-12}
          max={12}
          step={0.5}
          value={eq[band]}
          onValueChange={(next) => setEq((prev) => ({ ...prev, [band]: next }))}
          formatValue={(v) => \`\${v > 0 ? "+" : ""}\${v.toFixed(1)} dB\`}
        >
          <Slider.Value />
          <Slider.Control className="h-44">
            <Slider.Track>
              <Slider.Range />
            </Slider.Track>
            <Slider.Thumb index={0}>
              <Slider.Tooltip visibility="dragging" />
            </Slider.Thumb>
          </Slider.Control>
          <Slider.Label>{band}</Slider.Label>
        </Slider.Root>
      ))}
    </div>
  );
}`;

const RADIAL_DIALS_CODE = `import { useState } from "react";
import { RadialSlider } from "@/components/ui/radial-slider";

export function RadialDialsExample() {
  const [monitorGain, setMonitorGain] = useState(-18);
  const [colorTemp, setColorTemp] = useState(4200);

  return (
    <div className="flex flex-wrap items-center justify-around gap-6">
      <RadialSlider.Root
        value={monitorGain}
        onValueChange={setMonitorGain}
        min={-60}
        max={0}
        step={1}
        size={188}
        ticks={25}
        label="Monitor Gain"
        formatValue={(v) => \`\${v} dB\`}
      />

      <RadialSlider.Root
        value={colorTemp}
        onValueChange={setColorTemp}
        min={2700}
        max={6500}
        step={100}
        size={188}
        ticks={25}
        label="Color Temp"
        formatValue={(v) => \`\${v} K\`}
      />
    </div>
  );
}`;

function BentoToggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className="flex h-10 items-center gap-3 rounded-[100px] bg-[var(--ui-track)] pl-4 pr-2.5 text-[13px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-[100px] p-0.5 transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
          checked ? "bg-[var(--ui-cta-bg)]" : "bg-[var(--ui-tile)]"
        )}
      >
        <span
          className={cn(
            "block h-4 w-4 rounded-full transition-transform duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
            checked
              ? "translate-x-4 bg-[var(--ui-cta-fg)]"
              : "translate-x-0 bg-[var(--ui-fg-muted)]"
          )}
        />
      </span>
    </button>
  );
}

export interface SliderWorkbenchProps {
  registryItems: RegistryItem[];
}

export function SliderWorkbench({ registryItems }: SliderWorkbenchProps) {
  // Card 1: Price Range
  const [priceRange, setPriceRange] = useState<number[]>([450, 1750]);
  const [committedPrice, setCommittedPrice] = useState<number[]>([450, 1750]);

  // Card 2: Storage Allocation (Single focal accent control on page)
  const [storageGb, setStorageGb] = useState<number[]>([256]);

  // Card 3: Exposure Compensation
  const [exposureEv, setExposureEv] = useState<number[]>([0.35]);

  // Card 4: 3-Band Vertical Mixing Console
  const [eqBands, setEqBands] = useState<{
    low: number[];
    mid: number[];
    high: number[];
  }>({
    low: [3.5],
    mid: [-1.5],
    high: [4.0],
  });

  // Card 5: Radial Dials
  const [monitorGain, setMonitorGain] = useState<number>(-18);
  const [colorTemp, setColorTemp] = useState<number>(4200);

  // Card 6: Edge-Case Lab
  const [labMode, setLabMode] = useState<LabMode>("dual");
  const [labValues, setLabValues] = useState<number[]>([25, 75]);
  const [labCommitted, setLabCommitted] = useState<number[]>([25, 75]);
  const [labStep, setLabStep] = useState<number>(1);
  const [labVariant, setLabVariant] = useState<SliderVariant>("monochrome");
  const [labDisabled, setLabDisabled] = useState(false);
  const [labReadOnly, setLabReadOnly] = useState(false);
  const [labInverted, setLabInverted] = useState(false);

  const handleLabModeChange = (nextMode: LabMode) => {
    setLabMode(nextMode);
    const nextVals =
      nextMode === "single"
        ? [50]
        : nextMode === "dual"
          ? [25, 75]
          : [20, 50, 80];
    setLabValues(nextVals);
    setLabCommitted(nextVals);
  };

  return (
    <WorkbenchShell
      activePath="/components/slider"
      breadcrumb="Controls / Slider Suite"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Slider Suite
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Headless-grade, WAI-ARIA compliant linear, stepped, range, vertical,
            and rotary dial sliders engineered with zero-drift step snapping and
            polar deadzone hysteresis.
          </p>
        </header>

        {/* Bento Showcase Grid */}
        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1: Dual-Thumb Price Range */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Dual-Thumb Price Range"
            description="Continuous pointer tracking with bidirectional numeric fields, minimum thumb separation, and isolated commit telemetry."
            code={PRICE_RANGE_CODE}
            codeFilename="price-range-slider.tsx"
            headerAction={
              <span className="font-mono text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                Committed: ${committedPrice[0].toLocaleString()} – $
                {committedPrice[1].toLocaleString()}
              </span>
            }
          >
            <div className="rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Slider.Root
                value={priceRange}
                onValueChange={setPriceRange}
                onValueCommit={setCommittedPrice}
                min={0}
                max={2500}
                step={25}
                minStepsBetweenThumbs={4}
                formatValue={(v) => `$${v.toLocaleString()}`}
                className="gap-4"
              >
                <Slider.Header>
                  <Slider.Label>Budget Window</Slider.Label>
                  <Slider.Value />
                </Slider.Header>

                <Slider.Control>
                  <Slider.Track>
                    <Slider.Range />
                  </Slider.Track>
                  <Slider.Thumb index={0} aria-label="Minimum budget">
                    <Slider.Tooltip visibility="dragging" />
                  </Slider.Thumb>
                  <Slider.Thumb index={1} aria-label="Maximum budget">
                    <Slider.Tooltip visibility="dragging" />
                  </Slider.Thumb>
                </Slider.Control>

                <Slider.Ticks marks={[0, 625, 1250, 1875, 2500]} />

                <Slider.Inputs
                  className="pt-2"
                  labels={["Min", "Max"]}
                  prefix="$"
                />
              </Slider.Root>
            </div>
          </ShowcaseCard>

          {/* Card 2: Storage Allocation (Single Focal Accent Control) */}
          <ShowcaseCard
            title="Storage Allocation"
            description="Focal accent track with discrete 64 GB step intervals and clickable milled tick marks."
            code={STORAGE_ALLOCATION_CODE}
            codeFilename="storage-allocation-slider.tsx"
          >
            <div className="rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Slider.Root
                value={storageGb}
                onValueChange={setStorageGb}
                min={64}
                max={512}
                step={64}
                variant="accent"
                formatValue={(v) => `${v} GB`}
                className="gap-4"
              >
                <Slider.Header>
                  <Slider.Label>NVMe Volume Tier</Slider.Label>
                  <Slider.Value />
                </Slider.Header>

                <Slider.Control>
                  <Slider.Track>
                    <Slider.Range />
                  </Slider.Track>
                  <Slider.Thumb index={0}>
                    <Slider.Tooltip visibility="auto" />
                  </Slider.Thumb>
                </Slider.Control>

                <Slider.Ticks marks={[64, 192, 320, 512]} />
              </Slider.Root>
            </div>
          </ShowcaseCard>

          {/* Card 3: Exposure Compensation */}
          <ShowcaseCard
            title="Exposure Compensation"
            description="Decimal step quantization eliminating floating-point drift across negative-to-positive ranges."
            code={EXPOSURE_COMPENSATION_CODE}
            codeFilename="exposure-compensation-slider.tsx"
          >
            <div className="rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <Slider.Root
                value={exposureEv}
                onValueChange={setExposureEv}
                min={-2}
                max={2}
                step={0.05}
                formatValue={(v) => `${v > 0 ? "+" : ""}${v.toFixed(2)} EV`}
                className="gap-4"
              >
                <Slider.Header>
                  <Slider.Label>EV Bias</Slider.Label>
                  <Slider.Value />
                </Slider.Header>

                <Slider.Control>
                  <Slider.Track>
                    <Slider.Range />
                  </Slider.Track>
                  <Slider.Thumb index={0}>
                    <Slider.Tooltip visibility="auto" />
                  </Slider.Thumb>
                </Slider.Control>

                <Slider.Ticks marks={[-2, -1, 0, 1, 2]} />
              </Slider.Root>
            </div>
          </ShowcaseCard>

          {/* Card 4: 3-Band Mixing Console */}
          <ShowcaseCard
            title="3-Band Mixing Console"
            description="Vertical channels aligned on a shared console baseline with center 0 dB calibration."
            code={MIXING_CONSOLE_CODE}
            codeFilename="mixing-console-slider.tsx"
            headerAction={
              <button
                type="button"
                onClick={() =>
                  setEqBands({ low: [0], mid: [0], high: [0] })
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-[100px] bg-[var(--ui-tile)] px-3.5 text-[13px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset 0 dB
              </button>
            }
          >
            <div className="grid grid-cols-3 gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              {(
                [
                  { key: "low", label: "Low · 80 Hz" },
                  { key: "mid", label: "Mid · 1.2 kHz" },
                  { key: "high", label: "High · 10 kHz" },
                ] as const
              ).map(({ key, label }) => (
                <Slider.Root
                  key={key}
                  orientation="vertical"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={eqBands[key]}
                  onValueChange={(next) =>
                    setEqBands((prev) => ({ ...prev, [key]: next }))
                  }
                  formatValue={(v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} dB`}
                  className="w-full"
                >
                  <Slider.Value className="text-[12px] text-[var(--ui-fg)]" />
                  <div className="relative flex items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-px w-5 -translate-x-1/2 -translate-y-1/2 bg-[var(--ui-hairline-strong)]"
                    />
                    <Slider.Control className="h-44">
                      <Slider.Track>
                        <Slider.Range />
                      </Slider.Track>
                      <Slider.Thumb index={0}>
                        <Slider.Tooltip visibility="dragging" />
                      </Slider.Thumb>
                    </Slider.Control>
                  </div>
                  <Slider.Label className="text-[11px] uppercase tracking-[0.06em] text-[var(--ui-fg-muted)]">
                    {label}
                  </Slider.Label>
                </Slider.Root>
              ))}
            </div>
          </ShowcaseCard>

          {/* Card 5: Circular & Radial Dials */}
          <ShowcaseCard
            title="Circular & Radial Dials"
            description="Concentric atan2 rotary dials with milled perimeter ticks and bottom-gap anti-wraparound hysteresis."
            code={RADIAL_DIALS_CODE}
            codeFilename="radial-dials-example.tsx"
          >
            <div className="flex flex-wrap items-center justify-around gap-6 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <RadialSlider.Root
                value={monitorGain}
                onValueChange={setMonitorGain}
                min={-60}
                max={0}
                step={1}
                size={188}
                ticks={25}
                variant="monochrome"
                label="Monitor Gain"
                formatValue={(v) => `${v} dB`}
              >
                <RadialSlider.Center>
                  <RadialSlider.Value />
                  <RadialSlider.Label />
                </RadialSlider.Center>
              </RadialSlider.Root>

              <RadialSlider.Root
                value={colorTemp}
                onValueChange={setColorTemp}
                min={2700}
                max={6500}
                step={100}
                size={188}
                ticks={25}
                variant="monochrome"
                label="Color Temp"
                formatValue={(v) => `${v} K`}
              >
                <RadialSlider.Center>
                  <RadialSlider.Value />
                  <RadialSlider.Label />
                </RadialSlider.Center>
              </RadialSlider.Root>
            </div>
          </ShowcaseCard>

          {/* Card 6: Interactive Edge-Case Lab */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Interactive Edge-Case Lab"
            description="Verify live vs. committed value arrays, stacked-thumb tie-breaking, inverted axes, and keyboard traversal."
          >
            <div className="flex flex-col gap-6">
              {/* Top Recessed Slider Stage */}
              <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
                <Slider.Root
                  value={labValues}
                  onValueChange={setLabValues}
                  onValueCommit={setLabCommitted}
                  min={0}
                  max={100}
                  step={labStep}
                  variant={labVariant}
                  disabled={labDisabled}
                  readOnly={labReadOnly}
                  inverted={labInverted}
                  className="gap-4"
                >
                  <Slider.Header>
                    <Slider.Label>Interactive Test Target</Slider.Label>
                    <Slider.Value separator=" · " />
                  </Slider.Header>

                  <Slider.Control>
                    <Slider.Track>
                      <Slider.Range />
                    </Slider.Track>
                    {labValues.map((_, idx) => (
                      <Slider.Thumb key={idx} index={idx}>
                        <Slider.Tooltip visibility="auto" />
                      </Slider.Thumb>
                    ))}
                  </Slider.Control>

                  <Slider.Ticks count={5} />
                </Slider.Root>

                {/* Quiet Footer Telemetry */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ui-hairline)] pt-3.5 font-mono text-[12px] text-[var(--ui-fg-muted)] tabular-nums">
                  <span>
                    Live:{" "}
                    <span className="text-[var(--ui-fg)]">
                      [{labValues.join(", ")}]
                    </span>
                  </span>
                  <span>
                    Committed:{" "}
                    <span className="text-[var(--ui-fg-secondary)]">
                      [{labCommitted.join(", ")}]
                    </span>
                  </span>
                </div>
              </div>

              {/* Tidy Controls Matrix */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Mode Segmented Control */}
                  <div
                    role="group"
                    aria-label="Thumb count mode"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    {(["single", "dual", "triple"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleLabModeChange(m)}
                        className={cn(
                          "h-8 rounded-[100px] px-3.5 text-[13px] font-medium capitalize transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labMode === m
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {/* Step Segmented Control */}
                  <div
                    role="group"
                    aria-label="Step interval"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    <span className="px-2.5 text-[12px] font-medium text-[var(--ui-fg-muted)]">
                      Step
                    </span>
                    {LAB_STEP_OPTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setLabStep(s)}
                        className={cn(
                          "h-8 rounded-[100px] px-3 font-mono text-[12px] font-medium transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labStep === s
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {/* Style Segmented Control */}
                  <div
                    role="group"
                    aria-label="Slider visual variant"
                    className="flex items-center rounded-[100px] bg-[var(--ui-track)] p-[4px]"
                  >
                    {(["monochrome", "accent"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setLabVariant(v)}
                        className={cn(
                          "h-8 rounded-[100px] px-3.5 text-[13px] font-medium capitalize transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                          labVariant === v
                            ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tactile Switches & Stack Thumbs Action */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <BentoToggle
                      label="Disabled"
                      checked={labDisabled}
                      onCheckedChange={setLabDisabled}
                    />
                    <BentoToggle
                      label="Read-only"
                      checked={labReadOnly}
                      onCheckedChange={setLabReadOnly}
                    />
                    <BentoToggle
                      label="Inverted"
                      checked={labInverted}
                      onCheckedChange={setLabInverted}
                    />
                  </div>

                  {labMode === "dual" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLabValues([50, 50]);
                        setLabCommitted([50, 50]);
                      }}
                      className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-tile)] px-4 text-[13px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                    >
                      Stack Thumbs [50, 50]
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        {/* Installation & Open-Code Source Card */}
        <InstallSection items={registryItems} defaultItem="slider" />
      </div>
    </WorkbenchShell>
  );
}
