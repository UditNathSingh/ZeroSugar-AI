export type ProviderId =
  | "groq"
  | "gemini"
  | "cerebras"
  | "openrouter"
  | "cloudflare";

interface ProviderState {
  cooldownUntil: number;
  consecutiveFailures: number;
  lastErrorStatus?: number;
}

const DEFAULT_COOLDOWN_MS = 60_000;
const DAILY_QUOTA_COOLDOWN_MS = 15 * 60_000;

const states = new Map<ProviderId, ProviderState>();

export function isProviderHealthy(provider: ProviderId): boolean {
  const state = states.get(provider);
  if (!state) return true;
  return Date.now() >= state.cooldownUntil;
}

export function markProviderFailure(
  provider: ProviderId,
  status?: number,
  dailyExhausted = false
): void {
  const prev = states.get(provider);
  const failures = (prev?.consecutiveFailures ?? 0) + 1;
  const cooldownMs = dailyExhausted
    ? DAILY_QUOTA_COOLDOWN_MS
    : Math.min(DEFAULT_COOLDOWN_MS * Math.pow(2, Math.max(0, failures - 1)), 10 * 60_000);

  states.set(provider, {
    cooldownUntil: Date.now() + cooldownMs,
    consecutiveFailures: failures,
    lastErrorStatus: status,
  });
}

export function markProviderSuccess(provider: ProviderId): void {
  states.delete(provider);
}

export function getProviderHealthSnapshot(): Record<
  ProviderId,
  { healthy: boolean; cooldownSeconds: number; lastErrorStatus?: number }
> {
  const ids: ProviderId[] = ["groq", "gemini", "cerebras", "openrouter", "cloudflare"];
  const now = Date.now();
  return ids.reduce(
    (acc, id) => {
      const s = states.get(id);
      const remaining = s && s.cooldownUntil > now ? Math.ceil((s.cooldownUntil - now) / 1000) : 0;
      acc[id] = {
        healthy: remaining === 0,
        cooldownSeconds: remaining,
        lastErrorStatus: s?.lastErrorStatus,
      };
      return acc;
    },
    {} as Record<
      ProviderId,
      { healthy: boolean; cooldownSeconds: number; lastErrorStatus?: number }
    >
  );
}
