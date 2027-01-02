import { createClient } from "@/lib/supabase/server";
import { getProviderHealthSnapshot } from "@/lib/llm/circuit-breaker";
import { getProviderConfigs } from "@/lib/llm/providers";

export async function GET() {
  let dbOk = false;

  try {
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase
        .from("skills")
        .select("id")
        .limit(1);
      dbOk = !error;
    }
  } catch {
    dbOk = false;
  }

  const health = getProviderHealthSnapshot();
  const configuredProviders = getProviderConfigs()
    .filter((p) => Boolean(p.getApiKey()) && Boolean(p.baseUrl))
    .map((p) => ({
      id: p.id,
      healthy: health[p.id]?.healthy ?? true,
    }));

  return Response.json({
    ok: true,
    db: dbOk ? "ok" : "unavailable",
    providers: configuredProviders,
    ts: new Date().toISOString(),
  });
}
