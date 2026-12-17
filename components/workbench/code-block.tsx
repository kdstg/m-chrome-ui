"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { cn } from "@/lib/cn";

export type CodeLanguage = "tsx" | "ts" | "css" | "bash" | "json";

export interface CodeBlockProps {
  code: string;
  language?: CodeLanguage;
  filename?: string;
  showLineNumbers?: boolean;
  maxHeight?: number | string;
  allowDownload?: boolean;
  className?: string;
}

type TokenKind =
  | "plain"
  | "comment"
  | "string"
  | "keyword"
  | "number"
  | "punct";

interface Token {
  kind: TokenKind;
  text: string;
}

const TS_KEYWORDS = new Set([
  "import",
  "from",
  "export",
  "default",
  "const",
  "let",
  "var",
  "function",
  "return",
  "type",
  "interface",
  "extends",
  "implements",
  "if",
  "else",
  "switch",
  "case",
  "break",
  "for",
  "of",
  "in",
  "while",
  "new",
  "as",
  "typeof",
  "keyof",
  "true",
  "false",
  "null",
  "undefined",
  "await",
  "async",
  "try",
  "catch",
  "throw",
  "void",
]);

const BASH_KEYWORDS = new Set([
  "npx",
  "pnpm",
  "npm",
  "yarn",
  "bun",
  "bunx",
  "dlx",
  "add",
  "install",
  "run",
  "node",
]);

