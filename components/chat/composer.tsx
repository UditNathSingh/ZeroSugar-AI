"use client";

import * as React from "react";
import {
  ArrowUp,
  Globe,
  ShieldCheck,
  SlidersHorizontal,
  Square,
} from "lucide-react";
import type { ModelMode, SkillSlug } from "@/lib/types";
import { SkillChips } from "@/components/chat/skill-chips";
import { ModelPicker } from "@/components/chat/model-picker";
import { BorderBeam } from "@/components/effects/border-beam";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  activeSkills: SkillSlug[];
  onToggleSkill: (slug: SkillSlug) => void;
  modelMode: ModelMode;
  onChangeModelMode: (mode: ModelMode) => void;
  webSearchEnabled: boolean;
  onToggleWebSearch: () => void;
  deepHonestMode: boolean;
  onToggleDeepHonest: () => void;
}

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  activeSkills,
  onToggleSkill,
  modelMode,
  onChangeModelMode,
  webSearchEnabled,
  onToggleWebSearch,
  deepHonestMode,
  onToggleDeepHonest,
}: ComposerProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const [skillsOpen, setSkillsOpen] = React.useState(false);

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) {
        onSend();
      }
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-3 pt-1">
      {skillsOpen && (
        <div className="mb-2 rounded-xl border border-border/80 bg-card/90 p-2 backdrop-blur-sm animate-message-in">
          <SkillChips activeSkills={activeSkills} onToggle={onToggleSkill} />
        </div>
      )}

      <div className="relative rounded-3xl border border-border bg-card shadow-sm transition-shadow focus-within:border-foreground/25 focus-within:ring-1 focus-within:ring-ring/20">
        <BorderBeam active={deepHonestMode} />

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={12000}
          placeholder="Message ZeroSugarAI…"
          aria-label="Message ZeroSugarAI"
          className="max-h-[180px] min-h-[48px] w-full resize-none bg-transparent px-5 pt-3.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ModelPicker value={modelMode} onChange={onChangeModelMode} />

            <button
              type="button"
              aria-expanded={skillsOpen}
              onClick={() => setSkillsOpen((prev) => !prev)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                skillsOpen || activeSkills.length > 0
                  ? "border-truth/50 bg-truth/15 text-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
              )}
            >
              <SlidersHorizontal
                className={cn(
                  "h-3 w-3",
                  activeSkills.length > 0 && "text-truth"
                )}
              />
              <span>
                Skills{activeSkills.length > 0 ? ` (${activeSkills.length})` : ""}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={webSearchEnabled}
              onClick={onToggleWebSearch}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                webSearchEnabled
                  ? "border-truth/50 bg-truth/15 text-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
              )}
            >
              <Globe
                className={cn("h-3 w-3", webSearchEnabled && "text-truth")}
              />
              <span className="hidden sm:inline">Search</span>
            </button>

            <button
              type="button"
              aria-pressed={deepHonestMode}
              onClick={onToggleDeepHonest}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                deepHonestMode
                  ? "border-truth/50 bg-truth/15 text-truth"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
              )}
            >
              <ShieldCheck className="h-3 w-3" />
              <span className="hidden sm:inline">Deep Honest</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {value.length > 10000 && (
              <span className="font-mono text-[10px] text-muted-foreground">
                {value.length}/12000
              </span>
            )}
            {isStreaming ? (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={onStop}
                aria-label="Stop generating"
                className="h-8 w-8 rounded-full border-foreground/30"
              >
                <Square className="h-3.5 w-3.5 fill-foreground" />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                onClick={onSend}
                disabled={!value.trim()}
                aria-label="Send message"
                className="h-8 w-8 rounded-full"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <p className="mt-1.5 text-center text-[10px] text-muted-foreground/80">
        Avoid pasting secrets • Files delete in 7d • Chats in 30d
      </p>
    </div>
  );
}
