"use client";

import * as React from "react";
import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import { MessageSquare, Plus, Search } from "lucide-react";
import type { Conversation } from "@/lib/types";
import { formatRelativeTime } from "@/lib/utils";

interface SearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversations: Conversation[];
  onSelect: (id: string) => void;
  onNewChat: () => void;
}

export function SearchModal({
  open,
  onOpenChange,
  conversations,
  onSelect,
  onNewChat,
}: SearchModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[20%] z-50 w-[92vw] max-w-lg -translate-x-1/2 overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        >
          <Dialog.Title className="sr-only">Search conversations</Dialog.Title>
          <Command className="flex flex-col">
            <div className="flex items-center gap-2 border-b border-border px-3.5">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <Command.Input
                autoFocus
                placeholder="Search chats or jump to an action…"
                className="h-11 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                Esc
              </kbd>
            </div>
            <Command.List className="max-h-72 overflow-y-auto p-1.5">
              <Command.Empty className="py-8 text-center text-xs text-muted-foreground">
                No matching conversations.
              </Command.Empty>

              <Command.Group
                heading="Actions"
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                <Command.Item
                  onSelect={() => {
                    onNewChat();
                    onOpenChange(false);
                  }}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-accent"
                >
                  <Plus className="h-3.5 w-3.5 text-truth" />
                  New Chat
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    ⌘⇧O
                  </span>
                </Command.Item>
              </Command.Group>

              {conversations.length > 0 && (
                <Command.Group
                  heading="Recent Chats"
                  className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {conversations.map((convo) => (
                    <Command.Item
                      key={convo.id}
                      value={`${convo.title} ${convo.messages.map((m) => m.content).join(" ").slice(0, 200)}`}
                      onSelect={() => {
                        onSelect(convo.id);
                        onOpenChange(false);
                      }}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-foreground aria-selected:bg-accent"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{convo.title}</span>
                      <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                        {formatRelativeTime(convo.updatedAt)}
                      </span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
