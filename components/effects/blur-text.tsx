"use client";

import { cn } from "@/lib/utils";

/**
 * Inspired by React Bits "BlurText".
 * Clean CSS reveal with reduced-motion fallback defined in globals.css.
 */
export function BlurText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-block animate-fade-in-up", className)}>
      {text}
    </span>
  );
}
