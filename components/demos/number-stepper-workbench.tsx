"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import {
  NumberStepper,
  type NumberStepperAccelerationTier,
} from "@/components/ui";
import type { RegistryItem } from "@/lib/registry";

const HOLD_ACCELERATE_CODE = `import { useState } from "react";
import { NumberStepper } from "@/components/ui/number-stepper";

export function LicensingSteppers() {
  const [seats, setSeats] = useState(12);
  const [budgetCap, setBudgetCap] = useState(1250);

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <NumberStepper.Root
        layout="split"
        min={1}
        max={500}
        step={1}
        value={seats}
        onValueChange={setSeats}
        accelerate
      >
        <NumberStepper.Label>Team Seats</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Decrement />
          <NumberStepper.Input />
          <NumberStepper.Increment />
        </NumberStepper.Group>
      </NumberStepper.Root>

      <NumberStepper.Root
        layout="split"
        min={0}
        max={10000}
        step={25}
        value={budgetCap}
        onValueChange={setBudgetCap}
        formatOptions={{ style: "currency", currency: "USD" }}
        accelerate
      >
        <NumberStepper.Label>Monthly Cap</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Decrement />
          <NumberStepper.Input />
          <NumberStepper.Increment />
        </NumberStepper.Group>
      </NumberStepper.Root>
    </div>
  );
}`;

const SCRUB_INSPECTOR_CODE = `import { useState } from "react";
import { NumberStepper } from "@/components/ui/number-stepper";

export function ScrubDesignInspector() {
  const [radius, setRadius] = useState(16);
  const [opacity, setOpacity] = useState(90);
  const [elevation, setElevation] = useState(8);

  return (
    <div className="flex flex-col gap-3">
      <NumberStepper.Root
        layout="stacked"
        size="sm"
        scrub
        min={0}
        max={48}
        value={radius}
        onValueChange={setRadius}
      >
        <NumberStepper.Label>Corner Radius</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Input />
          <NumberStepper.Suffix>px</NumberStepper.Suffix>
          <NumberStepper.Increment />
          <NumberStepper.Decrement />
        </NumberStepper.Group>
      </NumberStepper.Root>
      {/* Opacity (10-100%) and Elevation (0-24px) follow the same pattern */}
    </div>
  );
}`;

const ACCENT_TRIM_CODE = `import { useState } from "react";
import { NumberStepper } from "@/components/ui/number-stepper";

export function GainTrimControl() {
  const [gainTrim, setGainTrim] = useState(0);

  return (
    <NumberStepper.Root
      layout="split"
      size="lg"
      variant="accent"
      scrub
      min={-12}
      max={12}
      step={0.05}
      precision={2}
      value={gainTrim}
      onValueChange={setGainTrim}
    >
      <NumberStepper.Label>Gain Trim</NumberStepper.Label>
      <NumberStepper.Group>
        <NumberStepper.Decrement />
        <NumberStepper.Input />
        <NumberStepper.Suffix>dB</NumberStepper.Suffix>
        <NumberStepper.Increment />
      </NumberStepper.Group>
    </NumberStepper.Root>
  );
}`;

const FORM_GUARD_CODE = `import { useState } from "react";
import { NumberStepper } from "@/components/ui/number-stepper";

export function RuntimeConfigForm() {
  const [retries, setRetries] = useState(3);
  const [timeoutSec, setTimeoutSec] = useState(5.0);
  const [workers, setWorkers] = useState(8);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <NumberStepper.Root name="retries" min={0} max={5} value={retries} onValueChange={setRetries}>
        <NumberStepper.Label>Retry Attempts</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Decrement />
          <NumberStepper.Input />
          <NumberStepper.Increment />
        </NumberStepper.Group>
      </NumberStepper.Root>

      <NumberStepper.Root
        name="timeout"
        min={0.5}
        max={30}
        step={0.5}
        precision={1}
        value={timeoutSec}
        onValueChange={setTimeoutSec}
      >
        <NumberStepper.Label>Timeout</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Decrement />
          <NumberStepper.Input />
          <NumberStepper.Suffix>s</NumberStepper.Suffix>
          <NumberStepper.Increment />
        </NumberStepper.Group>
      </NumberStepper.Root>

      <NumberStepper.Root name="workers" min={1} max={64} value={workers} onValueChange={setWorkers}>
        <NumberStepper.Label>Workers</NumberStepper.Label>
        <NumberStepper.Group>
          <NumberStepper.Decrement />
          <NumberStepper.Input />
          <NumberStepper.Increment />
        </NumberStepper.Group>
      </NumberStepper.Root>
    </div>
  );
}`;

const TIER_LABELS: Record<NumberStepperAccelerationTier, string> = {
  0: "Idle",
  1: "1×",
  2: "5×",
  3: "10×",
};

