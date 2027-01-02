"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Github, Mail, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DotPattern } from "@/components/effects/dot-pattern";
import { AuroraGlow } from "@/components/effects/aurora-glow";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = React.useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [status, setStatus] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [oauthEnabled, setOauthEnabled] = React.useState<{
    github: boolean;
    google: boolean;
  }>({ github: false, google: false });

  React.useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.external) {
          setOauthEnabled({
            github: Boolean(data.external.github),
            google: Boolean(data.external.google),
          });
        }
      })
      .catch(() => {
        // Leave OAuth buttons disabled on network failure
      });
  }, []);

  const handleOAuth = async (provider: "google" | "github") => {
    const supabase = createClient();
    if (!supabase) return;
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (oauthError) setError(oauthError.message);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    setLoading(true);
    setError(null);
    setStatus(null);

    try {
      if (mode === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (otpError) throw otpError;
        setStatus("Check your inbox (and spam folder) for a magic sign-in link.");
      } else if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push("/chat");
          router.refresh();
          return;
        }
        setStatus(
          "Account created! Check your email (and spam) to confirm. If no email arrives, disable 'Confirm email' in Supabase Auth settings."
        );
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
        router.push("/chat");
        router.refresh();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(
        msg.toLowerCase().includes("rate limit")
          ? "Email rate limit reached (Supabase free SMTP allows only a few emails/hour). Disable 'Confirm email' in Supabase Auth → Providers → Email for instant signup."
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12 text-foreground">
      <AuroraGlow />
      <DotPattern />

      <div className="relative z-10 w-full max-w-sm animate-pop-in">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to ZeroSugarAI
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-foreground text-xs font-bold text-background">
              0S
            </span>
            <h1 className="text-base font-semibold tracking-tight">
              Sign in to ZeroSugarAI
            </h1>
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Sync chats across devices (30-day retention) or continue locally in
            your browser with zero server storage.
          </p>

          {!configured && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-border bg-secondary/60 p-3 text-[11px] text-muted-foreground">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-truth" />
              <span>
                Supabase env vars are not configured yet. Add{" "}
                <code className="text-foreground">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                and{" "}
                <code className="text-foreground">
                  NEXT_PUBLIC_SUPABASE_ANON_KEY
                </code>{" "}
                to <code className="text-foreground">.env.local</code>, or use
                Local-Only Mode below.
              </span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!configured || !oauthEnabled.github}
              title={
                oauthEnabled.github
                  ? "Sign in with GitHub"
                  : "Enable GitHub in Supabase → Auth → Providers"
              }
              onClick={() => handleOAuth("github")}
            >
              <Github className="h-3.5 w-3.5" />
              {oauthEnabled.github ? "GitHub" : "GitHub (off)"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!configured || !oauthEnabled.google}
              title={
                oauthEnabled.google
                  ? "Sign in with Google"
                  : "Enable Google in Supabase → Auth → Providers"
              }
              onClick={() => handleOAuth("google")}
            >
              {oauthEnabled.google ? "Google" : "Google (off)"}
            </Button>
          </div>

          <div className="my-4 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>or email</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="mb-3 grid grid-cols-3 rounded-lg border border-border bg-secondary/50 p-0.5 text-[11px]">
            {(["signin", "signup", "magic"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setError(null);
                  setStatus(null);
                }}
                className={`rounded-md py-1 font-medium transition-colors ${
                  mode === tab
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "signin"
                  ? "Sign In"
                  : tab === "signup"
                    ? "Sign Up"
                    : "Magic Link"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="email" className="sr-only">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={!configured}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
            </div>

            {mode !== "magic" && (
              <div>
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  disabled={!configured}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                />
              </div>
            )}

            {error && <p className="text-[11px] text-destructive">{error}</p>}
            {status && <p className="text-[11px] text-truth">{status}</p>}

            <Button
              type="submit"
              className="w-full"
              size="sm"
              disabled={!configured || loading}
            >
              <Mail className="h-3.5 w-3.5" />
              {loading
                ? "Working…"
                : mode === "magic"
                  ? "Send Magic Link"
                  : mode === "signup"
                    ? "Create Account"
                    : "Sign In"}
            </Button>
          </form>

          <Button asChild variant="ghost" size="sm" className="mt-3 w-full text-xs">
            <Link href="/chat">Continue in Local-Only Mode (0 bytes on server)</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
