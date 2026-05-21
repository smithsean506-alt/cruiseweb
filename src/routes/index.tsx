import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Compass } from "lucide-react";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CRUISE — proximity-first social dating" },
      { name: "description", content: "Find people nearby. Pin polaroids to your corkboard. Chat, match, and meet." },
    ],
  }),
  component: Splash,
});

function Splash() {
  const navigate = useNavigate();
  const { session, loading } = useSession();
  useEffect(() => {
    if (!loading && session) {
      const t = setTimeout(() => navigate({ to: "/grid" }), 600);
      return () => clearTimeout(t);
    }
  }, [loading, session, navigate]);

  return (
    <div className="bg-hero relative mx-auto flex min-h-screen max-w-md flex-col items-center justify-between overflow-hidden px-6 py-14 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40">
        <div className="absolute -top-20 -left-10 h-72 w-72 rounded-full bg-primary blur-3xl" />
        <div className="absolute bottom-10 right-0 h-72 w-72 rounded-full bg-accent blur-3xl" />
      </div>

      <header className="relative flex items-center gap-2 text-muted-foreground">
        <Compass size={18} className="text-primary" />
        <span className="text-xs uppercase tracking-[0.3em]">since now</span>
      </header>

      <div className="relative">
        <h1 className="font-display text-7xl leading-none text-foreground">
          cr<em className="text-accent">u</em>ise
        </h1>
        <p className="mt-4 max-w-xs font-display text-2xl italic text-muted-foreground">
          a love letter to the people <br /> you almost met.
        </p>
      </div>

      <div className="relative w-full space-y-3">
        <Link
          to="/signup"
          className="bg-primary-gradient block w-full rounded-full py-4 font-medium text-primary-foreground shadow-glow transition-transform active:scale-[0.98]"
        >
          Create your corkboard
        </Link>
        <Link
          to="/login"
          className="block w-full rounded-full border border-border py-4 font-medium text-foreground/90 transition-colors hover:bg-secondary"
        >
          I already cruise
        </Link>
        <p className="pt-2 text-[11px] text-muted-foreground">
          By continuing you agree to keep things kind.
        </p>
      </div>
    </div>
  );
}
