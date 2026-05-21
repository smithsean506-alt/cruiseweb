import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Mail, Lock, AlertTriangle } from "lucide-react";
import { login, getAttemptInfo } from "@/lib/auth-store";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in — CRUISE" }, { name: "description", content: "Log in to your CRUISE account." }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login({ email, password });
      navigate({ to: "/grid" });
    } catch (err) {
      const info = getAttemptInfo(email);
      setAttemptsLeft(info.count ? 5 - info.count : null);
      setError(err instanceof Error ? err.message : "Couldn't log in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-6">
      <Link to="/" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground">
        <ArrowLeft size={18} />
      </Link>

      <header className="mt-8">
        <h1 className="font-display text-4xl">Welcome back, cruiser.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pick up where you left off.</p>
      </header>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <label className="block rounded-2xl bg-card px-4 py-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
          <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
            <Mail size={16} /> Email
          </div>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@somewhere.com" inputMode="email" autoComplete="email" className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        </label>
        <label className="block rounded-2xl bg-card px-4 py-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
          <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
            <Lock size={16} /> Password
          </div>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        </label>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/15 px-3 py-2 text-sm text-destructive">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p>{error}</p>
              {attemptsLeft !== null && attemptsLeft > 0 && (
                <p className="mt-0.5 text-xs opacity-80">{attemptsLeft} attempts left before a 5-minute lock.</p>
              )}
            </div>
          </div>
        )}

        <button type="submit" disabled={busy} className="bg-primary-gradient w-full rounded-full py-4 font-medium text-primary-foreground shadow-glow active:scale-[0.98] disabled:opacity-60">
          {busy ? "Logging in…" : "Log in"}
        </button>
        <p className="text-center text-sm text-muted-foreground">
          New here? <Link to="/signup" className="font-medium text-accent">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
