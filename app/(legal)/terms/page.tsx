import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 text-sm leading-relaxed text-foreground">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to ZeroSugarAI
      </Link>

      <h1 className="text-2xl font-semibold tracking-tight">Terms of Use</h1>
      <p className="mt-2 text-xs text-muted-foreground">
        Last updated: January 2027
      </p>

      <div className="mt-6 space-y-5 text-muted-foreground">
        <section>
          <h2 className="text-sm font-semibold text-foreground">
            1. Honest Output &amp; Verification
          </h2>
          <p className="mt-1">
            ZeroSugarAI aims to reduce sycophancy and separate verified facts from
            estimates, but AI outputs can still contain errors. Always verify
            critical legal, medical, financial, or security decisions.
          </p>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-foreground">
            2. Fair Use
          </h2>
          <p className="mt-1">
            Automated scraping, abuse, or attempts to bypass shared free-tier
            quotas are prohibited. Connect your own API key (BYOK) for high-volume
            usage.
          </p>
        </section>
      </div>
    </main>
  );
}
