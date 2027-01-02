"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  LogIn,
  LogOut,
  Moon,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Shield,
  Sun,
  User,
} from "lucide-react";
import type { Conversation } from "@/lib/types";
import { ConversationItem } from "@/components/sidebar/conversation-item";
import { LocalModeToggle } from "@/components/sidebar/local-mode-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  collapsed: boolean;
  localOnlyMode: boolean;
  userEmail: string | null;
  onToggleLocalOnly: (next: boolean) => void;
  onSignOut: () => void;
  onToggleCollapse: () => void;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  onOpenSearch: () => void;
  onTogglePin: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

export function Sidebar({
  conversations,
  activeId,
  collapsed,
  localOnlyMode,
  userEmail,
  onToggleLocalOnly,
  onSignOut,
  onToggleCollapse,
  onNewChat,
  onSelect,
  onOpenSearch,
  onTogglePin,
  onRename,
  onDelete,
}: SidebarProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const pinned = conversations.filter((c) => c.isPinned);
  const recent = conversations.filter((c) => !c.isPinned);

  return (
    <aside
      aria-label="Conversations sidebar"
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-card/70 backdrop-blur-sm transition-[width] duration-200",
        collapsed ? "w-0 overflow-hidden border-r-0" : "w-64"
      )}
    >
      <div className="flex items-center justify-between px-3 py-3">
        <Link
          href="/"
          className="group flex items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-foreground text-[11px] font-bold text-background transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
            0S
          </span>
          <span>ZeroSugarAI</span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          className="h-7 w-7 text-muted-foreground"
        >
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-1.5 px-2.5 pb-2">
        <Button
          onClick={onNewChat}
          variant="outline"
          className="w-full justify-start gap-2 text-xs font-medium"
        >
          <Plus className="h-3.5 w-3.5 text-truth" />
          New Chat
          <span className="ml-auto font-mono text-[10px] text-muted-foreground">
            ⌘⇧O
          </span>
        </Button>
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-8 w-full items-center gap-2 rounded-lg border border-transparent bg-secondary/70 px-3 text-xs text-muted-foreground transition-colors hover:border-border hover:text-foreground"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search chats…</span>
          <span className="ml-auto font-mono text-[10px]">⌘K</span>
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-2">
        {pinned.length > 0 && (
          <div className="space-y-0.5">
            <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Pinned
            </p>
            {pinned.map((convo) => (
              <ConversationItem
                key={convo.id}
                conversation={convo}
                isActive={convo.id === activeId}
                onSelect={() => onSelect(convo.id)}
                onTogglePin={() => onTogglePin(convo.id)}
                onRename={(t) => onRename(convo.id, t)}
                onDelete={() => onDelete(convo.id)}
              />
            ))}
          </div>
        )}

        <div className="space-y-0.5">
          <p className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Recent
          </p>
          {recent.length === 0 && pinned.length === 0 ? (
            <p className="px-2 py-4 text-xs text-muted-foreground">
              No chats yet. Ask something direct.
            </p>
          ) : (
            recent.map((convo) => (
              <ConversationItem
                key={convo.id}
                conversation={convo}
                isActive={convo.id === activeId}
                onSelect={() => onSelect(convo.id)}
                onTogglePin={() => onTogglePin(convo.id)}
                onRename={(t) => onRename(convo.id, t)}
                onDelete={() => onDelete(convo.id)}
              />
            ))
          )}
        </div>
      </nav>

      <div className="space-y-2 border-t border-border p-2.5">
        {userEmail && (
          <LocalModeToggle enabled={localOnlyMode} onToggle={onToggleLocalOnly} />
        )}

        <div className="flex items-center justify-between px-1">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">
              <User className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-medium text-foreground">
                {userEmail ?? "Guest Mode"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {!userEmail
                  ? "Chats not saved"
                  : localOnlyMode
                    ? "IndexedDB (0B server)"
                    : "Cloud Sync ON"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle color theme"
              className="h-7 w-7 text-muted-foreground"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </Button>

            {userEmail ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={onSignOut}
                aria-label="Sign out"
                className="h-7 w-7 text-muted-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground"
              >
                <Link href="/login" aria-label="Sign in">
                  <LogIn className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1">
          <Link
            href="/settings"
            className="flex flex-1 items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Settings className="h-3 w-3" />
            <span>Settings &amp; BYOK</span>
          </Link>
          <Link
            href="/privacy"
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Shield className="h-3 w-3 text-truth" />
            <span>Privacy</span>
          </Link>
        </div>

        <p className="px-2 text-[10px] text-muted-foreground/75">
          Made by <span className="font-medium text-foreground">UditNath Singh</span>
        </p>
      </div>
    </aside>
  );
}
