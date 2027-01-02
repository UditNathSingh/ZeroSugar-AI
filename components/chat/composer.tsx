"use client";

import * as React from "react";
import { ArrowUp, Globe, ShieldCheck, Square } from "lucide-react";
import type { ModelMode, SkillSlug } from "@/lib/types";
import { HONEST_PLACEHOLDERS } from "@/lib/skills/constants";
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
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % HONEST_PLACEHOLDERS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, []);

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
    <div className="mx-auto w-full max-w-3xl px-4 pb-3 pt-2">
      <div className="mb-2">
        <SkillChips activeSkills={activeSkills} onToggle={onToggleSkill} />
      </div>

      <div className="relative rounded-2xl border border-border bg-card shadow-sm transition-shadow focus-within:ring-1 focus-within:ring-ring/40">
        <BorderBeam active={deepHonestMode} />

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={12000}
          placeholder={HONEST_PLACEHOLDERS[placeholderIndex]}
          aria-label="Message ZeroSugarAI"
          className="max-h-[180px] min-h-[52px] w-full resize-none bg-transparent px-4 pt-3.5 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <ModelPicker value={modelMode} onChange={onChangeModelMode} />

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
              <Globe className={cn("h-3 w-3", webSearchEnabled && "text-truth")} />
              <span>Web Search</span>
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
              <span>Deep Honest</span>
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

      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        Don&apos;t paste passwords or secrets on free tiers • Files auto-delete in
        7 days • Chats in 30 days
      </p>
    </div>
  );
}
