export interface WindowMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const DEFAULT_KEEP_LAST = 6;

/**
 * Sliding-window context trimmer (agent.md Section 7):
 * Sends system prompt + compact rolling summary + last 4–6 messages verbatim
 * instead of 30+ raw past messages (75–85% token savings on long chats).
 */
export function buildWindowedMessages(params: {
  systemPrompt: string;
  rollingSummary?: string;
  history: WindowMessage[];
  keepLast?: number;
}): WindowMessage[] {
  const keepLast = params.keepLast ?? DEFAULT_KEEP_LAST;
  const trimmedHistory = params.history
    .filter((m) => m.role !== "system")
    .slice(-keepLast);

  const summaryBlock = params.rollingSummary?.trim()
    ? `\n\nConversation summary so far (compact context):\n${params.rollingSummary.trim().slice(0, 600)}`
    : "";

  return [
    {
      role: "system",
      content: `${params.systemPrompt}${summaryBlock}`,
    },
    ...trimmedHistory,
  ];
}

export function shouldUpdateRollingSummary(
  messageCount: number,
  interval = 6
): boolean {
  return messageCount > 0 && messageCount % interval === 0;
}
