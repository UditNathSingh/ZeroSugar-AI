"use client";

import * as React from "react";
import { ChevronDown, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function CritiqueBadge({ notes }: { notes: string }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="mt-3 overflow-hidden rounded-lg border border-truth/25 bg-truth/[0.04]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[11px] font-medium text-truth transition-colors hover:bg-truth/[0.06]"
      >
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          What Pass 2 Fixed
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div className="border-t border-truth/15 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {notes}
        </div>
      )}
    </div>
  );
}
