import type { ProviderId } from "@/lib/llm/circuit-breaker";

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  baseUrl: string;
  defaultModel: string;
  fallbackModels?: string[];
  getApiKey: () => string | undefined;
  extraHeaders?: Record<string, string>;
}

export function getProviderConfigs(): ProviderConfig[] {
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  return [
    {
      id: "groq",
      name: "Groq",
      baseUrl: "https://api.groq.com/openai/v1/chat/completions",
      defaultModel: "openai/gpt-oss-120b",
      fallbackModels: ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
      getApiKey: () => process.env.GROQ_API_KEY,
    },
    {
      id: "gemini",
      name: "Google Gemini",
      baseUrl:
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      defaultModel: "gemini-flash-lite-latest",
      fallbackModels: ["gemini-flash-latest"],
      getApiKey: () => process.env.GEMINI_API_KEY,
    },
    {
      id: "cerebras",
      name: "Cerebras",
      baseUrl: "https://api.cerebras.ai/v1/chat/completions",
      defaultModel: "llama-3.3-70b",
      getApiKey: () => process.env.CEREBRAS_API_KEY,
    },
    {
      id: "openrouter",
      name: "OpenRouter (:free)",
      baseUrl: "https://openrouter.ai/api/v1/chat/completions",
      defaultModel: "meta-llama/llama-3.3-70b-instruct:free",
      getApiKey: () => process.env.OPENROUTER_API_KEY,
      extraHeaders: {
        "HTTP-Referer": "https://zerosugarai.vercel.app",
        "X-Title": "ZeroSugarAI",
      },
    },
    {
      id: "cloudflare",
      name: "Cloudflare Workers AI",
      baseUrl: cfAccountId
        ? `https://api.cloudflare.com/client/v4/accounts/${cfAccountId}/ai/v1/chat/completions`
        : "",
      defaultModel: "@cf/meta/llama-3.1-8b-instruct",
      getApiKey: () => process.env.CLOUDFLARE_WORKERS_AI_TOKEN,
    },
  ];
}

export function getProviderConfigById(id: ProviderId): ProviderConfig | undefined {
  return getProviderConfigs().find((p) => p.id === id);
}
