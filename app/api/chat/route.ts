import { z } from "zod";
import { buildMockReply } from "@/lib/mock-stream";
import {
  buildComposedSystemPrompt,
  toCitations,
} from "@/lib/skills/system-prompts";
import { searchWeb } from "@/lib/search/web-search";
import { runTwoPassCritique } from "@/lib/skills/two-pass";
import {
  buildWindowedMessages,
  type WindowMessage,
} from "@/lib/compression/sliding-window";
import {
  lookupSemanticCache,
  storeSemanticCache,
} from "@/lib/compression/semantic-cache";
import {
  hasAnyConfiguredProvider,
  routeChatCompletion,
} from "@/lib/llm/router";
import type { ProviderId } from "@/lib/llm/circuit-breaker";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptApiKey } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

const DAILY_FREE_LIMIT = 20;
const ANON_WINDOW_MS = 60_000;
const ANON_LIMIT_PER_MIN = 15;

const requestSchema = z.object({
  prompt: z.string().trim().min(1).max(12000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(12000),
      })
    )
    .max(10)
    .optional(),
  skills: z
    .array(
      z.enum([
        "brutal-critic",
        "fact-checker",
        "code-auditor",
        "first-principles",
        "devils-advocate",
      ])
    )
    .max(5)
    .default([]),
  modelMode: z.enum(["auto", "fast", "long-context", "byok"]).default("auto"),
  webSearchEnabled: z.boolean().default(false),
  deepHonestMode: z.boolean().default(false),
  byokProvider: z
    .enum(["groq", "gemini", "cerebras", "openrouter", "cloudflare"])
    .optional(),
  byokKey: z.string().trim().min(10).max(500).optional(),
});

