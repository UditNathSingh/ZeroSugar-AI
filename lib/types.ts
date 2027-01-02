export type MessageRole = "user" | "assistant" | "system";

export type ModelMode = "auto" | "fast" | "long-context" | "byok";

export type SkillSlug =
  | "brutal-critic"
  | "fact-checker"
  | "code-auditor"
  | "first-principles"
  | "devils-advocate";

export interface Skill {
  slug: SkillSlug;
  name: string;
  shortLabel: string;
  description: string;
  icon: "flame" | "search-check" | "shield-alert" | "layers" | "scale";
  requiresWebSearch?: boolean;
  systemPrompt: string;
}

export interface Citation {
  title: string;
  url: string;
  domain: string;
}

export interface Message {
  id: string;
  conversationId: string;
  parentMessageId: string | null;
  role: MessageRole;
  content: string;
  modelUsed?: string;
  citations?: Citation[];
  critiqueNotes?: string;
  feedback?: -1 | 1 | null;
  isStreaming?: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  isPinned: boolean;
  folderName?: string | null;
  activeSkills: SkillSlug[];
  modelMode: ModelMode;
  webSearchEnabled: boolean;
  deepHonestMode: boolean;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
}

export interface ModelOption {
  id: ModelMode;
  label: string;
  subtitle: string;
  providerHint: string;
}
