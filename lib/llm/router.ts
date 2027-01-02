import type { ModelMode } from "@/lib/types";
import {
  isProviderHealthy,
  markProviderFailure,
  markProviderSuccess,
  type ProviderId,
} from "@/lib/llm/circuit-breaker";
import {
  getProviderConfigById,
  getProviderConfigs,
} from "@/lib/llm/providers";
import { logger } from "@/lib/logger";

export interface ChatMessageInput {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface RouterOptions {
  messages: ChatMessageInput[];
  modelMode: ModelMode;
  maxTokens?: number;
  temperature?: number;
  signal?: AbortSignal;
  byok?: {
    provider: ProviderId;
    apiKey: string;
    model?: string;
  };
}

export interface StreamResult {
  provider: ProviderId;
  modelUsed: string;
  stream: ReadableStream<string>;
}

const TTFT_TIMEOUT_MS = 20_000;

function getPriorityOrder(modelMode: ModelMode): ProviderId[] {
  switch (modelMode) {
    case "fast":
      return ["groq", "cerebras", "gemini", "openrouter", "cloudflare"];
    case "long-context":
      return ["gemini", "openrouter", "groq", "cloudflare"];
    case "auto":
    default:
      return ["groq", "gemini", "cerebras", "openrouter", "cloudflare"];
  }
}

export function hasAnyConfiguredProvider(): boolean {
  return getProviderConfigs().some(
    (p) => Boolean(p.getApiKey()) && Boolean(p.baseUrl)
  );
}

async function fetchProviderStream(params: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessageInput[];
  maxTokens: number;
  temperature: number;
  extraHeaders?: Record<string, string>;
  signal?: AbortSignal;
}): Promise<ReadableStream<string>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TTFT_TIMEOUT_MS);

  const onOuterAbort = () => controller.abort();
  params.signal?.addEventListener("abort", onOuterAbort, { once: true });

  let res: Response;
  try {
    res = await fetch(params.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey}`,
        ...(params.extraHeaders ?? {}),
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: params.model,
        messages: params.messages,
        stream: true,
        max_tokens: params.maxTokens,
        temperature: params.temperature,
      }),
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok || !res.body) {
    params.signal?.removeEventListener("abort", onOuterAbort);
    const err = new Error(`Provider HTTP ${res.status}`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  return new ReadableStream<string>({
    async start(streamController) {
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            if (buffer.trim().startsWith("data:")) {
              const tail = buffer.trim().slice(5).trim();
              if (tail && tail !== "[DONE]") {
                try {
                  const json = JSON.parse(tail) as {
                    choices?: { delta?: { content?: string } }[];
                  };
                  const delta = json.choices?.[0]?.delta?.content;
                  if (delta) streamController.enqueue(delta);
                } catch {
                  // Ignore trailing partial SSE frame
                }
              }
            }
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            try {
              const json = JSON.parse(data) as {
                choices?: { delta?: { content?: string } }[];
              };
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) {
                streamController.enqueue(delta);
              }
            } catch {
              // Ignore malformed partial SSE frame
            }
          }
        }
        streamController.close();
      } catch (e) {
        if (!params.signal?.aborted) {
          streamController.error(e);
        } else {
          streamController.close();
        }
      } finally {
        params.signal?.removeEventListener("abort", onOuterAbort);
      }
    },
    cancel() {
      params.signal?.removeEventListener("abort", onOuterAbort);
      controller.abort();
    },
  });
}

export async function routeChatCompletion(
  options: RouterOptions
): Promise<StreamResult> {
  const maxTokens = options.maxTokens ?? 2048;
  const temperature = options.temperature ?? 0.3;

  // 1. BYOK override bypasses shared free pool & circuit breaker
  if (options.byok) {
    const cfg = getProviderConfigById(options.byok.provider);
    if (!cfg || !cfg.baseUrl) {
      throw new Error(`Unsupported BYOK provider: ${options.byok.provider}`);
    }
    const model = options.byok.model ?? cfg.defaultModel;
    const stream = await fetchProviderStream({
      baseUrl: cfg.baseUrl,
      apiKey: options.byok.apiKey,
      model,
      messages: options.messages,
      maxTokens,
      temperature,
      extraHeaders: cfg.extraHeaders,
      signal: options.signal,
    });
    return {
      provider: cfg.id,
      modelUsed: `${cfg.id}/${model} (BYOK)`,
      stream,
    };
  }

  // 2. Shared free-tier failover chain
  const order = getPriorityOrder(options.modelMode);
  const available = order
    .map((id) => getProviderConfigById(id))
    .filter(
      (cfg): cfg is NonNullable<typeof cfg> =>
        Boolean(cfg) && Boolean(cfg!.getApiKey()) && Boolean(cfg!.baseUrl)
    );

  if (available.length === 0) {
    throw new Error("NO_PROVIDERS_CONFIGURED");
  }

  // Prefer healthy providers first, then cooling-down providers as last resort
  const candidates = [
    ...available.filter((p) => isProviderHealthy(p.id)),
    ...available.filter((p) => !isProviderHealthy(p.id)),
  ];

  let lastError: unknown;
  for (const provider of candidates) {
    const apiKey = provider.getApiKey();
    if (!apiKey) continue;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const stream = await fetchProviderStream({
          baseUrl: provider.baseUrl,
          apiKey,
          model: provider.defaultModel,
          messages: options.messages,
          maxTokens,
          temperature,
          extraHeaders: provider.extraHeaders,
          signal: options.signal,
        });
        markProviderSuccess(provider.id);
        return {
          provider: provider.id,
          modelUsed: `${provider.id}/${provider.defaultModel}`,
          stream,
        };
      } catch (err) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        if (options.signal?.aborted) throw err;

        const isRateLimit = status === 429;
        const isServerError = typeof status === "number" && status >= 500;
        if (isRateLimit || isServerError || attempt === 1) {
          markProviderFailure(provider.id, status, false);
          logger.warn("llm_provider_failover", {
            provider: provider.id,
            status,
            attempt,
          });
          break;
        }
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All free LLM providers are currently unavailable.");
}
