"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Cpu } from "lucide-react";
import { MODEL_OPTIONS } from "@/lib/skills/constants";
import type { ModelMode } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ModelPicker({
  value,
  onChange,
}: {
  value: ModelMode;
  onChange: (mode: ModelMode) => void;
}) {
  const current =
    MODEL_OPTIONS.find((opt) => opt.id === value) ?? MODEL_OPTIONS[0];

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Select model routing mode"
          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Cpu className="h-3 w-3 text-muted-foreground" />
          <span>{current.label}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          align="start"
          sideOffset={8}
          className="z-50 w-64 rounded-xl border border-border bg-card p-1.5 shadow-xl"
        >
          {MODEL_OPTIONS.map((option) => {
            const selected = option.id === value;
            return (
              <DropdownMenu.Item
                key={option.id}
                onSelect={() => onChange(option.id)}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left outline-none transition-colors hover:bg-accent",
                  selected && "bg-accent/70"
                )}
              >
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {option.label}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {option.subtitle}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/80">
                    {option.providerHint}
                  </p>
                </div>
                {selected && (
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-truth" />
                )}
              </DropdownMenu.Item>
            );
          })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
