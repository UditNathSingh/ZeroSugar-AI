import Link from "next/link";
import { ArrowRight, Flame, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { DotPattern } from "@/components/effects/dot-pattern";
import { AuroraGlow } from "@/components/effects/aurora-glow";
import { DecryptedText } from "@/components/effects/decrypted-text";
import { ShinyText } from "@/components/effects/shiny-text";
import { MarqueeStrip } from "@/components/effects/marquee-strip";
import { MagneticButton } from "@/components/effects/magnetic-button";
import { TiltCard } from "@/components/effects/tilt-card";
import { NumberTicker } from "@/components/effects/number-ticker";
import { ScrollProgress } from "@/components/effects/scroll-progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <ScrollProgress />
      <AuroraGlow />
      <DotPattern />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5 animate-message-in">
        <div className="group flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-xs font-bold text-background transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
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
          <MagneticButton strength={0.18}>
            <Button
              asChild
              size="sm"
              className="transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97]"
            >
              <Link href="/chat">
                Open Chat <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </MagneticButton>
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
          <MagneticButton strength={0.25}>
            <Button
              asChild
              size="lg"
              variant="truth"
              className="shadow-lg shadow-truth/20 transition-all duration-200 hover:shadow-truth/35 active:scale-[0.97]"
            >
              <Link href="/chat">
                Start chatting free <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </MagneticButton>
          <MagneticButton strength={0.18}>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="active:scale-[0.97]"
            >
              <Link href="/privacy">Read privacy disclosure</Link>
            </Button>
          </MagneticButton>
        </div>

        {/* Animated Key Stats */}
        <div
          style={{ animationDelay: "220ms" }}
          className="mt-12 grid w-full max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4 animate-pop-in"
        >
          {[
            { label: "Monthly cost", prefix: "$", value: 0, suffix: "" },
            { label: "Built-in skills", prefix: "", value: 5, suffix: "" },
            { label: "File auto-delete", prefix: "", value: 7, suffix: "d" },
            { label: "Chat auto-delete", prefix: "", value: 30, suffix: "d" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-border/70 bg-card/70 px-3 py-3 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:border-foreground/25"
            >
              <p className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                <NumberTicker
                  value={stat.value}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                />
              </p>
              <p className="text-[11px] text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Interactive 3D Tilt Feature Cards */}
        <div className="mt-10 grid w-full gap-4 text-left sm:grid-cols-3">
          <TiltCard className="hover:border-[#D97757]/50 animate-pop-in">
            <Flame className="h-4 w-4 text-[#D97757] transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-12" />
            <h2 className="mt-3 text-sm font-semibold">Zero Flattery</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Bans empty encouragement and leads with clear explanations,
              examples, and concrete failure points.
            </p>
          </TiltCard>
          <TiltCard
            style={{ animationDelay: "90ms" }}
            className="hover:border-truth/50 animate-pop-in"
          >
            <ShieldCheck className="h-4 w-4 text-truth transition-transform duration-300 group-hover:scale-125" />
            <h2 className="mt-3 text-sm font-semibold">Deep Honest Mode</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Optional two-pass Draft → Critique → Rewrite pipeline with a
              collapsible &ldquo;What Pass 2 Fixed&rdquo; badge.
            </p>
          </TiltCard>
          <TiltCard
            style={{ animationDelay: "180ms" }}
            className="hover:border-[#D97757]/50 animate-pop-in"
          >
            <Zap className="h-4 w-4 text-truth transition-transform duration-300 group-hover:scale-125 group-hover:rotate-12" />
            <h2 className="mt-3 text-sm font-semibold">\$0/mo Stack</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Stacks free LLM models (Groq GPT-OSS 120B/20B, Qwen 3.8, Gemini
              Flash Lite) with instant failover.
            </p>
          </TiltCard>
        </div>

        {/* Creator Spotlight */}
        <TiltCard className="mt-8 w-full max-w-xl border-[#D97757]/30 bg-card/90 text-center animate-pop-in">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97757]/30 bg-[#D97757]/10 px-3 py-1 text-[11px] font-medium text-[#D97757]">
            <Sparkles className="h-3 w-3" />
            Creator Spotlight
          </div>
          <h2 className="mt-2.5 text-base font-semibold tracking-tight">
            ZeroSugarAI was made by{" "}
            <span className="bg-gradient-to-r from-[#D97757] to-truth bg-clip-text text-transparent">
              UditNath Singh
            </span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Designed, built, and shipped end-to-end on a \$0/month stack so
            everyone gets honest, fast AI without sugarcoating.
          </p>
        </TiltCard>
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