export interface NumberStepperWorkbenchProps {
  registryItems: RegistryItem[];
}

export function NumberStepperWorkbench({
  registryItems,
}: NumberStepperWorkbenchProps) {
  // Card 1: Hold-to-Accelerate Licensing & Budget Steppers
  const [seats, setSeats] = useState<number>(12);
  const [budgetCap, setBudgetCap] = useState<number>(1250);
  const [seatsTier, setSeatsTier] = useState<NumberStepperAccelerationTier>(0);
  const [capTier, setCapTier] = useState<NumberStepperAccelerationTier>(0);

  // Card 2: Scrubbable Design Inspector
  const [radius, setRadius] = useState<number>(16);
  const [opacity, setOpacity] = useState<number>(90);
  const [elevation, setElevation] = useState<number>(8);

  // Card 3: Focal Accent Precision Trim
  const [gainTrim, setGainTrim] = useState<number>(0);

  // Card 4: Native Form Row & Clamping Guard
  const [retries, setRetries] = useState<number>(3);
  const [timeoutSec, setTimeoutSec] = useState<number>(5.0);
  const [workers, setWorkers] = useState<number>(8);

  const activeTier = Math.max(
    seatsTier,
    capTier
  ) as NumberStepperAccelerationTier;
  const effectiveCostPerSeat = budgetCap / Math.max(1, seats);

  const resetFormDefaults = () => {
    setRetries(3);
    setTimeoutSec(5.0);
    setWorkers(8);
  };

  return (
    <WorkbenchShell
      activePath="/components/number-stepper"
      breadcrumb="Controls / Number Stepper"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Number Stepper
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            Zero-drift exact decimal spinbuttons with hold-to-accelerate
            physics, horizontal label scrubbing, focused wheel tuning, and
            damped boundary detents.
          </p>
        </header>

        {/* Bento Showcase Grid */}
        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Hold-to-Accelerate Licensing & Budget Steppers */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Hold-to-Accelerate Steppers"
            description="Sustained pointer hold transitions smoothly through a 340ms detent into progressive 1×, 5×, and 10× acceleration tiers with exact currency formatting."
            code={HOLD_ACCELERATE_CODE}
            codeFilename="licensing-steppers.tsx"
          >
            <div className="flex flex-col gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
                <NumberStepper.Root
                  layout="split"
                  min={1}
                  max={500}
                  step={1}
                  value={seats}
                  onValueChange={setSeats}
                  accelerate
                  onAccelerationTierChange={setSeatsTier}
                >
                  <NumberStepper.Label>Team Seats</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>

                <NumberStepper.Root
                  layout="split"
                  min={0}
                  max={10000}
                  step={25}
                  value={budgetCap}
                  onValueChange={setBudgetCap}
                  formatOptions={{ style: "currency", currency: "USD" }}
                  accelerate
                  onAccelerationTierChange={setCapTier}
                >
                  <NumberStepper.Label>Monthly Cap</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Effective rate:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    ${effectiveCostPerSeat.toFixed(2)} / seat
                  </span>
                  <span className="mx-2 text-[var(--ui-hairline-strong)]">
                    ·
                  </span>
                  Velocity:{" "}
                  <span
                    className={
                      activeTier > 0
                        ? "font-mono text-[var(--ui-accent)]"
                        : "font-mono text-[var(--ui-fg-secondary)]"
                    }
                  >
                    {TIER_LABELS[activeTier]}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  Hold − / + to accelerate
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Scrubbable Design Inspector */}
          <ShowcaseCard
            title="Scrubbable Design Inspector"
            description="Compact stacked inspector steppers paired with horizontal pointer-capture scrubbing directly on each label."
            code={SCRUB_INSPECTOR_CODE}
            codeFilename="scrub-design-inspector.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[1fr_144px]">
                <div className="flex flex-col gap-3">
                  <NumberStepper.Root
                    layout="stacked"
                    size="sm"
                    scrub
                    min={0}
                    max={48}
                    step={1}
                    value={radius}
                    onValueChange={setRadius}
                  >
                    <NumberStepper.Label>Corner Radius</NumberStepper.Label>
                    <NumberStepper.Group>
                      <NumberStepper.Input />
                      <NumberStepper.Suffix>px</NumberStepper.Suffix>
                      <NumberStepper.Increment />
                      <NumberStepper.Decrement />
                    </NumberStepper.Group>
                  </NumberStepper.Root>

                  <NumberStepper.Root
                    layout="stacked"
                    size="sm"
                    scrub
                    min={10}
                    max={100}
                    step={1}
                    value={opacity}
                    onValueChange={setOpacity}
                  >
                    <NumberStepper.Label>Opacity</NumberStepper.Label>
                    <NumberStepper.Group>
                      <NumberStepper.Input />
                      <NumberStepper.Suffix>%</NumberStepper.Suffix>
                      <NumberStepper.Increment />
                      <NumberStepper.Decrement />
                    </NumberStepper.Group>
                  </NumberStepper.Root>

                  <NumberStepper.Root
                    layout="stacked"
                    size="sm"
                    scrub
                    min={0}
                    max={24}
                    step={1}
                    value={elevation}
                    onValueChange={setElevation}
                  >
                    <NumberStepper.Label>Elevation</NumberStepper.Label>
                    <NumberStepper.Group>
                      <NumberStepper.Input />
                      <NumberStepper.Suffix>px</NumberStepper.Suffix>
                      <NumberStepper.Increment />
                      <NumberStepper.Decrement />
                    </NumberStepper.Group>
                  </NumberStepper.Root>
                </div>

                {/* Live Monochrome Surface Specimen */}
                <div className="flex h-full min-h-[172px] flex-col items-center justify-center gap-3 rounded-[16px] bg-[var(--ui-card)] shadow-[var(--ui-input-shadow)] p-4">
                  <div
                    aria-label="Live corner radius, opacity, and elevation preview"
                    className="h-20 w-20 bg-[var(--ui-tile)] ui-bento-surface transition-[border-radius,opacity,box-shadow] duration-75"
                    style={{
                      borderRadius: `${radius}px`,
                      opacity: opacity / 100,
                      boxShadow: `0 ${Math.round(elevation * 0.75)}px ${Math.max(
                        4,
                        elevation * 2
                      )}px rgba(0, 0, 0, ${Math.min(
                        0.52,
                        0.08 + elevation * 0.018
                      )}), inset 0 1px 0 var(--ui-inner-specular)`,
                    }}
                  />
                  <span className="font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
                    {radius}px · {opacity}%
                  </span>
                </div>
              </div>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                Drag horizontally on any label to scrub
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Precision Trim */}
          <ShowcaseCard
            title="Focal Accent Precision Trim"
            description="Sub-decimal 0.05 dB stepping with zero IEEE-754 drift, boundary detent nudges at ±12 dB, and Shift/Alt scrub modifiers."
            code={ACCENT_TRIM_CODE}
            codeFilename="gain-trim-control.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center">
                <NumberStepper.Root
                  layout="split"
                  size="lg"
                  variant="accent"
                  scrub
                  min={-12}
                  max={12}
                  step={0.05}
                  precision={2}
                  value={gainTrim}
                  onValueChange={setGainTrim}
                >
                  <NumberStepper.Label>Gain Trim</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Suffix>dB</NumberStepper.Suffix>
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Gain trim:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {gainTrim > 0 ? `+${gainTrim.toFixed(2)}` : gainTrim.toFixed(2)}{" "}
                    dB
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  Shift ±0.50 · Alt ±0.01
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Native Form Row & Clamping Guard */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Native Form Row & Clamping Guard"
            description="Synchronized hidden inputs for standard HTML forms with strict min/max clamping, step snapping, and forgiving input parsing on blur."
            code={FORM_GUARD_CODE}
            codeFilename="runtime-config-form.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <NumberStepper.Root
                  name="retries"
                  min={0}
                  max={5}
                  step={1}
                  value={retries}
                  onValueChange={setRetries}
                >
                  <NumberStepper.Label>Retry Attempts</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>

                <NumberStepper.Root
                  name="timeout"
                  min={0.5}
                  max={30}
                  step={0.5}
                  precision={1}
                  value={timeoutSec}
                  onValueChange={setTimeoutSec}
                >
                  <NumberStepper.Label>Timeout</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Suffix>s</NumberStepper.Suffix>
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>

                <NumberStepper.Root
                  name="workers"
                  min={1}
                  max={64}
                  step={1}
                  value={workers}
                  onValueChange={setWorkers}
                >
                  <NumberStepper.Label>Workers</NumberStepper.Label>
                  <NumberStepper.Group>
                    <NumberStepper.Decrement />
                    <NumberStepper.Input />
                    <NumberStepper.Increment />
                  </NumberStepper.Group>
                </NumberStepper.Root>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ui-hairline)] pt-3.5 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span className="font-mono text-[12px]">
                  Payload:{" "}
                  <span className="text-[var(--ui-fg-secondary)]">
                    {JSON.stringify({
                      retries,
                      timeout: timeoutSec,
                      workers,
                    })}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={resetFormDefaults}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[100px] bg-[var(--ui-track)] px-3 text-[12px] font-medium text-[var(--ui-fg-secondary)] transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Reset defaults</span>
                </button>
              </div>
            </div>
          </ShowcaseCard>
        </div>

        {/* CLI Installation & Open-Code Source */}
        <InstallSection items={registryItems} defaultItem="number-stepper" />
      </div>
    </WorkbenchShell>
  );
}
