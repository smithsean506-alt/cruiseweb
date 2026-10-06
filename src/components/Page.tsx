import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/hooks/use-session";
import { AppShell } from "./AppShell";

/** Redirects to /login when signed out. */
export function useRequireUser() {
  const s = useSession();
  const navigate = useNavigate();
  useEffect(() => { if (!s.loading && !s.user) navigate({ to: "/login" }); }, [s.loading, s.user, navigate]);
  return s;
}

export function SubPage({ title, back = "/profile", action, children }: { title: string; back?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-5 pt-5">
        <header className="flex items-center gap-3">
          <Link to={back} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><ArrowLeft size={18} /></Link>
          <h1 className="flex-1 font-display text-3xl uppercase">{title}</h1>
          {action}
        </header>
        <div className="mt-5 pb-10">{children}</div>
      </div>
    </AppShell>
  );
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? "bg-primary" : "bg-secondary"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-foreground transition-all ${checked ? "left-6" : "left-1"}`} />
    </button>
  );
}
