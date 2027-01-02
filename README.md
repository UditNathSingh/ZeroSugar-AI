# ZeroSugarAI

> *"Free AI Chat That Tells You the Truth — No Sugarcoating, No Fluff."*

**Live App:** https://zerosugarai.vercel.app

**ZeroSugarAI** is a \$0/month, truth-first AI chat platform designed for **1,000 Monthly Active Users (MAU)**. It eliminates AI sycophancy (flattery, fake encouragement, and empty hedging) through anti-sycophancy system prompts, switchable skills, live web grounding, and an optional two-pass self-critique mode.

---

## Core Principles

- **\$0/month production & user cost:** Every service runs on a permanent free tier, with optional **BYOK (Bring Your Own Key)** support for unlimited usage.
- **Truth-first output:** Leads with the answer. If an idea, plan, or piece of code is flawed, ZeroSugarAI states the flaw immediately and explains why.
- **No ToS workarounds:** Capacity scales by stacking distinct free providers, optimizing tokens, caching, and supporting BYOK.
- **Privacy honesty:** Clear upfront warnings when free-tier APIs may use prompts for model improvement, plus **BYOK** and **Local-Only Mode** (`IndexedDB`).
- **Zero trust by default:** Server-side JWT validation, Row-Level Security (RLS) on every table, magic-byte upload checks, and sanitized Markdown output.

---

## Architecture

```mermaid
flowchart LR
    U["Browser (Next.js UI)"] --> API["Edge API (Auth + Zod + Quota)"]
    API --> CACHE["Semantic Cache (pgvector)"]
    CACHE -->|Hit| U
    CACHE -->|Miss| ROUTER["Multi-Provider LLM Router (429 Failover)"]
    ROUTER --> P1["Groq / Cerebras"]
    ROUTER --> P2["Gemini Flash"]
    ROUTER --> P3["OpenRouter :free"]
    ROUTER --> P4["Cloudflare Workers AI"]
    P1 --> PASS2["Optional Pass-2 Critique"]
    P2 --> PASS2
    P3 --> PASS2
    P4 --> PASS2
    PASS2 --> STREAM["Sanitized SSE Stream"]
    STREAM --> U
```

---

## Tech Stack (\$0/Month)

| Layer | Technology |
| :--- | :--- |
| **Framework & UI** | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| **AI Streaming** | Vercel AI SDK |
| **Validation** | `zod` |
| **Markdown & Math** | `react-markdown`, `remark-gfm`, `rehype-katex`, `rehype-sanitize`, `shiki` |
| **Database & Vectors** | Supabase PostgreSQL + `pgvector` |
| **Auth** | Supabase Auth (Email/Password, Magic Links, Google & GitHub OAuth) |
| **File Storage** | Cloudflare R2 (private bucket, 7-day auto-delete) |
| **Web Search** | Tavily (primary) / Exa (backup) |
| **Bot Protection** | Cloudflare Turnstile |
| **Hosting & Monitoring** | Vercel Hobby, Sentry (Free Dev), Vercel Analytics |
| **CI/CD & Cron** | GitHub Actions |

---

## Key Features

- **5 Pre-Built Skills:** *Brutal Critic*, *Fact-Checker*, *Code Auditor*, *First-Principles Explainer*, and *Devil's Advocate*.
- **Deep Honest Mode:** Two-pass pipeline (*Draft → Critique & Rewrite*) with a collapsible *"What Pass 2 Fixed"* summary.
- **Token Optimization:** `pgvector` RAG for PDFs, semantic caching (`> 0.92` cosine similarity), rolling summary + sliding window, and minified prompts.
- **Auto-Delete Storage:** Uploaded files auto-delete after **7 days** (R2 lifecycle rules); chat history auto-deletes after **30 days** (optional pinned chats & `IndexedDB` Local-Only Mode).
- **Security Hardening:** Atomic `consume_quota()` RPC, AES-256-GCM BYOK encryption, prompt-injection XML boundaries, `rehype-sanitize`, and strict CSP/HSTS headers.

---

## Roadmap & Specification

See [agent.md](agent.md) for the complete architecture, SQL schema + RLS policies, security checklist, environment variables, and Phases 0–8 build roadmap.

---

## Anti-Sycophancy Smoke Check (Measured Live)

Tested 5 intentionally flawed premises (generic SaaS, SQL injection, premature microservices, lossless 20× code compression, plaintext `localStorage` keys) on `groq/openai/gpt-oss-20b` (`temperature: 0.3`):

| System Prompt | Flattery Openers Found |
| :--- | :---: |
| Generic (`"You are a helpful AI assistant."`) | `0 / 5` |
| **ZeroSugarAI** | `0 / 5` |

*Honest note:* Modern reasoning models already skip obvious cliché openers on blunt flawed prompts. ZeroSugarAI's practical edge comes from structured explanations, explicit fact/uncertainty separation, automatic multi-model failover, and optional 2-pass **Deep Honest Mode**.

---

*Built by **UditNath Singh**. Verify live free-tier quotas, privacy policies, and Terms of Service for each external provider before deploying publicly.*
