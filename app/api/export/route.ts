import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return Response.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const format = new URL(req.url).searchParams.get("format") ?? "json";

  const { data: conversations, error } = await supabase
    .from("conversations")
    .select("id, title, is_pinned, folder_name, model_id, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return Response.json({ error: "Failed to export chats" }, { status: 500 });
  }

  const { data: messages } = await supabase
    .from("messages")
    .select("id, conversation_id, parent_message_id, role, content, model_used, critique_notes, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  const grouped = (conversations ?? []).map((c) => ({
    ...c,
    messages: (messages ?? []).filter((m) => m.conversation_id === c.id),
  }));

  if (format === "md" || format === "markdown") {
    const markdown = grouped
      .map((c) => {
        const header = `# ${c.title}\n\n_Updated: ${c.updated_at}_\n`;
        const turns = c.messages
          .map((m) => `### ${m.role.toUpperCase()}\n\n${m.content}\n`)
          .join("\n---\n\n");
        return `${header}\n${turns}`;
      })
      .join("\n\n====================\n\n");

    return new Response(markdown, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": 'attachment; filename="zerosugarai-export.md"',
      },
    });
  }

  return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), conversations: grouped }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="zerosugarai-export.json"',
    },
  });
}
