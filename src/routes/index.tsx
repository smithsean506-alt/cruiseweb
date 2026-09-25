import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Compass } from "lucide-react";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CRUISE — proximity-first social dating" },
      { name: "description", content: "Find men nearby. Go live for five minutes, chat privately, and meet." },
      { property: "og:title", content: "CRUISE — meet men nearby" },
      { property: "og:description", content: "Find men nearby, go live, and connect privately." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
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
    <div className="bg-hero relative mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-between overflow-hidden px-6 py-14 text-center">


      <header className="relative flex items-center gap-2 text-muted-foreground">
        <Compass size={18} className="text-primary" />
        <span className="text-xs uppercase tracking-[0.3em]">MEN, MEET YOUR MOMENT</span>
      </header>

      <div className="relative">
        <h1 className="font-display text-8xl uppercase sm:text-9xl leading-none text-foreground">
          cr<span className="text-accent">u</span>ise
        </h1>
        <p className="mt-4 max-w-xs font-display text-2xl italic text-muted-foreground">
          Find your people. <br /> Keep your privacy.
        </p>
      </div>

      <div className="relative w-full space-y-3">
        <Link
          to="/signup"
          className="bg-primary-gradient block w-full rounded-full py-4 font-medium text-primary-foreground shadow-glow transition-transform active:scale-[0.98]"
        >
          Join CRUISE
        </Link>
        <Link
          to="/login"
          className="block w-full rounded-full border border-border py-4 font-medium text-foreground/90 transition-colors hover:bg-secondary"
        >
          Log in
        </Link>
        <p className="pt-2 text-[11px] text-muted-foreground">
          By continuing you agree to keep things kind.
        </p>
      </div>
    </div>
  );
}
