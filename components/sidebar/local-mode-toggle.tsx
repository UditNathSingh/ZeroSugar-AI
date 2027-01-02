"use client";

import { HardDrive, Cloud } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export function LocalModeToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 px-2.5 py-1.5">
      <div className="flex items-center gap-1.5 text-[11px]">
        {enabled ? (
          <HardDrive className="h-3.5 w-3.5 text-truth" />
        ) : (
          <Cloud className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="font-medium text-foreground">
          {enabled ? "Local-Only" : "Cloud Sync"}
        </span>
      </div>
      <Switch
        checked={enabled}
        onCheckedChange={onToggle}
        aria-label="Toggle Local-Only IndexedDB mode"
      />
    </div>
  );
}
