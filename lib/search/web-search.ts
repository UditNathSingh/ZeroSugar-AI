import type { SearchSnippet } from "@/lib/skills/system-prompts";
import { logger } from "@/lib/logger";

const SEARCH_TIMEOUT_MS = 8_000;

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

async function searchTavily(query: string): Promise<SearchSnippet[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        api_key: apiKey,
        query: query.slice(0, 400),
        max_results: 4,
        search_depth: "basic",
      }),
    });

    if (!res.ok) {
      logger.warn("tavily_search_failed", { status: res.status });
      return [];
    }

    const data = (await res.json()) as {
      results?: { title?: string; url?: string; content?: string }[];
    };

    return (data.results ?? [])
      .filter((r) => r.url && isSafeHttpUrl(r.url))
      .map((r) => ({
        title: r.title ?? extractDomain(r.url!),
        url: r.url!,
        domain: extractDomain(r.url!),
        snippet: r.content ?? "",
      }));
  } catch (err) {
    logger.warn("tavily_search_error", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function searchExa(query: string): Promise<SearchSnippet[]> {
  const apiKey = process.env.EXA_API_KEY;
  if (!apiKey) return [];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);

  try {
    const res = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        query: query.slice(0, 400),
        numResults: 4,
        contents: { text: { maxCharacters: 500 } },
      }),
    });

    if (!res.ok) {
      logger.warn("exa_search_failed", { status: res.status });
      return [];
    }

    const data = (await res.json()) as {
      results?: { title?: string; url?: string; text?: string }[];
    };

    return (data.results ?? [])
      .filter((r) => r.url && isSafeHttpUrl(r.url))
      .map((r) => ({
        title: r.title ?? extractDomain(r.url!),
        url: r.url!,
        domain: extractDomain(r.url!),
        snippet: r.text ?? "",
      }));
  } catch (err) {
    logger.warn("exa_search_error", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Live web grounding: Tavily (primary) -> Exa (backup).
 * Returns [] cleanly if neither API key is configured.
 */
export async function searchWeb(query: string): Promise<SearchSnippet[]> {
  const tavilyResults = await searchTavily(query);
  if (tavilyResults.length > 0) return tavilyResults;
  return await searchExa(query);
}
