"use client";

import { cn } from "@/lib/utils";

/**
 * Inspired by Magic UI "DotPattern".
 * Pure SVG subtle background grid for landing & empty-chat states.
 */
export function DotPattern({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 h-full w-full fill-foreground/[0.045] dark:fill-foreground/[0.06]",
        "[mask-image:radial-gradient(ellipse_at_center,white_25%,transparent_75%)]",
        className
      )}
    >
      <defs>
        <pattern
          id="zerosugar-dot-pattern"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
          patternContentUnits="userSpaceOnUse"
          x="0"
          y="0"
        >
          <circle cx="1.5" cy="1.5" r="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth="0" fill="url(#zerosugar-dot-pattern)" />
    </svg>
  );
}
