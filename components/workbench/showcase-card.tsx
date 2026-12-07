"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { UI_TRANSITION } from "@/lib/motion";
import { CodeBlock } from "@/components/workbench/code-block";

export interface ShowcaseCardProps extends React.ComponentProps<"section"> {
  title: string;
  description?: string;
  headerAction?: React.ReactNode;
  code?: string;
  codeFilename?: string;
}

export function ShowcaseCard({
  title,
  description,
  headerAction,
  code,
  codeFilename,
  className,
  children,
  ...rest
}: ShowcaseCardProps) {
  const [view, setView] = useState<"preview" | "code">("preview");
  const cardId = useId();
  const shouldReduceMotion = useReducedMotion();

  const hasControls = Boolean(headerAction) || Boolean(code);

  return (
    <section
      className={cn(
        "isolate flex flex-col justify-between gap-6 rounded-[var(--ui-radius-card)] bg-[var(--ui-card)] ui-bento-surface p-[var(--ui-card-pad)]",
        className
      )}
      {...rest}
    >
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[24px] font-medium leading-[1.30] tracking-[0.06px] text-[var(--ui-fg)]">
            {title}
          </h2>

          {hasControls ? (
            <div className="flex flex-wrap items-center gap-4">
              {headerAction ? <div className="shrink-0">{headerAction}</div> : null}

              {code ? (
                <div
                  role="tablist"
                  aria-label={`${title} view mode`}
                  className="relative flex items-center rounded-[100px] bg-[var(--ui-track)] p-[3px]"
                >
                  {(["preview", "code"] as const).map((tab) => {
                    const active = view === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setView(tab)}
                        className={cn(
                          "relative z-10 flex h-7 items-center rounded-[100px] px-3 text-[12px] font-medium capitalize",
                          "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)] outline-none",
                          "focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]",
                          active
                            ? "text-[var(--ui-fg)]"
                            : "text-[var(--ui-fg-muted)] hover:text-[var(--ui-fg-secondary)]"
                        )}
                      >
                        {active ? (
                          <motion.span
                            layoutId={`showcase-view-${cardId}`}
                            transition={UI_TRANSITION.base}
                            className="absolute inset-0 -z-10 rounded-[100px] bg-[var(--ui-tab-active)] shadow-[var(--ui-tab-shadow)]"
                          />
                        ) : null}
                        {tab}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {description ? (
          <p className="text-[15px] font-normal leading-[1.55] tracking-[0.06px] text-[var(--ui-fg-muted)]">
            {description}
          </p>
        ) : null}
      </header>

      <div className="flex flex-1 flex-col justify-center">
        {code ? (
          <AnimatePresence mode="wait" initial={false}>
            {view === "preview" ? (
              <motion.div
                key="preview"
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
                exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
              >
                {children}
              </motion.div>
            ) : (
              <motion.div
                key="code"
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1, transition: UI_TRANSITION.fast }}
                exit={{ opacity: 0, transition: UI_TRANSITION.fastExit }}
              >
                <CodeBlock
                  code={code}
                  language="tsx"
                  filename={codeFilename}
                  maxHeight={360}
                />
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
