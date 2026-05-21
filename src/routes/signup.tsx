import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Mail, Lock, User } from "lucide-react";
import { signUp, passwordStrength } from "@/lib/auth-store";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [{ title: "Sign up — CRUISE" }, { name: "description", content: "Create your CRUISE account." }],
  }),
  component: SignUpPage,
});

function SignUpPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = useMemo(() => passwordStrength(password), [password]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signUp({ name, email, password });
      navigate({ to: "/grid" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-10 pt-6">
      <Link to="/" className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-foreground">
        <ArrowLeft size={18} />
      </Link>

      <header className="mt-6">
        <h1 className="font-display text-4xl">Pin yourself to the board.</h1>
        <p className="mt-2 text-sm text-muted-foreground">Email and a password — that's it.</p>
      </header>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <Field icon={<User size={16} />} label="Your name">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="What do friends call you?" className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" autoComplete="name" />
        </Field>
        <Field icon={<Mail size={16} />} label="Email">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@somewhere.com" inputMode="email" autoComplete="email" className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        </Field>
        <Field icon={<Lock size={16} />} label="Password">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Make it memorable" autoComplete="new-password" className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" />
        </Field>

        <StrengthMeter score={strength.score} label={strength.label} />

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/15 px-3 py-2 text-sm text-destructive">{error}</p>
        )}

        <button type="submit" disabled={busy} className="bg-primary-gradient w-full rounded-full py-4 font-medium text-primary-foreground shadow-glow active:scale-[0.98] disabled:opacity-60">
          {busy ? "Pinning…" : "Continue"}
        </button>

        <p className="text-center text-sm text-muted-foreground">
          Already pinned? <Link to="/login" className="font-medium text-accent">Log in</Link>
        </p>
      </form>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <label className="block rounded-2xl bg-card px-4 py-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
      <div className="mb-1 flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
        {icon} {label}
      </div>
      {children}
    </label>
  );
}

function StrengthMeter({ score, label }: { score: number; label: string }) {
  const colors = ["bg-muted", "bg-destructive", "bg-amber-500", "bg-accent", "bg-success"];
  return (
    <div className="px-1">
      <div className="flex gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? colors[score] : "bg-muted"}`} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
