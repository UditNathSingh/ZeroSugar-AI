import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-sm leading-relaxed text-foreground">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to ZeroSugarAI
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight">Privacy Disclosure</h1>
      <p className="mt-2 text-xs text-muted-foreground">
        Last updated: January 2027
      </p>

      <div className="mt-6 space-y-5 text-muted-foreground">
        <section>
          <h2 className="text-sm font-semibold text-foreground">
            1. Free-Tier LLM Data Policies
          </h2>
          <p className="mt-1">
            When you use the shared free pool, prompts may be routed to free-tier
            LLM APIs (such as Google AI Studio outside the EEA/UK/Switzerland)
            that may use prompts to improve their models. Never paste passwords,
            financial records, or confidential secrets unless using BYOK or
            Local-Only Mode.
          </p>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-foreground">
            2. Auto-Delete Retention Policy
          </h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Uploaded files (PDFs &amp; images): auto-deleted after 7 days.</li>
            <li>Text chat history: auto-deleted after 30 days.</li>
            <li>
              Phase 1 stores chats strictly in your browser&apos;s{" "}
              <code>localStorage</code>.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
