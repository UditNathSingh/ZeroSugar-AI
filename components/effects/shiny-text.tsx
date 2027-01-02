"use client";

import { cn } from "@/lib/utils";

/**
 * Inspired by React Bits "ShinyText" / Magic UI "AnimatedShinyText".
 * Lightweight CSS background-clip shimmer — zero JS animation loop.
 */
export function ShinyText({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block bg-[length:200%_100%] bg-clip-text text-transparent animate-shiny-text",
        "bg-[linear-gradient(110deg,hsl(var(--muted-foreground))_35%,hsl(var(--foreground))_50%,hsl(var(--muted-foreground))_65%)]",
        className
      )}
    >
      {children}
    </span>
  );
}
