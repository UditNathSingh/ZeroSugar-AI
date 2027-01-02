import { createAdminClient } from "@/lib/supabase/admin";
import { logger } from "@/lib/logger";

export interface CachedResponse {
  id: string;
  responseText: string;
  modelUsed: string;
  hits: number;
}

export function normalizeQueryKey(query: string): string {
  return query.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 500);
}

/**
 * Looks up public, standalone queries in public.semantic_cache (0 LLM tokens on hit).
 * Never called when web search, attachments, or personal context are active.
 */
export async function lookupSemanticCache(
  query: string,
  skillSlug = "default"
): Promise<CachedResponse | null> {
  const admin = createAdminClient();
  if (!admin) return null;

  const normalized = normalizeQueryKey(query);
  if (normalized.length < 12) return null;

  try {
    const { data, error } = await admin
      .from("semantic_cache")
      .select("id, response_text, model_used, hits")
      .eq("query_text", normalized)
      .eq("skill_slug", skillSlug)
      .gt("expires_at", new Date().toISOString())
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    // Increment hits asynchronously (non-blocking)
    void admin
      .from("semantic_cache")
      .update({ hits: (data.hits ?? 1) + 1 })
      .eq("id", data.id);

    return {
      id: data.id,
      responseText: data.response_text,
      modelUsed: `${data.model_used ?? "cache"} (cached • 0 tokens)`,
      hits: (data.hits ?? 1) + 1,
    };
  } catch (err) {
    logger.warn("semantic_cache_lookup_failed", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return null;
  }
}

export async function storeSemanticCache(params: {
  query: string;
  responseText: string;
  skillSlug?: string;
  modelUsed: string;
}): Promise<void> {
  const admin = createAdminClient();
  if (!admin) return;

  const normalized = normalizeQueryKey(params.query);
  if (normalized.length < 12 || params.responseText.length < 20) return;

  try {
    await admin.from("semantic_cache").insert({
      query_text: normalized,
      response_text: params.responseText.slice(0, 8000),
      skill_slug: params.skillSlug ?? "default",
      model_used: params.modelUsed,
    });
  } catch (err) {
    logger.warn("semantic_cache_store_failed", {
      message: err instanceof Error ? err.message : "unknown",
    });
  }
}
