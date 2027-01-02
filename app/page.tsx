import Link from "next/link";
import { ArrowRight, Flame, ShieldCheck, Zap } from "lucide-react";
import { DotPattern } from "@/components/effects/dot-pattern";
import { BlurText } from "@/components/effects/blur-text";
import { ShinyText } from "@/components/effects/shiny-text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      <DotPattern />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-xs font-bold text-background">
            0S
          </span>
          <span>ZeroSugarAI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/privacy"
            className="text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            Privacy
          </Link>
          <Button asChild size="sm">
            <Link href="/chat">
              Open Chat <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <Badge variant="outline" className="mb-5">
          <ShinyText>Free forever • No sugarcoating • Anti-sycophancy</ShinyText>
        </Badge>

        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          <BlurText text="AI chat that tells you the truth." />
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Most AI assistants flatter you before answering. ZeroSugarAI leads with
          flaws, verifies claims, and runs on a \$0/month multi-provider stack
          with optional BYOK.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" variant="truth">
            <Link href="/chat">
              Start chatting free <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/privacy">Read privacy disclosure</Link>
          </Button>
        </div>

        <div className="mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 animate-message-in">
            <Flame className="h-4 w-4 text-[#D97757]" />
            <h2 className="mt-3 text-sm font-semibold">Zero Flattery</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              System prompts ban empty encouragement and force direct answers
              with concrete failure points first.
            </p>
          </div>
          <div
            style={{ animationDelay: "70ms" }}
            className="rounded-xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 animate-message-in"
          >
            <ShieldCheck className="h-4 w-4 text-truth" />
            <h2 className="mt-3 text-sm font-semibold">Deep Honest Mode</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Optional two-pass Draft → Critique → Rewrite pipeline with a
              collapsible &ldquo;What Pass 2 Fixed&rdquo; badge.
            </p>
          </div>
          <div
            style={{ animationDelay: "140ms" }}
            className="rounded-xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/25 animate-message-in"
          >
            <Zap className="h-4 w-4 text-truth" />
            <h2 className="mt-3 text-sm font-semibold">\$0/mo Stack</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Built to stack free LLM pools (Groq, Gemini, OpenRouter,
              Cloudflare) with strict auto-delete retention.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-border/60 py-5 text-center text-[11px] text-muted-foreground">
        Files auto-delete in 7 days • Chats in 30 days •{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
          Terms
        </Link>{" "}
        •{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          Privacy
        </Link>
      </footer>
    </div>
  );
}
