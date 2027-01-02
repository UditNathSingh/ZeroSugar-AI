"use client";

import { Flame, Layers, Scale, SearchCheck, ShieldAlert, Sparkles } from "lucide-react";

const ITEMS = [
  { label: "Zero Flattery", icon: Flame, color: "text-[#D97757]" },
  { label: "Brutal Critic", icon: ShieldAlert, color: "text-truth" },
  { label: "Fact-Checker", icon: SearchCheck, color: "text-[#D97757]" },
  { label: "Code Auditor", icon: Layers, color: "text-truth" },
  { label: "Devil's Advocate", icon: Scale, color: "text-[#D97757]" },
  { label: "Made by UditNath Singh", icon: Sparkles, color: "text-truth" },
];

/**
 * Inspired by Magic UI "Marquee".
 * Infinite horizontal showcase strip that pauses on hover.
 */
export function MarqueeStrip() {
  const repeated = [...ITEMS, ...ITEMS];
  return (
    <div
      aria-label="ZeroSugarAI highlights"
      className="relative w-full overflow-hidden border-y border-border/50 bg-card/30 py-3 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
    >
      <div className="flex w-max gap-6 animate-marquee">
        {repeated.map((item, idx) => {
          const Icon = item.icon;
          return (
            <span
              key={`${item.label}-${idx}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs"
            >
              <Icon className={`h-3.5 w-3.5 ${item.color}`} />
              <span>{item.label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
