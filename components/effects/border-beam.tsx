"use client";

import { cn } from "@/lib/utils";

/**
 * Inspired by Magic UI "BorderBeam" & Aceternity UI "HoverBorderGradient".
 * Highlights the Composer subtly when Deep Honest Mode is active.
 */
export function BorderBeam({
  active = true,
  className,
}: {
  active?: boolean;
  className?: string;
}) {
  if (!active) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute -inset-px rounded-[inherit] border border-truth/40 shadow-[0_0_24px_-6px_hsl(var(--truth)/0.35)] transition-opacity duration-300",
        className
      )}
    />
  );
}