function tokenizeCode(code: string, language: CodeLanguage): Token[][] {
  const tokenPattern =
    language === "css"
      ? /(\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(@[a-zA-Z-]+|:[a-zA-Z-]+(?=\s*\{)|\b(?:var|calc|clamp|cubic-bezier|rgb|rgba|linear-gradient|inset)\b)|(\b\d+(?:\.\d+)?(?:px|rem|em|ms|s|%)?\b)|([{}()[\];:,])/g
      : language === "bash"
        ? /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(--?[a-zA-Z0-9_-]+)|(\b(?:npx|pnpm|npm|yarn|bun|bunx|dlx|add|install|run|node)\b)|([|&;])/g
        : language === "json"
          ? /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])/g
          : /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(<\/?[A-Za-z][A-Za-z0-9_.]*)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\b[A-Za-z_$][A-Za-z0-9_$]*\b)|([{}()[\].,:;?+-/*=<>!&|^~%]+)/g;

  const flatTokens: Token[] = [];
  let lastIndex = 0;

  for (const match of code.matchAll(tokenPattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      flatTokens.push({ kind: "plain", text: code.slice(lastIndex, idx) });
    }

    const full = match[0];
    let kind: TokenKind = "plain";

    if (language === "css") {
      if (match[1]) kind = "comment";
      else if (match[2]) kind = "string";
      else if (match[3]) kind = "keyword";
      else if (match[4]) kind = "number";
      else if (match[5]) kind = "punct";
    } else if (language === "bash") {
      if (match[1]) kind = "comment";
      else if (match[2]) kind = "string";
      else if (match[3]) kind = "punct";
      else if (match[4] && BASH_KEYWORDS.has(match[4])) kind = "keyword";
      else if (match[5]) kind = "punct";
    } else if (language === "json") {
      if (match[1]) kind = match[2] ? "keyword" : "string";
      else if (match[3]) kind = "keyword";
      else if (match[4]) kind = "number";
      else if (match[5]) kind = "punct";
    } else {
      if (match[1]) kind = "comment";
      else if (match[2]) kind = "string";
      else if (match[3]) kind = "keyword";
      else if (match[4]) kind = "number";
      else if (match[5]) {
        kind = TS_KEYWORDS.has(match[5]) ? "keyword" : "plain";
      } else if (match[6]) {
        kind = "punct";
      }
    }

    if (language === "json" && match[1] && match[2]) {
      flatTokens.push({ kind: "keyword", text: match[1] });
      flatTokens.push({ kind: "punct", text: match[2] });
    } else {
      flatTokens.push({ kind, text: full });
    }

    lastIndex = idx + full.length;
  }

  if (lastIndex < code.length) {
    flatTokens.push({ kind: "plain", text: code.slice(lastIndex) });
  }

  // Split flat tokens cleanly into per-line arrays
  const lines: Token[][] = [[]];
  for (const token of flatTokens) {
    const parts = token.text.split("\n");
    for (let i = 0; i < parts.length; i++) {
      if (i > 0) {
        lines.push([]);
      }
      if (parts[i].length > 0) {
        lines[lines.length - 1].push({ kind: token.kind, text: parts[i] });
      }
    }
  }

  return lines;
}

const TOKEN_CLASS: Record<TokenKind, string> = {
  plain: "text-[var(--ui-code-fg)]",
  comment: "text-[var(--ui-code-comment)]",
  string: "text-[var(--ui-code-string)]",
  keyword: "font-medium text-[var(--ui-code-keyword)]",
  number: "text-[var(--ui-code-number)]",
  punct: "text-[var(--ui-code-punct)]",
};

export function CodeBlock({
  code,
  language = "tsx",
  filename,
  showLineNumbers = true,
  maxHeight = 420,
  allowDownload = false,
  className,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lines = useMemo(() => tokenizeCode(code, language), [code, language]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  }, [code]);

  const handleDownload = useCallback(() => {
    const baseName = filename?.split("/").pop() || `snippet.${language}`;
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = baseName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [code, filename, language]);

  const showHeaderBar = Boolean(filename) || allowDownload;

  const copyButton = (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied command" : "Copy command"}
      className={cn(
        "inline-flex h-7 min-w-[32px] items-center justify-center gap-1.5 rounded-[100px] px-2 text-[12px] font-medium sm:min-w-[76px] sm:px-2.5",
        "bg-[var(--ui-tile)] text-[var(--ui-fg-secondary)]",
        "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
        "hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)]",
        "outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
      )}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[var(--ui-status-positive)] sm:text-[var(--ui-fg)]" />
          <span className="hidden text-[var(--ui-fg)] sm:inline">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Copy</span>
        </>
      )}
    </button>
  );

  if (!showHeaderBar && !showLineNumbers) {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-[var(--ui-radius-control)] bg-[var(--ui-code-bg)] ui-bento-surface py-2 pl-3.5 pr-2 sm:gap-3 sm:py-2.5 sm:pl-4 sm:pr-2.5",
          className
        )}
      >
        <pre className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap pr-4 font-mono text-[12.5px] leading-[1.65] [mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)] [scrollbar-width:none] sm:pr-0 sm:text-[13px] sm:[mask-image:none] [&::-webkit-scrollbar]:hidden">
          <code className="whitespace-nowrap">
            {lines.map((lineTokens, lineIdx) => (
              <span key={lineIdx} className="inline whitespace-nowrap">
                {lineTokens.map((tok, tokIdx) => (
                  <span key={tokIdx} className={TOKEN_CLASS[tok.kind]}>
                    {tok.text}
                  </span>
                ))}
              </span>
            ))}
          </code>
        </pre>
        <div className="shrink-0">{copyButton}</div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--ui-radius-control)] bg-[var(--ui-code-bg)] ui-bento-surface",
        className
      )}
    >
      {showHeaderBar ? (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--ui-hairline)] px-4 py-2.5">
          <div className="flex min-w-0 items-baseline gap-3">
            {filename ? (
              <span className="truncate font-mono text-[12px] text-[var(--ui-fg-secondary)]">
                {filename}
              </span>
            ) : null}
            <span className="shrink-0 font-mono text-[11px] text-[var(--ui-fg-muted)] tabular-nums">
              {lines.length} {lines.length === 1 ? "line" : "lines"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {allowDownload ? (
              <button
                type="button"
                onClick={handleDownload}
                aria-label="Download source file"
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[100px] px-2.5 text-[12px] font-medium",
                  "bg-[var(--ui-tile)] text-[var(--ui-fg-secondary)]",
                  "transition-colors duration-[var(--ui-dur-fast)] ease-[var(--ui-ease)]",
                  "hover:bg-[var(--ui-tab-active)] hover:text-[var(--ui-fg)]",
                  "outline-none focus-visible:shadow-[0_0_0_2px_var(--ui-focus-ring)]"
                )}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </button>
            ) : null}
            {copyButton}
          </div>
        </div>
      ) : null}

      <div
        style={{
          maxHeight:
            typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
        }}
        className="overflow-auto"
      >
        <pre className="p-4 font-mono text-[13px] leading-[1.65]">
          <code className="block w-max min-w-full">
            {lines.map((lineTokens, lineIdx) => (
              <div key={lineIdx} className="flex">
                {showLineNumbers ? (
                  <span
                    aria-hidden="true"
                    className="mr-5 inline-block w-8 shrink-0 select-none text-right font-mono text-[12px] text-[var(--ui-code-line-num)] tabular-nums"
                  >
                    {lineIdx + 1}
                  </span>
                ) : null}
                <span className="flex-1 whitespace-pre">
                  {lineTokens.length > 0 ? (
                    lineTokens.map((tok, tokIdx) => (
                      <span key={tokIdx} className={TOKEN_CLASS[tok.kind]}>
                        {tok.text}
                      </span>
                    ))
                  ) : (
                    "\u200B"
                  )}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
