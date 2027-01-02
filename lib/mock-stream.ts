import type { Citation, ModelMode, SkillSlug } from "@/lib/types";

interface MockReply {
  text: string;
  modelUsed: string;
  citations?: Citation[];
  critiqueNotes?: string;
}

export function buildMockReply(input: {
  prompt: string;
  skills: SkillSlug[];
  modelMode: ModelMode;
  webSearchEnabled: boolean;
  deepHonestMode: boolean;
}): MockReply {
  const lower = input.prompt.toLowerCase();
  const hasCode = input.prompt.includes("```") || lower.includes("select ") || lower.includes("audit");
  const modelUsed =
    input.modelMode === "fast"
      ? "groq/gpt-oss-120b (mock)"
      : input.modelMode === "long-context"
        ? "gemini/flash (mock)"
        : input.modelMode === "byok"
          ? "byok/unconfigured (mock)"
          : "auto/groq-preview (mock)";

  const citations: Citation[] | undefined =
    input.webSearchEnabled || input.skills.includes("fact-checker")
      ? [
          {
            title: "OWASP SQL Injection Prevention Cheat Sheet",
            url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html",
            domain: "owasp.org",
          },
          {
            title: "pgvector HNSW Index Documentation",
            url: "https://github.com/pgvector/pgvector#hnsw",
            domain: "github.com",
          },
        ]
      : undefined;

  let text = "";

  if (hasCode || input.skills.includes("code-auditor")) {
    text = `**Verdict:** This pattern has **two critical vulnerabilities** — SQL injection and a check-then-act race condition.

### 1. Critical: SQL Injection
Interpolating \`req.query.id\` directly into SQL lets an attacker bypass filters, read arbitrary rows, or mutate data.

### 2. Critical: Race Condition (TOCTOU)
Reading \`user.credits > 0\` and running a separate \`UPDATE\` lets parallel requests double-spend the same credit.

### Clean Fix (Atomic & Parameterized)
\`\`\`ts
const result = await db.query(
  \`UPDATE users
   SET credits = credits - 1
   WHERE id = $1 AND credits > 0
   RETURNING credits\`,
  [userId]
);

if (result.rowCount === 0) {
  throw new Error("Insufficient credits or user not found");
}
\`\`\`

### Edge Cases to Check
- Validate \`userId\` with \`zod\` (UUID/integer) before hitting the DB.
- Verify the authenticated session owns \`userId\` server-side.`;
  } else if (
    lower.includes("resume") ||
    lower.includes("saas") ||
    lower.includes("startup") ||
    input.skills.includes("brutal-critic")
  ) {
    text = `**Verdict:** A generic \$29/mo AI resume builder is a weak wedge in a saturated commodity market.

### Top 3 Failure Points
1. **Zero Switching Cost & High Churn:** Job seekers cancel the day they land interviews. Average LTV often collapses to 1–2 billing cycles.
2. **Indistinguishable Output:** Users can get 85% of the same output free in ChatGPT/Claude with one pasted job description.
3. **Brutal Distribution Cost:** Paid search CPCs for "resume builder" are dominated by funded incumbents running \$1 trials.

### Concrete Fixes
- **Narrow the wedge:** Target one high-stakes niche (e.g., *internal transfers for staff engineers* or *medical residency personal statements*).
- **Switch pricing model:** One-time pass (\$19 for 30 days) or outcome-linked B2B licensing to bootcamps/universities instead of forced recurring SaaS.
- **Own the feedback loop:** Track application → callback rates instead of generating prettier PDFs.`;
  } else if (
    lower.includes("pgvector") ||
    lower.includes("hnsw") ||
    lower.includes("vector") ||
    input.skills.includes("first-principles")
  ) {
    text = `**Core idea:** Exact nearest-neighbor search compares your query vector against every row — \$O(N \\cdot d)\$. **HNSW** trades a tiny recall loss for logarithmic lookup speed by building a multi-layer proximity graph.

### 1. Cosine Similarity
For two vectors $A$ and $B$, cosine similarity measures the angle between them (ignoring length):

$$\\text{cosine\\_similarity}(A, B) = \\frac{A \\cdot B}{\\|A\\| \\|B\\|}$$

In \`pgvector\`, \`<=>\` computes **cosine distance** ($1 - \\text{similarity}$), so smaller is closer.

### 2. Why Layers Matter
- **Top layers:** Sparse long-range highways that jump across the vector space in a few hops.
- **Bottom layer:** Dense neighborhood graph containing every vector for fine-grained recall.

### Tradeoff to Remember
- **Pros:** Sub-10ms queries on tens of thousands of chunks.
- **Cons:** Higher RAM footprint and slower index builds compared to exact sequential scans.`;
  } else if (
    lower.includes("microservice") ||
    lower.includes("devil") ||
    input.skills.includes("devils-advocate")
  ) {
    text = `**Strongest counter-argument:** Microservices solve **organizational coordination** problems, not technical scale — and a 4-person team doesn't have an org coordination problem yet.

### Why They Hurt Early Teams
1. **Distributed complexity tax:** One function call becomes retries, timeouts, schema versioning, tracing, and partial failure states.
2. **Slower iteration speed:** A single feature touches 3 repos, 2 deployments, and a contract test instead of one atomic commit.
3. **False isolation:** Early domains aren't stable; splitting services before boundaries settle locks in expensive wrong abstractions.

### Balanced Conclusion
Start with a **modular monolith** (clear internal folder/module boundaries, single DB). Extract a service *only* when a component has genuinely different scaling, runtime, or security isolation requirements.`;
  } else {
    text = `**Direct answer (Phase 1 Mock Stream):** Your prompt was received:

> ${input.prompt.slice(0, 180)}${input.prompt.length > 180 ? "…" : ""}

Right now ZeroSugarAI is running **Phase 1 UI Mode** with a simulated SSE stream so you can test streaming, \`AbortController\` stop, Markdown/code/math rendering, skill chips, and branching.

- **Active skills:** ${input.skills.length ? input.skills.map((s) => `\`${s}\``).join(", ") : "None (base anti-sycophancy mode)"}
- **Model lane:** \`${input.modelMode}\`
- **Web search:** ${input.webSearchEnabled ? "Enabled (mock citations attached)" : "Off"}
- **Deep Honest Mode:** ${input.deepHonestMode ? "Enabled (2-pass critique shown below)" : "Off"}

Connect **Supabase + Groq + Gemini** in Phases 2–3 to switch this endpoint to live multi-provider streaming.`;
  }

  const critiqueNotes = input.deepHonestMode
    ? "Removed opening filler ('That's an interesting question...'), tightened hedge words ('might possibly'), led directly with the verdict, and verified claims were separated from estimates."
    : undefined;

  return { text, modelUsed, citations, critiqueNotes };
}
