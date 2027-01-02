"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Download,
  HardDrive,
  KeyRound,
  Lock,
  Trash2,
} from "lucide-react";
import { loadLocalConversations, clearLocalConversations } from "@/lib/storage/indexeddb";
import { loadConversations } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AuroraGlow } from "@/components/effects/aurora-glow";
import { DotPattern } from "@/components/effects/dot-pattern";
import { cn } from "@/lib/utils";

type ProviderId = "groq" | "gemini" | "cerebras" | "openrouter" | "cloudflare";

interface ProviderStatus {
  id: ProviderId;
  name: string;
  configured: boolean;
  healthy: boolean;
  cooldownSeconds: number;
}

interface StoredKeyHint {
  provider: ProviderId;
  key_hint: string;
}

const LOCAL_BYOK_STORAGE = "zerosugarai_local_byok_v1";

const PROVIDER_LABELS: Record<ProviderId, string> = {
  groq: "Groq",
  gemini: "Google Gemini",
  cerebras: "Cerebras",
  openrouter: "OpenRouter (:free)",
  cloudflare: "Cloudflare Workers AI",
};

export default function SettingsPage() {
  const [usedToday, setUsedToday] = React.useState(0);
  const [dailyLimit, setDailyLimit] = React.useState(20);
  const [signedIn, setSignedIn] = React.useState(false);
  const [providers, setProviders] = React.useState<ProviderStatus[]>([]);
  const [serverKeys, setServerKeys] = React.useState<StoredKeyHint[]>([]);
  const [localKeys, setLocalKeys] = React.useState<Record<string, string>>({});

  const [selectedProvider, setSelectedProvider] =
    React.useState<ProviderId>("groq");
  const [apiKeyInput, setApiKeyInput] = React.useState("");
  const [storageTarget, setStorageTarget] = React.useState<"local" | "server">(
    "local"
  );
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = React.useState(false);

  const downloadBlob = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async (format: "json" | "md") => {
    setError(null);
    if (signedIn) {
      window.location.href = `/api/export?format=${format}`;
      return;
    }
    const idb = await loadLocalConversations();
    const convos = idb.length > 0 ? idb : loadConversations();
    if (format === "md") {
      const md = convos
        .map((c) => {
          const turns = c.messages
            .map((m) => `### ${m.role.toUpperCase()}\n\n${m.content}\n`)
            .join("\n---\n\n");
          return `# ${c.title}\n\n${turns}`;
        })
        .join("\n\n====================\n\n");
      downloadBlob(md || "# No local chats yet\n", "zerosugarai-local-export.md", "text/markdown");
    } else {
      downloadBlob(
        JSON.stringify({ exportedAt: new Date().toISOString(), conversations: convos }, null, 2),
        "zerosugarai-local-export.json",
        "application/json"
      );
    }
    setFeedback(`Exported ${convos.length} local chat(s) as ${format.toUpperCase()}.`);
  };

  const handleDeleteAccount = async () => {
    setError(null);
    setFeedback(null);
    if (!signedIn) {
      await clearLocalConversations();
      window.localStorage.removeItem("zerosugarai_conversations_v1");
      window.localStorage.removeItem(LOCAL_BYOK_STORAGE);
      setLocalKeys({});
      setDeleteConfirm(false);
      setFeedback("Cleared all local chats and browser BYOK keys.");
      return;
    }
    const res = await fetch("/api/account", { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to delete account.");
      return;
    }
    setSignedIn(false);
    setDeleteConfirm(false);
    setFeedback("Account deleted and signed out.");
    await loadData();
  };

  const loadData = React.useCallback(async () => {
    try {
      const usageRes = await fetch("/api/usage");
      if (usageRes.ok) {
        const usage = await usageRes.json();
        setSignedIn(Boolean(usage.signedIn));
        setUsedToday(usage.usedToday ?? 0);
        setDailyLimit(usage.dailyLimit ?? 20);
        setProviders(usage.providers ?? []);
      }

      const keysRes = await fetch("/api/keys");
      if (keysRes.ok) {
        const data = await keysRes.json();
        setServerKeys(data.keys ?? []);
      }
    } catch {
      // Ignore network error in offline view
    }

    try {
      const raw = window.localStorage.getItem(LOCAL_BYOK_STORAGE);
      if (raw) setLocalKeys(JSON.parse(raw));
    } catch {
      // Ignore
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    const trimmed = apiKeyInput.trim();
    if (trimmed.length < 10) {
      setError("API key looks too short.");
      return;
    }

    if (storageTarget === "local") {
      const updated = { ...localKeys, [selectedProvider]: trimmed };
      window.localStorage.setItem(LOCAL_BYOK_STORAGE, JSON.stringify(updated));
      setLocalKeys(updated);
      setApiKeyInput("");
      setFeedback(`Saved ${PROVIDER_LABELS[selectedProvider]} key in browser localStorage.`);
      return;
    }

    const res = await fetch("/api/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: selectedProvider, apiKey: trimmed }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to save key.");
      return;
    }
    setApiKeyInput("");
    setFeedback(
      `Encrypted & saved ${PROVIDER_LABELS[selectedProvider]} (${data.key_hint}).`
    );
    await loadData();
  };

  const handleDeleteLocalKey = (provider: string) => {
    const next = { ...localKeys };
    delete next[provider];
    window.localStorage.setItem(LOCAL_BYOK_STORAGE, JSON.stringify(next));
    setLocalKeys(next);
  };

  const handleDeleteServerKey = async (provider: ProviderId) => {
    const res = await fetch("/api/keys", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    });
    if (res.ok) {
      await loadData();
    }
  };

  const usagePct = Math.min(100, Math.round((usedToday / dailyLimit) * 100));

  return (
    <div className="relative min-h-dvh bg-background">
      <AuroraGlow />
      <DotPattern />
      <main className="relative z-10 mx-auto max-w-3xl px-4 py-10 text-foreground animate-message-in">
      <Link
        href="/chat"
        className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Chat
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-xs text-muted-foreground">
        Manage your daily free quota, BYOK API keys, and live provider health.
      </p>

      {/* Daily Free Quota */}
      <section className="mt-8 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Daily Free Pool Quota</h2>
            <p className="text-xs text-muted-foreground">
              {signedIn
                ? "Tracked atomically in Supabase via consume_quota()."
                : "Sign in to track cloud quota, or use BYOK for unlimited chat."}
            </p>
          </div>
          <span className="font-mono text-xs font-medium">
            {usedToday} / {dailyLimit}
          </span>
        </div>
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-truth transition-all"
            style={{ width: `${usagePct}%` }}
          />
        </div>
      </section>

      {/* Live Provider Health */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-truth" />
          <h2 className="text-sm font-semibold">Multi-Provider LLM Health</h2>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {providers.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-border bg-secondary/40 px-3 py-2.5 text-xs"
            >
              <span className="font-medium">{p.name}</span>
              {!p.configured ? (
                <Badge variant="outline">Key not set</Badge>
              ) : p.healthy ? (
                <Badge variant="truth">Healthy</Badge>
              ) : (
                <Badge variant="secondary">
                  Cooldown ({p.cooldownSeconds}s)
                </Badge>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* BYOK Vault */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-truth" />
          <h2 className="text-sm font-semibold">
            BYOK Vault (Bring Your Own Key)
          </h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Bypass shared free-tier caps. Store keys only in your browser{" "}
          <code>localStorage</code> or encrypted with AES-256-GCM in Supabase.
        </p>

        <form onSubmit={handleSaveKey} className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value as ProviderId)}
              aria-label="Provider"
              className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {Object.entries(PROVIDER_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-border bg-secondary/50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setStorageTarget("local")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors",
                  storageTarget === "local"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                <HardDrive className="h-3 w-3" /> Browser-only
              </button>
              <button
                type="button"
                onClick={() => setStorageTarget("server")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors",
                  storageTarget === "server"
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                <Lock className="h-3 w-3" /> Encrypted DB
              </button>
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste API key (e.g. gsk_...)"
              className="h-9 flex-1 rounded-lg border border-input bg-background px-3 font-mono text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <Button type="submit" size="sm">
              Save Key
            </Button>
          </div>

          {error && <p className="text-[11px] text-destructive">{error}</p>}
          {feedback && <p className="text-[11px] text-truth">{feedback}</p>}
        </form>

        {/* Saved keys list */}
        <div className="mt-5 space-y-2">
          {Object.entries(localKeys).map(([provider, raw]) => (
            <div
              key={`local-${provider}`}
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <Badge variant="outline">Browser</Badge>
                <span className="font-medium">
                  {PROVIDER_LABELS[provider as ProviderId] ?? provider}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {raw.slice(0, 4)}...{raw.slice(-4)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteLocalKey(provider)}
                aria-label={`Delete local ${provider} key`}
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}

          {serverKeys.map((k) => (
            <div
              key={`server-${k.provider}`}
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <Badge variant="truth">AES-256</Badge>
                <span className="font-medium">
                  {PROVIDER_LABELS[k.provider] ?? k.provider}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {k.key_hint}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteServerKey(k.provider)}
                aria-label={`Delete encrypted ${k.provider} key`}
                className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Data Export & Account Deletion */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold">Data &amp; Privacy Controls</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Download a copy of your chats anytime, or permanently delete your{" "}
          {signedIn ? "account and cloud data" : "local browser chats & keys"}.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExport("json")}
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleExport("md")}
          >
            <Download className="h-3.5 w-3.5" /> Export Markdown
          </Button>

          {!deleteConfirm ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="ml-auto"
              onClick={() => setDeleteConfirm(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />{" "}
              {signedIn ? "Delete Account" : "Clear Local Data"}
            </Button>
          ) : (
            <div className="ml-auto flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDeleteConfirm(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleDeleteAccount}
              >
                Confirm Delete
              </Button>
            </div>
          )}
        </div>
      </section>
    </main>
    </div>
  );
}
