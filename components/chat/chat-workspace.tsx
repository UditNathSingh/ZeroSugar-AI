"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, PanelLeftOpen, Sparkles } from "lucide-react";
import type { Conversation, Message, ModelMode, SkillSlug } from "@/lib/types";
import {
  buildActiveThread,
  createConversation,
  deriveChatTitle,
} from "@/lib/store";
import {
  loadLocalConversations,
  loadLocalOnlyPreference,
  saveLocalConversations,
  saveLocalOnlyPreference,
} from "@/lib/storage/indexeddb";
import { createClient } from "@/lib/supabase/client";
import {
  deleteCloudConversation,
  fetchCloudConversations,
  upsertCloudConversation,
  upsertCloudMessage,
} from "@/lib/supabase/conversations";
import { STARTER_PROMPTS } from "@/lib/skills/constants";
import { generateId } from "@/lib/utils";
import { Sidebar } from "@/components/sidebar/sidebar";
import { SearchModal } from "@/components/sidebar/search-modal";
import { MessageBubble } from "@/components/chat/message-bubble";
import { Composer } from "@/components/chat/composer";
import { BlurText } from "@/components/effects/blur-text";
import { SpotlightCard } from "@/components/effects/spotlight-card";
import { DotPattern } from "@/components/effects/dot-pattern";
import { AuroraGlow } from "@/components/effects/aurora-glow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ChatWorkspace({ initialChatId }: { initialChatId?: string }) {
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [hydrated, setHydrated] = React.useState(false);
  const [activeId, setActiveId] = React.useState<string | null>(
    initialChatId ?? null
  );
  const [branchSelection, setBranchSelection] = React.useState<
    Record<string, string>
  >({});
  const [draft, setDraft] = React.useState("");
  const [activeSkills, setActiveSkills] = React.useState<SkillSlug[]>([]);
  const [modelMode, setModelMode] = React.useState<ModelMode>("auto");
  const [webSearchEnabled, setWebSearchEnabled] = React.useState(false);
  const [deepHonestMode, setDeepHonestMode] = React.useState(false);
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [localOnlyMode, setLocalOnlyMode] = React.useState(false);
  const [userEmail, setUserEmail] = React.useState<string | null>(null);

  const abortRef = React.useRef<AbortController | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    let active = true;
    (async () => {
      const supabase = createClient();
      let signedInEmail: string | null = null;
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        signedInEmail = user?.email ?? null;
      }
      if (!active) return;
      setUserEmail(signedInEmail);

      if (signedInEmail) {
        const preferLocal = await loadLocalOnlyPreference();
        if (!active) return;
        // Default signed-in users to cloud sync unless they explicitly enabled Local-Only
        setLocalOnlyMode(preferLocal);
        const loaded = preferLocal
          ? await loadLocalConversations()
          : await fetchCloudConversations();
        if (!active) return;
        setConversations(loaded);
        if (initialChatId && loaded.some((c) => c.id === initialChatId)) {
          setActiveId(initialChatId);
        }
      } else {
        // Guests: never load or persist chat history across reloads
        setLocalOnlyMode(false);
        setConversations([]);
      }
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [initialChatId]);

  React.useEffect(() => {
    if (!hydrated || !userEmail) return;
    if (localOnlyMode) {
      void saveLocalConversations(conversations);
    }
  }, [conversations, hydrated, localOnlyMode, userEmail]);

  const activeConversation = React.useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const { thread, siblingsByParent } = React.useMemo(() => {
    if (!activeConversation) return { thread: [], siblingsByParent: {} };
    return buildActiveThread(activeConversation.messages, branchSelection);
  }, [activeConversation, branchSelection]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length, isStreaming]);

  const stopStreaming = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const handleNewChat = React.useCallback(() => {
    stopStreaming();
    setActiveId(null);
    setBranchSelection({});
    setDraft("");
    setMobileMenuOpen(false);
  }, [stopStreaming]);

  // Global keyboard shortcuts: Cmd+K, Cmd+Shift+O, Esc
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "o"
      ) {
        e.preventDefault();
        handleNewChat();
      } else if (e.key === "Escape" && isStreaming) {
        e.preventDefault();
        stopStreaming();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNewChat, isStreaming, stopStreaming]);

  const streamAssistantReply = async (
    convoId: string,
    parentUserMsg: Message,
    opts: {
      skills: SkillSlug[];
      modelMode: ModelMode;
      webSearchEnabled: boolean;
      deepHonestMode: boolean;
    }
  ) => {
    stopStreaming();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    const assistantId = generateId();
    const assistantMsg: Message = {
      id: assistantId,
      conversationId: convoId,
      parentMessageId: parentUserMsg.id,
      role: "assistant",
      content: "",
      isStreaming: true,
      createdAt: new Date().toISOString(),
    };

    setBranchSelection((prev) => ({
      ...prev,
      [parentUserMsg.id]: assistantId,
    }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convoId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, assistantMsg],
            }
          : c
      )
    );

    try {
      const priorHistory = thread
        .filter(
          (m) =>
            (m.role === "user" || m.role === "assistant") &&
            m.id !== parentUserMsg.id &&
            !m.isStreaming &&
            m.content.trim().length > 0 &&
            !m.content.startsWith("Could not get a response:")
        )
        .slice(-6)
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content.slice(0, 4000),
        }));

      const doChatFetch = async () =>
        fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: parentUserMsg.content,
            history: priorHistory,
            skills: opts.skills,
            modelMode: opts.modelMode,
            webSearchEnabled: opts.webSearchEnabled,
            deepHonestMode: opts.deepHonestMode,
          }),
        });

      let res: Response;
      try {
        res = await doChatFetch();
        if (res.status >= 500 && !controller.signal.aborted) {
          await new Promise((r) => setTimeout(r, 450));
          res = await doChatFetch();
        }
      } catch (fetchErr) {
        if (controller.signal.aborted) throw fetchErr;
        await new Promise((r) => setTimeout(r, 450));
        res = await doChatFetch();
      }

      if (!res.ok || !res.body) {
        let serverError = `HTTP ${res.status}`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson.error) serverError = errJson.error;
        } catch {
          // Response body was not JSON
        }
        throw new Error(serverError);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantContent = "";
      let assistantModelUsed: string | undefined;
      let assistantCitations: Message["citations"] | undefined;
      let assistantCritiqueNotes: string | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const rawData = line.slice(5).trim();
          if (!rawData) continue;
          let payload: {
            type: "delta" | "meta" | "done";
            text?: string;
            modelUsed?: string;
            citations?: Message["citations"];
            critiqueNotes?: string;
          };
          try {
            payload = JSON.parse(rawData);
          } catch {
            continue;
          }

          if (payload.type === "delta" && payload.text) {
            assistantContent += payload.text;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convoId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantId
                          ? { ...m, content: m.content + payload.text }
                          : m
                      ),
                    }
                  : c
              )
            );
          } else if (payload.type === "meta") {
            assistantModelUsed = payload.modelUsed;
            assistantCitations = payload.citations;
            assistantCritiqueNotes = payload.critiqueNotes;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convoId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantId
                          ? {
                              ...m,
                              modelUsed: payload.modelUsed,
                              citations: payload.citations,
                              critiqueNotes: payload.critiqueNotes,
                            }
                          : m
                      ),
                    }
                  : c
              )
            );
          }
        }
      }

      if (userEmail && !localOnlyMode && assistantContent.trim()) {
        void upsertCloudMessage({
          ...assistantMsg,
          content: assistantContent,
          modelUsed: assistantModelUsed,
          citations: assistantCitations,
          critiqueNotes: assistantCritiqueNotes,
          isStreaming: false,
        });
      }
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === "AbortError";
      const detail =
        err instanceof Error && err.message ? err.message : "Network error.";
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convoId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: aborted
                          ? m.content || "_Generation stopped._"
                          : m.content
                            ? `${m.content}\n\n_Stream interrupted (${detail}). Click Regenerate to retry._`
                            : `Could not get a response: ${detail}. Click the regenerate button below to retry.`,
                      }
                    : m
                ),
              }
            : c
        )
      );
    } finally {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convoId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId ? { ...m, isStreaming: false } : m
                ),
              }
            : c
        )
      );
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const handleSend = async (
    overridePrompt?: string,
    overrideOpts?: {
      skills?: SkillSlug[];
      deepHonest?: boolean;
    }
  ) => {
    const text = (overridePrompt ?? draft).trim();
    if (!text || isStreaming) return;

    const skills = overrideOpts?.skills ?? activeSkills;
    const deepHonest = overrideOpts?.deepHonest ?? deepHonestMode;
    if (overrideOpts?.skills) setActiveSkills(overrideOpts.skills);
    if (overrideOpts?.deepHonest !== undefined) {
      setDeepHonestMode(overrideOpts.deepHonest);
    }

    setDraft("");

    let targetConvo = activeConversation;
    const parentId = thread.length > 0 ? thread[thread.length - 1].id : null;

      if (!targetConvo) {
        targetConvo = createConversation({
          title: deriveChatTitle(text),
          activeSkills: skills,
          modelMode,
          webSearchEnabled,
          deepHonestMode: deepHonest,
        });
        setConversations((prev) => [targetConvo!, ...prev]);
        setActiveId(targetConvo.id);
        if (userEmail && !localOnlyMode) void upsertCloudConversation(targetConvo);
      }

      const userMsg: Message = {
        id: generateId(),
        conversationId: targetConvo.id,
        parentMessageId: parentId,
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };

      const convoId = targetConvo.id;
      const branchKey = parentId ?? "__root__";
      setBranchSelection((prev) => ({ ...prev, [branchKey]: userMsg.id }));
      if (userEmail && !localOnlyMode) void upsertCloudMessage(userMsg);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convoId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );

    await streamAssistantReply(convoId, userMsg, {
      skills,
      modelMode,
      webSearchEnabled,
      deepHonestMode: deepHonest,
    });
  };

  const handleEditUser = async (message: Message, newContent: string) => {
    if (!activeConversation || isStreaming) return;
    const editedMsg: Message = {
      id: generateId(),
      conversationId: activeConversation.id,
      parentMessageId: message.parentMessageId,
      role: "user",
      content: newContent,
      createdAt: new Date().toISOString(),
    };

    const branchKey = message.parentMessageId ?? "__root__";
    setBranchSelection((prev) => ({ ...prev, [branchKey]: editedMsg.id }));

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: [...c.messages, editedMsg],
            }
          : c
      )
    );

    await streamAssistantReply(activeConversation.id, editedMsg, {
      skills: activeSkills,
      modelMode,
      webSearchEnabled,
      deepHonestMode,
    });
  };

  const handleRegenerate = async (assistantMessage: Message) => {
    if (!activeConversation || isStreaming || !assistantMessage.parentMessageId)
      return;
    const parentUser = activeConversation.messages.find(
      (m) => m.id === assistantMessage.parentMessageId
    );
    if (!parentUser) return;

    await streamAssistantReply(activeConversation.id, parentUser, {
      skills: activeSkills,
      modelMode,
      webSearchEnabled,
      deepHonestMode,
    });
  };

  const handleFeedback = (messageId: string, value: -1 | 1 | null) => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, feedback: value } : m
              ),
            }
          : c
      )
    );
  };

  const toggleSkill = (slug: SkillSlug) => {
    setActiveSkills((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
    if (slug === "fact-checker" && !activeSkills.includes(slug)) {
      setWebSearchEnabled(true);
    }
  };

  const handleToggleLocalOnly = async (next: boolean) => {
    setLocalOnlyMode(next);
    await saveLocalOnlyPreference(next);
    if (!next && userEmail) {
      const cloud = await fetchCloudConversations();
      if (cloud.length > 0) setConversations(cloud);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    setUserEmail(null);
    setLocalOnlyMode(false);
    setConversations([]);
    setActiveId(null);
    setBranchSelection({});
  };

  const sidebarProps = {
    conversations: [...conversations].sort(
      (a, b) =>
        Number(b.isPinned) - Number(a.isPinned) ||
        b.updatedAt.localeCompare(a.updatedAt)
    ),
    activeId,
    collapsed: sidebarCollapsed,
    localOnlyMode,
    userEmail,
    onToggleLocalOnly: handleToggleLocalOnly,
    onSignOut: handleSignOut,
    onToggleCollapse: () => setSidebarCollapsed((p) => !p),
    onNewChat: handleNewChat,
    onSelect: (id: string) => {
      stopStreaming();
      setActiveId(id);
      setBranchSelection({});
      setMobileMenuOpen(false);
    },
    onOpenSearch: () => setSearchOpen(true),
    onTogglePin: (id: string) =>
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const updated = { ...c, isPinned: !c.isPinned };
          if (userEmail && !localOnlyMode) void upsertCloudConversation(updated);
          return updated;
        })
      ),
    onRename: (id: string, title: string) =>
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          const updated = { ...c, title };
          if (userEmail && !localOnlyMode) void upsertCloudConversation(updated);
          return updated;
        })
      ),
    onDelete: (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (userEmail && !localOnlyMode) void deleteCloudConversation(id);
      if (activeId === id) {
        setActiveId(null);
        setBranchSelection({});
      }
    },
  };

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar {...sidebarProps} />
      </div>

      {/* Mobile drawer sidebar */}
      <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 md:hidden" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-64 bg-card shadow-2xl md:hidden"
          >
            <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
            <Sidebar
              {...sidebarProps}
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Main chat column */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {thread.length === 0 && (
          <>
            <AuroraGlow />
            <DotPattern />
          </>
        )}

        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between border-b border-border/60 bg-background/80 px-3 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="h-8 w-8 md:hidden"
            >
              <Menu className="h-4 w-4" />
            </Button>

            {sidebarCollapsed && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                className="hidden h-8 w-8 md:inline-flex"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            )}

            <span className="truncate text-sm font-medium">
              {activeConversation?.title ?? "ZeroSugarAI"}
            </span>
          </div>

          <Badge variant="truth">
            <Sparkles className="h-3 w-3" />
            Truth-First
          </Badge>
        </header>

        <main className="relative z-10 flex-1 overflow-y-auto">
          {thread.length === 0 ? (
            <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-4 py-10">
              <Badge variant="outline" className="mb-4">
                No sugarcoating • \$0/month stack
              </Badge>
              <h1 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
                <BlurText text="What should we stress-test?" />
              </h1>
              <p className="mt-2.5 max-w-md text-center text-sm text-muted-foreground">
                Direct, factual answers with zero flattery. Pick a starter prompt
                or toggle a skill below.
              </p>

              <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item, idx) => (
                  <div
                    key={item.title}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    className="animate-pop-in transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <SpotlightCard
                      onClick={() =>
                        handleSend(item.prompt, {
                          skills: item.skill ? [item.skill] : [],
                          deepHonest: item.deepHonest,
                        })
                      }
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">
                        {item.prompt.replace(/```[\s\S]*?```/g, "[code snippet]")}
                      </p>
                    </SpotlightCard>
                  </div>
                ))}
              </div>

              <p className="mt-6 text-[11px] text-muted-foreground/75 animate-message-in">
                Crafted by{" "}
                <span className="font-medium text-foreground">
                  UditNath Singh
                </span>
              </p>
            </div>
          ) : (
            <div
              aria-live="polite"
              aria-relevant="additions text"
              className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6"
            >
              {thread.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  siblings={
                    siblingsByParent[msg.parentMessageId ?? "__root__"] ?? [msg]
                  }
                  onSwitchBranch={(parentKey, targetId) =>
                    setBranchSelection((prev) => ({
                      ...prev,
                      [parentKey]: targetId,
                    }))
                  }
                  onEditUser={handleEditUser}
                  onRegenerate={handleRegenerate}
                  onFeedback={handleFeedback}
                />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </main>

        <div className="relative z-20 shrink-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-2">
          <Composer
            value={draft}
            onChange={setDraft}
            onSend={() => handleSend()}
            onStop={stopStreaming}
            isStreaming={isStreaming}
            activeSkills={activeSkills}
            onToggleSkill={toggleSkill}
            modelMode={modelMode}
            onChangeModelMode={setModelMode}
            webSearchEnabled={webSearchEnabled}
            onToggleWebSearch={() => setWebSearchEnabled((p) => !p)}
            deepHonestMode={deepHonestMode}
            onToggleDeepHonest={() => setDeepHonestMode((p) => !p)}
          />
        </div>
      </div>

      <SearchModal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        conversations={conversations}
        onSelect={(id) => {
          stopStreaming();
          setActiveId(id);
          setBranchSelection({});
        }}
        onNewChat={handleNewChat}
      />
    </div>
  );
}
