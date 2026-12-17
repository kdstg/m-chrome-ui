"use client";

import React, { useState } from "react";
import { WorkbenchShell } from "@/components/workbench/workbench-shell";
import { ShowcaseCard } from "@/components/workbench/showcase-card";
import { InstallSection } from "@/components/workbench/install-section";
import {
  Toaster,
  toast,
  useToasts,
  type ToastPosition,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { RegistryItem } from "@/lib/registry";

const STACK_DECK_CODE = `import { Toaster, toast } from "@/components/ui/toast";

export function ToastDeckDemo() {
  return (
    <>
      <button onClick={() => toast.success("Edge build deployed", { description: "Frankfurt · fra1 is now serving traffic." })}>
        Trigger Toast
      </button>
      <Toaster position="bottom-right" maxVisible={3} />
    </>
  );
}`;

const PROMISE_TOAST_CODE = `import { toast } from "@/components/ui/toast";

export function PublishRegistryButton() {
  const publish = () => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 1400)),
      {
        loading: "Building open-code registry...",
        success: "18 component manifests published",
        error: "Registry validation failed",
      }
    );
  };

  return <button onClick={publish}>Publish Registry</button>;
}`;

const ACCENT_TOAST_CODE = `import { toast } from "@/components/ui/toast";

export function AccentToastTrigger() {
  return (
    <button
      onClick={() =>
        toast.accent("Custom surface theme active", {
          description: "Token updates propagate immediately.",
          action: { label: "Inspect", onClick: () => {} },
        })
      }
    >
      Trigger Accent Toast
    </button>
  );
}`;

const POSITION_SWITCHER_CODE = `import { useState } from "react";
import { Toaster, type ToastPosition } from "@/components/ui/toast";

export function PositionedToaster() {
  const [position, setPosition] = useState<ToastPosition>("bottom-right");
  return <Toaster position={position} />;
}`;

const POSITIONS: ReadonlyArray<{ value: ToastPosition; label: string }> = [
  { value: "bottom-right", label: "Bottom Right" },
  { value: "bottom-center", label: "Bottom Center" },
  { value: "top-right", label: "Top Right" },
  { value: "top-center", label: "Top Center" },
];

export interface ToastWorkbenchProps {
  registryItems: RegistryItem[];
}

export function ToastWorkbench({ registryItems }: ToastWorkbenchProps) {
  const [position, setPosition] = useState<ToastPosition>("bottom-right");
  const activeToasts = useToasts();

  const fireBurst = () => {
    toast("Registry cache warmed", {
      description: "Prefetched 18 open-code component schemas.",
    });
    setTimeout(() => {
      toast.warning("Edge quota at 82%", {
        description: "eu-central-1approaching burst threshold.",
      });
    }, 110);
    setTimeout(() => {
      toast.success("Production release live", {
        description: "Frankfurt · fra1 synced with zero dropped frames.",
      });
    }, 220);
    setTimeout(() => {
      toast("Telemetry stream active", {
        description: "Hover this stack to fan out and freeze countdowns.",
      });
    }, 330);
  };

  const triggerPromiseResolve = () => {
    void toast.promise(
      new Promise<string>((resolve) =>
        setTimeout(() => resolve("18 manifests ready"), 1350)
      ),
      {
        loading: "Building open-code registry...",
        success: (msg) => `Published · ${msg}`,
        error: "Build step interrupted",
        description: "Zero-flicker in-place card transition",
      }
    );
  };

  const triggerPromiseReject = () => {
    void toast
      .promise(
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error("Checksum mismatch")), 1250)
        ),
        {
          loading: "Verifying registry checksums...",
          success: "Checksums valid",
          error: "Checksum mismatch on manifest chunk",
        }
      )
      .catch(() => {});
  };

  return (
    <WorkbenchShell
      activePath="/components/toast-stack"
      breadcrumb="Data / Toast Stack"
    >
      <div className="flex flex-col gap-[var(--ui-grid-gap)]">
        {/* Calm Editorial Page Header */}
        <header className="flex flex-col gap-2">
          <h1 className="text-[32px] font-medium leading-[1.25] tracking-[0.06px] text-[var(--ui-fg)]">
            Toast Stack
          </h1>
          <p className="max-w-2xl text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            External{" "}
            <code className="font-mono text-[13px] text-[var(--ui-fg-secondary)]">
              useSyncExternalStore
            </code>{" "}
            notification deck featuring 3D collapsed layering, hover fan-out
            with timer freeze, swipe-to-dismiss velocity physics, and in-place
            promise morphing.
          </p>
        </header>

        <div className="grid grid-cols-1 items-stretch gap-[var(--ui-grid-gap)] md:grid-cols-2">
          {/* Card 1 (Full Width): Live 3D Stacked Deck & Triggers */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Live 3D Stacked Deck"
            description="Burst multiple notifications to inspect collapsed 3D depth scaling, hover fan-out expansion, and swipe-to-dismiss velocity."
            code={STACK_DECK_CODE}
            codeFilename="toast-deck-demo.tsx"
          >
            <div className="flex flex-col gap-5 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    toast("Workspace saved", {
                      description: "Updated tokens synced across 4 active pages.",
                    })
                  }
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Default Notification
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toast.success("Success · Deployed", {
                      description: "Edge node fra1 responded in 28ms.",
                    })
                  }
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Success · Deployed
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toast.warning("Warning · Rate Limit", {
                      description: "API gateway reached 85% burst concurrency.",
                    })
                  }
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Warning · Rate Limit
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toast.error("Error · Build Failed", {
                      description: "Typecheck returned non-zero status on chunk.",
                    })
                  }
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Error · Build Failed
                </button>

                <button
                  type="button"
                  onClick={() =>
                    toast("Archive deployment?", {
                      description: "dep-901 will drain gracefully in 15s.",
                      action: {
                        label: "Undo",
                        onClick: () => toast.success("Deployment restored"),
                      },
                      cancel: { label: "Dismiss" },
                    })
                  }
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Action + Undo
                </button>

                <button
                  type="button"
                  onClick={triggerPromiseResolve}
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Async Promise Morph
                </button>

                <button
                  type="button"
                  onClick={fireBurst}
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-cta-bg)] px-4 text-[13px] font-medium text-[var(--ui-cta-fg)] transition-colors hover:bg-[var(--ui-cta-bg-hover)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Burst 4 Toasts
                </button>

                <button
                  type="button"
                  onClick={() => toast.dismiss()}
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-track)] px-4 text-[13px] font-medium text-[var(--ui-fg-secondary)] transition-colors hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Dismiss All
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ui-hairline)] pt-3.5 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Active deck count:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {activeToasts.length}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  Hover deck to expand &amp; freeze timers · Swipe horizontally
                  to dismiss
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 2 (Left Half): Promise Lifecycle Morph */}
          <ShowcaseCard
            title="Promise Lifecycle Morphing"
            description="Pending async promises update a single stable toast ID in place on resolve or reject with zero flicker."
            code={PROMISE_TOAST_CODE}
            codeFilename="promise-toast.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 flex-wrap items-center justify-center gap-3 py-4">
                <button
                  type="button"
                  onClick={triggerPromiseResolve}
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Simulate Resolve (1.3s)
                </button>

                <button
                  type="button"
                  onClick={triggerPromiseReject}
                  className="inline-flex h-10 items-center rounded-[100px] bg-[var(--ui-card)] px-4 text-[13px] font-medium text-[var(--ui-fg-secondary)] shadow-[var(--ui-input-shadow)] transition-colors hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)] outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                >
                  Simulate Reject (1.2s)
                </button>
              </div>

              <p className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                toast.promise(fn, {"{ loading, success, error }"})
              </p>
            </div>
          </ShowcaseCard>

          {/* Card 3 (Right Half): Focal Accent Toast Trigger */}
          <ShowcaseCard
            title="Focal Accent Notification"
            description="Single focal accent notification variant highlighting the accent dot, hairline progress track, and CTA pill."
            code={ACCENT_TOAST_CODE}
            codeFilename="accent-toast-trigger.tsx"
          >
            <div className="flex h-full flex-col justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-1 items-center justify-center py-4">
                <button
                  type="button"
                  onClick={() =>
                    toast.accent("Custom surface theme applied", {
                      description:
                        "Focus rings and focal indicators synced across workbench.",
                      action: {
                        label: "Inspect",
                        onClick: () =>
                          toast.success("Focused active surface tokens"),
                      },
                    })
                  }
                  className="inline-flex h-11 items-center gap-2 rounded-[100px] bg-[var(--ui-accent-active)] px-5 text-[13px] font-medium text-[var(--ui-accent-fg)] transition-opacity hover:opacity-90 outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-card),0_0_0_4px_var(--ui-focus-ring)]"
                >
                  <span>Fire Focal Accent Toast</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ui-fg-muted)] tabular-nums">
                <span>
                  Live in queue:{" "}
                  <span className="font-mono text-[var(--ui-fg-secondary)]">
                    {activeToasts.length}
                  </span>
                </span>
                <span className="font-mono text-[12px]">
                  toast.accent(title, opts)
                </span>
              </div>
            </div>
          </ShowcaseCard>

          {/* Card 4 (Full Width): Position & Anchor Switcher */}
          <ShowcaseCard
            className="md:col-span-2"
            title="Viewport Anchor Positioning"
            description="Switch the live portal anchor dynamically across corners or top/bottom centers with automatic stacking inversion."
            code={POSITION_SWITCHER_CODE}
            codeFilename="positioned-toaster.tsx"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--ui-radius-tile)] bg-[var(--ui-tile)] ui-bento-surface p-[var(--ui-tile-pad)]">
              <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[var(--ui-track)] p-2 sm:gap-2 sm:rounded-full sm:p-[4px]">
                {POSITIONS.map((pos) => {
                  const active = position === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      onClick={() => {
                        setPosition(pos.value);
                        toast(`Anchor moved → ${pos.label}`);
                      }}
                      className={cn(
                        "h-8 whitespace-nowrap rounded-full px-3.5 text-[12px] font-medium transition-colors outline-none",
                        active
                          ? "bg-[var(--ui-tab-active)] text-[var(--ui-fg)] shadow-[var(--ui-tab-shadow)]"
                          : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                      )}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-[12px] text-[var(--ui-fg-muted)]">
                position=&quot;{position}&quot;
              </span>
            </div>
          </ShowcaseCard>
        </div>

        <InstallSection items={registryItems} defaultItem="toast" />
      </div>

      <Toaster position={position} maxVisible={3} />
    </WorkbenchShell>
  );
}
