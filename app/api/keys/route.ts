import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptApiKey } from "@/lib/security/crypto";
import { logger } from "@/lib/logger";

const saveKeySchema = z.object({
  provider: z.enum(["groq", "gemini", "cerebras", "openrouter", "cloudflare"]),
  apiKey: z.string().trim().min(10).max(500),
});

const deleteKeySchema = z.object({
  provider: z.enum(["groq", "gemini", "cerebras", "openrouter", "cloudflare"]),
});

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return Response.json({ keys: [], configured: false });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return Response.json(
      { error: "Server vault not configured" },
      { status: 503 }
    );
  }

  const { data, error } = await admin
    .from("user_api_keys")
    .select("provider, key_hint, created_at")
    .eq("user_id", user.id);

  if (error) {
    logger.error("byok_list_failed", { userId: user.id });
    return Response.json({ error: "Failed to load keys" }, { status: 500 });
  }

  return Response.json({ keys: data ?? [], configured: true });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return Response.json(
      { error: "Supabase not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let parsed;
  try {
    parsed = saveKeySchema.safeParse(await req.json());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json({ error: "Invalid key payload" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return Response.json(
      { error: "Server vault not configured" },
      { status: 503 }
    );
  }

  try {
    const encrypted = encryptApiKey(parsed.data.apiKey);
    const { error } = await admin.from("user_api_keys").upsert(
      {
        user_id: user.id,
        provider: parsed.data.provider,
        encrypted_key: encrypted.encryptedKey,
        iv: encrypted.iv,
        auth_tag: encrypted.authTag,
        key_hint: encrypted.keyHint,
      },
      { onConflict: "user_id,provider" }
    );

    if (error) throw error;

    return Response.json({
      provider: parsed.data.provider,
      key_hint: encrypted.keyHint,
    });
  } catch (err) {
    logger.error("byok_save_failed", {
      provider: parsed.data.provider,
      message: err instanceof Error ? err.message : "unknown",
    });
    return Response.json(
      {
        error:
          "Failed to encrypt/store key. Ensure BYOK_ENCRYPTION_SECRET is a 64-char hex string.",
      },
      { status: 500 }
    );
  }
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
    parsed = deleteKeySchema.safeParse(await req.json());
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json({ error: "Invalid provider" }, { status: 400 });
  }

  const { error } = await supabase
    .from("user_api_keys")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", parsed.data.provider);

  if (error) {
    return Response.json({ error: "Failed to delete key" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
