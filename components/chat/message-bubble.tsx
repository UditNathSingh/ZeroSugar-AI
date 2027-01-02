"use client";

import * as React from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Pencil,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type { Message } from "@/lib/types";
import { MarkdownRenderer } from "@/components/chat/markdown-renderer";
import { CritiqueBadge } from "@/components/chat/critique-badge";
import { ErrorBoundary } from "@/components/chat/error-boundary";
import { ThinkingSpinner } from "@/components/effects/thinking-spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  message: Message;
  siblings: Message[];
  onSwitchBranch: (parentKey: string, targetId: string) => void;
  onEditUser: (message: Message, newContent: string) => void;
  onRegenerate: (message: Message) => void;
  onFeedback: (messageId: string, value: -1 | 1 | null) => void;
}

export function MessageBubble({
  message,
  siblings,
  onSwitchBranch,
  onEditUser,
  onRegenerate,
  onFeedback,
}: MessageBubbleProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(message.content);
  const [copied, setCopied] = React.useState(false);

  const parentKey = message.parentMessageId ?? "__root__";
  const branchIndex = siblings.findIndex((m) => m.id === message.id);
  const hasBranches = siblings.length > 1;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (message.role === "user") {
    return (
      <div className="group flex flex-col items-end gap-1 animate-message-in">
        {editing ? (
          <div className="w-full max-w-[85%] rounded-2xl border border-border bg-card p-3">
            <textarea
              autoFocus
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none"
            />
            <div className="mt-2 flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setDraft(message.content);
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={!draft.trim()}
                onClick={() => {
                  onEditUser(message, draft.trim());
                  setEditing(false);
                }}
              >
                Save &amp; Branch
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-[85%] rounded-2xl bg-secondary px-4 py-2.5 text-sm leading-relaxed text-foreground">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
        )}

        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          {hasBranches && (
            <div className="mr-1 inline-flex items-center gap-0.5 text-[11px] font-mono text-muted-foreground">
              <button
                type="button"
                disabled={branchIndex <= 0}
                aria-label="Previous branch"
                onClick={() =>
                  onSwitchBranch(parentKey, siblings[branchIndex - 1].id)
                }
                className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span>
                {branchIndex + 1}/{siblings.length}
              </span>
              <button
                type="button"
                disabled={branchIndex >= siblings.length - 1}
                aria-label="Next branch"
                onClick={() =>
                  onSwitchBranch(parentKey, siblings[branchIndex + 1].id)
                }
                className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setDraft(message.content);
              setEditing(true);
            }}
            aria-label="Edit message"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy message"
            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-truth" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3 animate-message-in">
      <div
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border bg-card text-[11px] font-bold text-foreground transition-colors",
          message.isStreaming
            ? "border-[#D97757]/60 animate-avatar-glow"
            : "border-border"
        )}
      >
        0S
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-medium text-foreground">ZeroSugarAI</span>
          {message.modelUsed && (
            <span className="font-mono text-[10px]">{message.modelUsed}</span>
          )}
          {message.isStreaming && message.content && (
            <ThinkingSpinner compact className="ml-0.5" />
          )}
        </div>

        <ErrorBoundary>
          {message.isStreaming && !message.content ? (
            <div className="py-1">
              <ThinkingSpinner />
            </div>
          ) : (
            <div className="relative">
              <MarkdownRenderer content={message.content} />
              {message.isStreaming && (
                <span
                  aria-hidden="true"
                  className="ml-1 inline-block h-3.5 w-1.5 rounded-[2px] bg-[#D97757] align-middle animate-caret-blink"
                />
              )}
            </div>
          )}
        </ErrorBoundary>

        {message.citations && message.citations.length > 0 && !message.isStreaming && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {message.citations.map((cite) => (
              <a
                key={cite.url}
                href={cite.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-truth/40 hover:text-foreground"
              >
                <ExternalLink className="h-3 w-3 text-truth" />
                <span>{cite.domain}</span>
              </a>
            ))}
          </div>
        )}

        {message.critiqueNotes && !message.isStreaming && (
          <CritiqueBadge notes={message.critiqueNotes} />
        )}

        {!message.isStreaming && (
          <div className="mt-2 flex items-center gap-1 text-muted-foreground">
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy response"
              className="rounded p-1 transition-colors hover:bg-accent hover:text-foreground"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-truth" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onRegenerate(message)}
              aria-label="Regenerate response"
              className="rounded p-1 transition-colors hover:bg-accent hover:text-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onFeedback(message.id, message.feedback === 1 ? null : 1)
              }
              aria-label="Thumbs up"
              aria-pressed={message.feedback === 1}
              className={cn(
                "rounded p-1 transition-colors hover:bg-accent hover:text-foreground",
                message.feedback === 1 && "text-truth"
              )}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onFeedback(message.id, message.feedback === -1 ? null : -1)
              }
              aria-label="Thumbs down"
              aria-pressed={message.feedback === -1}
              className={cn(
                "rounded p-1 transition-colors hover:bg-accent hover:text-foreground",
                message.feedback === -1 && "text-destructive"
              )}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>

            {hasBranches && (
              <div className="ml-2 inline-flex items-center gap-0.5 font-mono text-[11px]">
                <button
                  type="button"
                  disabled={branchIndex <= 0}
                  aria-label="Previous response branch"
                  onClick={() =>
                    onSwitchBranch(parentKey, siblings[branchIndex - 1].id)
                  }
                  className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span>
                  {branchIndex + 1}/{siblings.length}
                </span>
                <button
                  type="button"
                  disabled={branchIndex >= siblings.length - 1}
                  aria-label="Next response branch"
                  onClick={() =>
                    onSwitchBranch(parentKey, siblings[branchIndex + 1].id)
                  }
                  className="rounded p-0.5 hover:bg-accent disabled:opacity-30"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
