import type { Conversation, Message, ModelMode, SkillSlug } from "@/lib/types";
import { generateId } from "@/lib/utils";

const STORAGE_KEY = "zerosugarai_conversations_v1";

export function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors in Phase 1 mock persistence
  }
}

export function createConversation(options?: {
  title?: string;
  activeSkills?: SkillSlug[];
  modelMode?: ModelMode;
  webSearchEnabled?: boolean;
  deepHonestMode?: boolean;
}): Conversation {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    title: options?.title ?? "New Chat",
    isPinned: false,
    activeSkills: options?.activeSkills ?? [],
    modelMode: options?.modelMode ?? "auto",
    webSearchEnabled: options?.webSearchEnabled ?? false,
    deepHonestMode: options?.deepHonestMode ?? false,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function deriveChatTitle(prompt: string): string {
  const clean = prompt.replace(/```[\s\S]*?```/g, "").replace(/\s+/g, " ").trim();
  if (!clean) return "Code Review";
  return clean.length > 44 ? `${clean.slice(0, 44)}…` : clean;
}

/**
 * Given a flat message list with parentMessageId pointers and a map of
 * selected branch index per parent key, compute the active linear path.
 */
export function buildActiveThread(
  messages: Message[],
  branchSelection: Record<string, string>
): {
  thread: Message[];
  siblingsByParent: Record<string, Message[]>;
} {
  const siblingsByParent: Record<string, Message[]> = {};
  for (const msg of messages) {
    const key = msg.parentMessageId ?? "__root__";
    if (!siblingsByParent[key]) siblingsByParent[key] = [];
    siblingsByParent[key].push(msg);
  }

  for (const key of Object.keys(siblingsByParent)) {
    siblingsByParent[key].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  const thread: Message[] = [];
  let currentKey = "__root__";

  while (siblingsByParent[currentKey]?.length) {
    const siblings = siblingsByParent[currentKey];
    const selectedId = branchSelection[currentKey];
    const chosen =
      siblings.find((m) => m.id === selectedId) ?? siblings[siblings.length - 1];
    thread.push(chosen);
    currentKey = chosen.id;
  }

  return { thread, siblingsByParent };
}
