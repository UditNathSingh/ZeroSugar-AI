import { createClient } from "@/lib/supabase/client";
import type { Conversation, Message, ModelMode } from "@/lib/types";

/**
 * Cloud CRUD helpers for authenticated Supabase users.
 * Always scoped by RLS on the server; client never supplies trusted user_id from request bodies.
 */
export async function fetchCloudConversations(): Promise<Conversation[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data: convos, error } = await supabase
    .from("conversations")
    .select(
      "id, title, is_pinned, folder_name, model_id, created_at, updated_at"
    )
    .order("is_pinned", { ascending: false })
    .order("updated_at", { ascending: false });

  if (error || !convos) return [];

  const { data: msgs } = await supabase
    .from("messages")
    .select(
      "id, conversation_id, parent_message_id, role, content, model_used, citations, critique_notes, feedback, created_at"
    )
    .order("created_at", { ascending: true });

  const msgsByConvo: Record<string, Message[]> = {};
  for (const row of msgs ?? []) {
    const mapped: Message = {
      id: row.id,
      conversationId: row.conversation_id,
      parentMessageId: row.parent_message_id,
      role: row.role,
      content: row.content,
      modelUsed: row.model_used ?? undefined,
      citations: Array.isArray(row.citations) ? row.citations : undefined,
      critiqueNotes: row.critique_notes ?? undefined,
      feedback: row.feedback ?? null,
      createdAt: row.created_at,
    };
    if (!msgsByConvo[row.conversation_id]) {
      msgsByConvo[row.conversation_id] = [];
    }
    msgsByConvo[row.conversation_id].push(mapped);
  }

  return convos.map((c) => ({
    id: c.id,
    title: c.title,
    isPinned: c.is_pinned,
    folderName: c.folder_name,
    activeSkills: [],
    modelMode: (c.model_id as ModelMode) ?? "auto",
    webSearchEnabled: false,
    deepHonestMode: false,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    messages: msgsByConvo[c.id] ?? [],
  }));
}

export async function upsertCloudConversation(
  convo: Conversation
): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("conversations").upsert({
    id: convo.id,
    user_id: user.id,
    title: convo.title,
    is_pinned: convo.isPinned,
    folder_name: convo.folderName ?? null,
    model_id: convo.modelMode,
    updated_at: convo.updatedAt,
  });
}

export async function upsertCloudMessage(message: Message): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("messages").upsert({
    id: message.id,
    conversation_id: message.conversationId,
    parent_message_id: message.parentMessageId,
    user_id: user.id,
    role: message.role,
    content: message.content,
    model_used: message.modelUsed ?? null,
    citations: message.citations ?? [],
    critique_notes: message.critiqueNotes ?? null,
    feedback: message.feedback ?? null,
    created_at: message.createdAt,
  });
}

export async function deleteCloudConversation(id: string): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;
  await supabase.from("conversations").delete().eq("id", id);
}
