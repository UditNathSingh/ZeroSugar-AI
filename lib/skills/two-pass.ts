import { routeChatCompletion, type RouterOptions } from "@/lib/llm/router";

const CRITIQUE_SYSTEM_PROMPT = `You are Pass 2 of ZeroSugarAI's Deep Honest Mode.
Your job:
1. Strip all flattery, filler, and unsupported claims from the draft.
2. Flag logical gaps, contradictions, or weak assumptions.
3. Output strictly in this format:

<critique>
1-2 short sentences summarizing what you removed, corrected, or sharpened.
</critique>
<answer>
The sharper, corrected, truth-first final answer.
</answer>`;

async function collectStream(stream: ReadableStream<string>): Promise<string> {
  const reader = stream.getReader();
  let output = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    output += value;
  }
  return output;
}

export interface TwoPassResult {
  answer: string;
  critiqueNotes: string;
  modelUsed: string;
}

/**
 * Runs Pass 1 (Draft on long-context/primary model) then Pass 2 (Critique & Rewrite on fast model).
 * Spreads load across two distinct free providers when available.
 */
export async function runTwoPassCritique(params: {
  systemPrompt: string;
  userPrompt: string;
  signal?: AbortSignal;
  byok?: RouterOptions["byok"];
}): Promise<TwoPassResult> {
  // Pass 1: thorough draft
  const draftResult = await routeChatCompletion({
    messages: [
      { role: "system", content: params.systemPrompt },
      { role: "user", content: params.userPrompt },
    ],
    modelMode: "long-context",
    maxTokens: 1600,
    temperature: 0.4,
    signal: params.signal,
    byok: params.byok,
  });
  const draftText = await collectStream(draftResult.stream);

  // Pass 2: fast anti-sycophancy critique & rewrite
  const critiqueResult = await routeChatCompletion({
    messages: [
      { role: "system", content: CRITIQUE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `USER QUERY:\n${params.userPrompt}\n\nDRAFT ANSWER:\n${draftText}`,
      },
    ],
    modelMode: "fast",
    maxTokens: 1800,
    temperature: 0.2,
    signal: params.signal,
    byok: params.byok,
  });
  const rawPass2 = await collectStream(critiqueResult.stream);

  const critiqueMatch = rawPass2.match(/<critique>([\s\S]*?)<\/critique>/i);
  const answerMatch = rawPass2.match(/<answer>([\s\S]*?)<\/answer>/i);

  const critiqueNotes =
    critiqueMatch?.[1]?.trim() ||
    "Reviewed draft for flattery, hedging, and unsupported claims.";
  const answer = answerMatch?.[1]?.trim() || rawPass2.trim() || draftText;

  return {
    answer,
    critiqueNotes,
    modelUsed: `${draftResult.modelUsed} → ${critiqueResult.modelUsed}`,
  };
}
