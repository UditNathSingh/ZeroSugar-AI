import { z } from "zod";
import { buildMockReply } from "@/lib/mock-stream";

export const runtime = "edge";

const requestSchema = z.object({
  prompt: z.string().trim().min(1).max(12000),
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

  const reply = buildMockReply(parsed.data);
  const encoder = new TextEncoder();
  const chunks = reply.text.match(/.{1,14}(\s|$)|\S+/g) ?? [reply.text];

  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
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
