import Link from "next/link";
import { ArrowRight, Flame, ShieldCheck, Zap } from "lucide-react";
import { DotPattern } from "@/components/effects/dot-pattern";
import { AuroraGlow } from "@/components/effects/aurora-glow";
import { DecryptedText } from "@/components/effects/decrypted-text";
import { ShinyText } from "@/components/effects/shiny-text";
import { MarqueeStrip } from "@/components/effects/marquee-strip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <AuroraGlow />
      <DotPattern />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5 animate-message-in">
        <div className="group flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-xs font-bold text-background transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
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
          <Button
            asChild
            size="sm"
            className="transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
          >
            <Link href="/chat">
              Open Chat <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-6 py-14 text-center">
        <Badge variant="outline" className="mb-5 animate-pop-in">
          <ShinyText>
            <DecryptedText text="Built by UditNath Singh • $0/mo • Anti-sycophancy" />
          </ShinyText>
        </Badge>

        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl animate-message-in">
          AI chat that{" "}
          <span className="bg-gradient-to-r from-[#D97757] via-foreground to-truth bg-clip-text text-transparent animate-gradient-x">
            tells you the truth.
          </span>
        </h1>

        <p
          style={{ animationDelay: "90ms" }}
          className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base animate-message-in"
        >
          Most AI assistants flatter you before answering. ZeroSugarAI leads with
          clarity, checks the facts, and runs on a free multi-provider stack with
          optional BYOK.
        </p>

        <div
          style={{ animationDelay: "160ms" }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3 animate-message-in"
        >
          <Button
            asChild
            size="lg"
            variant="truth"
            className="transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Link href="/chat">
              Start chatting free <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <Link href="/privacy">Read privacy disclosure</Link>
          </Button>
        </div>

        <div className="mt-14 grid w-full gap-4 text-left sm:grid-cols-3">
          <div className="group rounded-2xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D97757]/50 hover:shadow-lg animate-pop-in">
            <Flame className="h-4 w-4 text-[#D97757] transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" />
            <h2 className="mt-3 text-sm font-semibold">Zero Flattery</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Bans empty encouragement and leads with clear explanations,
              examples, and concrete failure points.
            </p>
          </div>
          <div
            style={{ animationDelay: "80ms" }}
            className="group rounded-2xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-truth/50 hover:shadow-lg animate-pop-in"
          >
            <ShieldCheck className="h-4 w-4 text-truth transition-transform duration-300 group-hover:scale-125" />
            <h2 className="mt-3 text-sm font-semibold">Deep Honest Mode</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Optional two-pass Draft → Critique → Rewrite pipeline with a
              collapsible &ldquo;What Pass 2 Fixed&rdquo; badge.
            </p>
          </div>
          <div
            style={{ animationDelay: "160ms" }}
            className="group rounded-2xl border border-border bg-card/80 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D97757]/50 hover:shadow-lg animate-pop-in"
          >
            <Zap className="h-4 w-4 text-truth transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" />
            <h2 className="mt-3 text-sm font-semibold">\$0/mo Stack</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Built to stack free LLM pools (Groq, Gemini, OpenRouter,
              Cloudflare) with strict auto-delete retention.
            </p>
          </div>
        </div>
      </main>

      <div className="relative z-10 mb-4">
        <MarqueeStrip />
      </div>

      <footer className="relative z-10 border-t border-border/60 py-5 text-center text-[11px] text-muted-foreground">
        Made with zero fluff by{" "}
        <span className="font-semibold text-foreground">UditNath Singh</span> •
        Files auto-delete in 7 days • Chats in 30 days •{" "}
        <Link
          href="/terms"
          className="underline underline-offset-2 hover:text-foreground"
        >
          Terms
        </Link>{" "}
        •{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-2 hover:text-foreground"
        >
          Privacy
        </Link>
      </footer>
    </div>
  );
}
