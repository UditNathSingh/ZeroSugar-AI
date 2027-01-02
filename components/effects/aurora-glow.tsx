"use client";

import { cn } from "@/lib/utils";

/**
 * Inspired by Aceternity UI / Magic UI ambient Aurora blobs.
 * Pure GPU-accelerated CSS blurs — zero WebGL overhead.
 */
export function AuroraGlow({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 overflow-hidden",
        className
      )}
    >
      <div className="absolute -left-24 top-[-10%] h-[360px] w-[360px] rounded-full bg-[#D97757]/15 blur-[110px] animate-aurora" />
      <div
        style={{ animationDelay: "3s" }}
        className="absolute -right-24 top-[20%] h-[340px] w-[340px] rounded-full bg-truth/15 blur-[120px] animate-aurora"
      />
      <div
        style={{ animationDelay: "6s" }}
        className="absolute bottom-[-12%] left-1/3 h-[300px] w-[300px] rounded-full bg-[#D97757]/10 blur-[120px] animate-aurora"
      />
    </div>
  );
}
