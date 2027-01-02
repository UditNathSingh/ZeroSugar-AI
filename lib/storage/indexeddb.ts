import { del, get, set } from "idb-keyval";
import type { Conversation } from "@/lib/types";

const IDB_CONVERSATIONS_KEY = "zerosugarai_idb_conversations_v1";
const IDB_LOCAL_MODE_KEY = "zerosugarai_local_only_mode";

export async function loadLocalConversations(): Promise<Conversation[]> {
  if (typeof window === "undefined") return [];
  try {
    const data = await get<Conversation[]>(IDB_CONVERSATIONS_KEY);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function saveLocalConversations(
  conversations: Conversation[]
): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await set(IDB_CONVERSATIONS_KEY, conversations);
  } catch {
    // Fallback ignored when storage is blocked (e.g., private browsing)
  }
}

export async function clearLocalConversations(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await del(IDB_CONVERSATIONS_KEY);
  } catch {
    // Ignore
  }
}

export async function loadLocalOnlyPreference(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const stored = await get<boolean>(IDB_LOCAL_MODE_KEY);
    return stored ?? false;
  } catch {
    return false;
  }
}

export async function saveLocalOnlyPreference(enabled: boolean): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await set(IDB_LOCAL_MODE_KEY, enabled);
  } catch {
    // Ignore
  }
}
