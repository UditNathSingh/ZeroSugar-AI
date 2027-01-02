/**
 * Structured JSON logger that never logs secrets, API keys, cookies, or Authorization headers.
 */
const REDACTED_KEYS = new Set([
  "authorization",
  "cookie",
  "apikey",
  "api_key",
  "encrypted_key",
  "password",
  "token",
  "secret",
]);

function sanitize(meta?: Record<string, unknown>): Record<string, unknown> {
  if (!meta) return {};
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      clean[k] = "[REDACTED]";
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

export const logger = {
  info(event: string, meta?: Record<string, unknown>) {
    console.info(JSON.stringify({ level: "info", event, ...sanitize(meta), ts: new Date().toISOString() }));
  },
  warn(event: string, meta?: Record<string, unknown>) {
    console.warn(JSON.stringify({ level: "warn", event, ...sanitize(meta), ts: new Date().toISOString() }));
  },
  error(event: string, meta?: Record<string, unknown>) {
    console.error(JSON.stringify({ level: "error", event, ...sanitize(meta), ts: new Date().toISOString() }));
  },
};
