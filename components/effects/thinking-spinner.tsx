"use client";

import * as React from "react";
import { ShinyText } from "@/components/effects/shiny-text";
import { cn } from "@/lib/utils";

const GLYPHS = ["·", "✢", "✳", "✶", "✻", "✽", "✻", "✶", "✳", "✢"];
const VERBS = [
  "Thinking…",
  "Reasoning…",
  "Checking facts…",
  "Structuring answer…",
];

/**
 * Claude Code-inspired warm orange spinning glyph indicator shown while
 * the AI is thinking or actively streaming tokens.
 */
export function ThinkingSpinner({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const [glyphIdx, setGlyphIdx] = React.useState(0);
  const [verbIdx, setVerbIdx] = React.useState(0);

  React.useEffect(() => {
    const glyphTimer = window.setInterval(() => {
      setGlyphIdx((prev) => (prev + 1) % GLYPHS.length);
    }, 110);

    const verbTimer = compact
      ? undefined
      : window.setInterval(() => {
          setVerbIdx((prev) => (prev + 1) % VERBS.length);
        }, 2200);

    return () => {
      window.clearInterval(glyphTimer);
      if (verbTimer) window.clearInterval(verbTimer);
    };
  }, [compact]);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 select-none",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex h-4 w-4 items-center justify-center text-base leading-none text-[#D97757] animate-claude-pulse"
      >
        {GLYPHS[glyphIdx]}
      </span>
      {!compact && (
        <ShinyText className="text-sm font-medium">{VERBS[verbIdx]}</ShinyText>
      )}
    </span>
  );
}
