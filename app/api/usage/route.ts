import { createClient } from "@/lib/supabase/server";
import { getProviderHealthSnapshot } from "@/lib/llm/circuit-breaker";
import { getProviderConfigs } from "@/lib/llm/providers";

const DAILY_FREE_LIMIT = 20;

export async function GET() {
  const health = getProviderHealthSnapshot();
  const providers = getProviderConfigs().map((p) => ({
    id: p.id,
    name: p.name,
    configured: Boolean(p.getApiKey()) && Boolean(p.baseUrl),
    ...health[p.id],
  }));

  const supabase = await createClient();
  if (!supabase) {
    return Response.json({
      signedIn: false,
      usedToday: 0,
      dailyLimit: DAILY_FREE_LIMIT,
      providers,
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({
      signedIn: false,
      usedToday: 0,
      dailyLimit: DAILY_FREE_LIMIT,
      providers,
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from("usage_logs")
    .select("request_count, tokens_used")
    .eq("user_id", user.id)
    .eq("usage_date", today)
    .maybeSingle();

  return Response.json({
    signedIn: true,
    usedToday: data?.request_count ?? 0,
    tokensToday: data?.tokens_used ?? 0,
    dailyLimit: DAILY_FREE_LIMIT,
    providers,
  });
}