export async function POST(req: Request) {
  let parsed;
  try {
    const body = await req.json();
    parsed = requestSchema.safeParse(body);
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!parsed.success) {
    return Response.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const encoder = new TextEncoder();

  // Resolve BYOK override (inline browser-only key OR encrypted server-stored key)
  let byok: { provider: ProviderId; apiKey: string } | undefined;
  if (input.byokProvider && input.byokKey) {
    byok = { provider: input.byokProvider, apiKey: input.byokKey };
  }

  // Check Supabase auth & atomic daily quota when using shared free pool
  const supabase = await createClient();
  let userId: string | null = null;
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  }

  if (!byok && input.modelMode === "byok" && userId) {
    const admin = createAdminClient();
    if (admin) {
      const { data: keyRow } = await admin
        .from("user_api_keys")
        .select("provider, encrypted_key, iv, auth_tag")
        .eq("user_id", userId)
        .limit(1)
        .maybeSingle();

      if (keyRow) {
        try {
          byok = {
            provider: keyRow.provider as ProviderId,
            apiKey: decryptApiKey({
              encryptedKey: keyRow.encrypted_key,
              iv: keyRow.iv,
              authTag: keyRow.auth_tag,
            }),
          };
        } catch {
          logger.error("byok_decrypt_failed", { userId });
        }
      }
    }
  }

  // Enforce quota for shared free pool (atomic DB RPC when signed in, per-IP when anonymous)
  if (!byok && hasAnyConfiguredProvider()) {
    if (userId && supabase) {
      const { data: allowed, error: quotaErr } = await supabase.rpc(
        "consume_quota",
        { p_user_id: userId, p_daily_limit: DAILY_FREE_LIMIT }
      );
      if (quotaErr) {
        logger.error("consume_quota_error", { userId });
      } else if (allowed === false) {
        return Response.json(
          {
            error: `Daily free limit reached (${DAILY_FREE_LIMIT}/day). Add a BYOK key in Settings for unlimited chat.`,
          },
          { status: 429 }
        );
      }
    } else {
      const ip = getClientIp(req);
      const rl = checkRateLimit(`chat:${ip}`, ANON_LIMIT_PER_MIN, ANON_WINDOW_MS);
      if (!rl.allowed) {
        return Response.json(
          { error: `Rate limit exceeded. Retry in ${rl.retryAfterSeconds}s.` },
          {
            status: 429,
            headers: { "Retry-After": String(rl.retryAfterSeconds) },
          }
        );
      }
    }
  }

  // Live multi-provider routing if keys are configured (or BYOK provided)
  if (byok || hasAnyConfiguredProvider()) {
    try {
      const shouldSearch =
        input.webSearchEnabled || input.skills.includes("fact-checker");
      const cacheKeySkill = input.skills.slice().sort().join(",") || "default";
      const hasHistory = Boolean(input.history && input.history.length > 0);
      const cacheEligible =
        !shouldSearch && !input.deepHonestMode && !byok && !hasHistory;

      // 0-token semantic cache lookup for public standalone queries
      if (cacheEligible) {
        const cached = await lookupSemanticCache(input.prompt, cacheKeySkill);
        if (cached) {
          const chunks = cached.responseText.match(/.{1,32}(\s|$)|\S+/g) ?? [
            cached.responseText,
          ];
          const stream = new ReadableStream({
            start(controller) {
              const send = (payload: unknown) =>
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
                );
              send({ type: "meta", modelUsed: cached.modelUsed });
              for (const chunk of chunks) {
                send({ type: "delta", text: chunk });
              }
              send({ type: "done" });
              controller.close();
            },
          });
          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              Connection: "keep-alive",
            },
          });
        }
      }

      const webResults = shouldSearch ? await searchWeb(input.prompt) : [];
      const citations = webResults.length > 0 ? toCitations(webResults) : undefined;
      const systemPrompt = buildComposedSystemPrompt({
        skillSlugs: input.skills,
        webResults,
      });

      const windowedHistory: WindowMessage[] = [
        ...(input.history ?? []).slice(-4).map((m) => ({
          role: m.role,
          content: m.content.slice(0, 1800),
        })),
        { role: "user", content: input.prompt },
      ];
      const windowedMessages = buildWindowedMessages({
        systemPrompt,
        history: windowedHistory,
        keepLast: 5,
      });

      // Deep Honest Mode: Two-Pass Draft -> Critique & Rewrite pipeline
      if (input.deepHonestMode) {
        const twoPass = await runTwoPassCritique({
          systemPrompt,
          userPrompt: input.prompt,
          signal: req.signal,
          byok,
        });
        const chunks = twoPass.answer.match(/.{1,16}(\s|$)|\S+/g) ?? [
          twoPass.answer,
        ];

        const stream = new ReadableStream({
          async start(controller) {
            const send = (payload: unknown) => {
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
              );
            };
            send({
              type: "meta",
              modelUsed: twoPass.modelUsed,
              citations,
              critiqueNotes: twoPass.critiqueNotes,
            });
            for (const chunk of chunks) {
              if (req.signal.aborted) break;
              send({ type: "delta", text: chunk });
            }
            send({ type: "done" });
            controller.close();
          },
        });

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
          },
        });
      }

      const result = await routeChatCompletion({
        messages: windowedMessages,
        modelMode: input.modelMode,
        maxTokens: 2048,
        temperature: 0.4,
        signal: req.signal,
        byok,
      });

      const stream = new ReadableStream({
        async start(controller) {
          const send = (payload: unknown) => {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
            );
          };

          send({
            type: "meta",
            modelUsed: result.modelUsed,
            citations,
          });

          const reader = result.stream.getReader();
          let fullResponse = "";
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (req.signal.aborted) break;
              fullResponse += value;
              send({ type: "delta", text: value });
            }
          } finally {
            send({ type: "done" });
            controller.close();
            if (cacheEligible && !req.signal.aborted && fullResponse) {
              void storeSemanticCache({
                query: input.prompt,
                responseText: fullResponse,
                skillSlug: cacheKeySkill,
                modelUsed: result.modelUsed,
              });
            }
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    } catch (err) {
      logger.warn("llm_route_fallback_to_mock", {
        message: err instanceof Error ? err.message : "unknown",
      });
    }
  }

  // Graceful fallback to Phase 1 mock stream when no LLM API keys are set yet
  const reply = buildMockReply(input);
  const chunks = reply.text.match(/.{1,14}(\s|$)|\S+/g) ?? [reply.text];

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );
      };

      send({
        type: "meta",
        modelUsed: reply.modelUsed,
        citations: reply.citations,
        critiqueNotes: reply.critiqueNotes,
      });

      for (const chunk of chunks) {
        if (req.signal.aborted) {
          controller.close();
          return;
        }
        send({ type: "delta", text: chunk });
        await new Promise((resolve) => setTimeout(resolve, 18));
      }

      send({ type: "done" });
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
