import { createAdminClient } from "@/lib/supabase/admin";
import { constantTimeEqual } from "@/lib/security/crypto";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

/**
 * Daily retention cleanup endpoint called by GitHub Actions maintenance.yml.
 * Protected with constant-time CRON_SECRET bearer comparison.
 */
export async function POST(req: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret ?? ""}`;

  if (!cronSecret || !constantTimeEqual(authHeader, expected)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return Response.json(
      { error: "Supabase admin not configured" },
      { status: 503 }
    );
  }

  const nowIso = new Date().toISOString();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [attRes, convoRes, cacheRes] = await Promise.all([
    admin.from("attachments").delete().lt("expires_at", nowIso),
    admin
      .from("conversations")
      .delete()
      .eq("is_pinned", false)
      .lt("updated_at", thirtyDaysAgo),
    admin.from("semantic_cache").delete().lt("expires_at", nowIso),
  ]);

  logger.info("cron_cleanup_completed", {
    attachmentsError: Boolean(attRes.error),
    conversationsError: Boolean(convoRes.error),
    cacheError: Boolean(cacheRes.error),
  });

  return Response.json({
    ok: !attRes.error && !convoRes.error && !cacheRes.error,
    cleanedAt: nowIso,
  });
}
