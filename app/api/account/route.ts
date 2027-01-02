import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

/**
 * Deletes the authenticated user's Postgres rows (cascades from auth.users)
 * and signs them out. Never accepts a user_id from the request body.
 */
export async function DELETE() {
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

  const admin = createAdminClient();
  if (!admin) {
    return Response.json(
      { error: "Server admin client not configured" },
      { status: 503 }
    );
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    logger.error("account_delete_failed", { userId: user.id });
    return Response.json({ error: "Failed to delete account" }, { status: 500 });
  }

  await supabase.auth.signOut();
  logger.info("account_deleted", { userId: user.id });
  return Response.json({ ok: true });
}
