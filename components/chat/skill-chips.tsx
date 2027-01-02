"use client";

import { Flame, Layers, Scale, SearchCheck, ShieldAlert } from "lucide-react";
import { PREBUILT_SKILLS } from "@/lib/skills/constants";
import type { Skill, SkillSlug } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<Skill["icon"], React.ComponentType<{ className?: string }>> = {
  flame: Flame,
  "search-check": SearchCheck,
  "shield-alert": ShieldAlert,
  layers: Layers,
  scale: Scale,
};

export function SkillChips({
  activeSkills,
  onToggle,
}: {
  activeSkills: SkillSlug[];
  onToggle: (slug: SkillSlug) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Toggle reasoning skills"
      className="flex flex-wrap items-center gap-1.5"
    >
      {PREBUILT_SKILLS.map((skill) => {
        const Icon = ICON_MAP[skill.icon];
        const active = activeSkills.includes(skill.slug);
        return (
          <Tooltip key={skill.slug}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onToggle(skill.slug)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-truth/50 bg-truth/15 text-foreground"
                    : "border-border bg-secondary/40 text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                )}
              >
                <Icon
                  className={cn("h-3 w-3", active ? "text-truth" : "text-muted-foreground")}
                />
                <span>{skill.shortLabel}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-[220px]">
              <p className="font-medium text-foreground">{skill.name}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {skill.description}
              </p>
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
