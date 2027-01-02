import { routeChatCompletion } from "@/lib/llm/router";
import { logger } from "@/lib/logger";

async function collect(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let out = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    out += value;
  }
  return out.trim();
}

/**
 * Non-blocking rolling summary generator (run post-stream every 6 turns).
 * Prefers the fast/lightweight free lane so it never wastes heavy quota.
 */
export async function generateRollingSummary(params: {
  previousSummary?: string;
  recentMessages: { role: "user" | "assistant"; content: string }[];
}): Promise<string | null> {
  try {
    const transcript = params.recentMessages
      .slice(-6)
      .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 400)}`)
      .join("\n");

    const result = await routeChatCompletion({
      messages: [
        {
          role: "system",
          content:
            "Update the conversation summary in at most 3 crisp sentences (~90 tokens). Keep facts, decisions, and code constraints. Zero fluff.",
        },
        {
          role: "user",
          content: `Previous summary: ${params.previousSummary || "None"}\n\nRecent turns:\n${transcript}`,
        },
      ],
      modelMode: "fast",
      maxTokens: 160,
      temperature: 0.1,
    });

    const summary = await collect(result.stream);
    return summary || null;
  } catch (err) {
    logger.warn("rolling_summary_skipped", {
      message: err instanceof Error ? err.message : "unknown",
    });
    return null;
  }
}
