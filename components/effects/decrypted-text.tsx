"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%*";

/**
 * Inspired by React Bits "DecryptedText".
 * Runs a crisp one-shot scramble-reveal on mount; respects reduced motion.
 */
export function DecryptedText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = React.useState(text);

  React.useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDisplay(text);
      return;
    }

    let iteration = 0;
    const id = window.setInterval(() => {
      setDisplay(
        text
          .split("")
          .map((char, idx) => {
            if (char === " " || idx < iteration) return char;
            return CHARS[(idx + Math.floor(iteration * 3)) % CHARS.length];
          })
          .join("")
      );
      iteration += 0.65;
      if (iteration >= text.length) {
        setDisplay(text);
        window.clearInterval(id);
      }
    }, 28);

    return () => window.clearInterval(id);
  }, [text]);

  return <span className={cn("inline-block", className)}>{display}</span>;
}
