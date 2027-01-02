"use client";

import * as React from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Check,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2,
  X,
} from "lucide-react";
import type { Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ConversationItemProps {
  conversation: Conversation;
  isActive: boolean;
  onSelect: () => void;
  onTogglePin: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}

export function ConversationItem({
  conversation,
  isActive,
  onSelect,
  onTogglePin,
  onRename,
  onDelete,
}: ConversationItemProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(conversation.title);

  const commitRename = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== conversation.title) {
      onRename(trimmed);
    } else {
      setDraft(conversation.title);
    }
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex items-center gap-1 rounded-lg bg-accent px-2 py-1.5">
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commitRename();
            if (e.key === "Escape") {
              setDraft(conversation.title);
              setEditing(false);
            }
          }}
          aria-label="Rename conversation"
          className="w-full bg-transparent text-xs text-foreground outline-none"
        />
        <button
          type="button"
          onClick={commitRename}
          aria-label="Save name"
          className="rounded p-0.5 text-truth hover:bg-background"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setDraft(conversation.title);
            setEditing(false);
          }}
          aria-label="Cancel rename"
          className="rounded p-0.5 text-muted-foreground hover:bg-background"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition-colors",
        isActive
          ? "bg-accent text-foreground font-medium"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
      >
        {conversation.isPinned && (
          <Pin className="h-3 w-3 shrink-0 text-truth" aria-hidden="true" />
        )}
        <span className="truncate">{conversation.title}</span>
      </button>

      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${conversation.title}`}
            className={cn(
              "rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-background hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100",
              isActive && "opacity-100"
            )}
          >
            <MoreHorizontal className="h-3.5 w-3.5" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side="right"
            align="start"
            sideOffset={6}
            className="z-50 min-w-[140px] rounded-lg border border-border bg-card p-1 text-xs shadow-lg"
          >
            <DropdownMenu.Item
              onSelect={onTogglePin}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-foreground outline-none hover:bg-accent"
            >
              {conversation.isPinned ? (
                <>
                  <PinOff className="h-3.5 w-3.5" /> Unpin
                </>
              ) : (
                <>
                  <Pin className="h-3.5 w-3.5" /> Pin chat
                </>
              )}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              onSelect={() => {
                setDraft(conversation.title);
                setEditing(true);
              }}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-foreground outline-none hover:bg-accent"
            >
              <Pencil className="h-3.5 w-3.5" /> Rename
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              onSelect={onDelete}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-destructive outline-none hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
