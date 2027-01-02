import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const createSkillSchema = z.object({
  name: z.string().trim().min(2).max(50),
  description: z.string().trim().min(5).max(200),
  systemPrompt: z.string().trim().min(10).max(1200),
  icon: z.string().trim().max(30).default("sparkles"),
  requiresWebSearch: z.boolean().default(false),
});

const deleteSkillSchema = z.object({
  id: z.string().uuid(),
});

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return Response.json({ skills: [] });
  }

  const { data, error } = await supabase
    .from("skills")
    .select("id, slug, name, icon, description, system_prompt, is_system, requires_web_search")
    .order("is_system", { ascending: false })
    .order("created_at", { ascending: true });

  if (error) {
    return Response.json({ error: "Failed to load skills" }, { status: 500 });
  }

  return Response.json({ skills: data ?? [] });
}

export async function POST(req: Request) {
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

  let parsed;
  try {
    parsed = createSkillSchema.safeParse(await req.json());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const slug = `custom-${user.id.slice(0, 8)}-${parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28)}-${Date.now().toString(36)}`;

  const { data, error } = await supabase
    .from("skills")
    .insert({
      user_id: user.id,
      slug,
      name: parsed.data.name,
      description: parsed.data.description,
      system_prompt: parsed.data.systemPrompt,
      icon: parsed.data.icon,
      is_system: false,
      requires_web_search: parsed.data.requiresWebSearch,
    })
    .select("id, slug, name, icon, description, system_prompt, is_system, requires_web_search")
    .single();

  if (error) {
    return Response.json({ error: "Failed to create skill" }, { status: 500 });
  }

  return Response.json({ skill: data }, { status: 201 });
}

export async function DELETE(req: Request) {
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

  let parsed;
  try {
    parsed = deleteSkillSchema.safeParse(await req.json());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json({ error: "Invalid skill ID" }, { status: 400 });
  }

  const { error } = await supabase
    .from("skills")
    .delete()
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .eq("is_system", false);

  if (error) {
    return Response.json({ error: "Failed to delete skill" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
