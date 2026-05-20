import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { people, formatDistance } from "@/lib/mock-data";
import { Heart, X, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/match")({
  head: () => ({
    meta: [{ title: "Daily match — CRUISE" }, { name: "description", content: "One handpicked match a day." }],
  }),
  component: MatchPage,
});

function MatchPage() {
  const match = people[4];
  const [opened, setOpened] = useState(false);
  const [countdown, setCountdown] = useState("");

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const next = new Date();
      next.setHours(24, 0, 0, 0);
      const diff = next.getTime() - now.getTime();
      const h = Math.floor(diff / 3.6e6);
      const m = Math.floor((diff % 3.6e6) / 6e4);
      const s = Math.floor((diff % 6e4) / 1000);
      setCountdown(`${h}h ${m}m ${s}s`);
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);

  return (
    <AppShell>
      <header className="px-5 pt-6 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Today's letter</p>
        <h1 className="font-display text-4xl">A match arrived.</h1>
        <p className="mt-1 text-sm text-muted-foreground">Next one in {countdown}</p>
      </header>

      <div className="grid place-items-center px-6 py-10">
        {!opened ? (
          <button onClick={() => setOpened(true)} className="group relative active:scale-[0.98]">
            <div className="relative h-56 w-72 rotate-[-3deg] rounded-md bg-gradient-to-br from-[#6b3fa0] to-[#3b1f6b] shadow-glow">
              {/* envelope flap */}
              <div className="absolute inset-x-0 top-0 h-28 origin-top transition-transform group-hover:rotate-x-180" style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", background: "linear-gradient(160deg, #5a3490, #2c1654)" }} />
              {/* wax seal */}
              <div className="absolute left-1/2 top-[42%] grid h-14 w-14 -translate-x-1/2 place-items-center rounded-full bg-gradient-to-br from-red-500 to-red-800 font-display text-2xl italic text-white shadow-lg ring-2 ring-red-900/60">
                C
              </div>
              <p className="absolute inset-x-0 bottom-4 text-center font-display text-sm italic text-white/70">
                tap to open
              </p>
            </div>
          </button>
        ) : (
          <article className="w-full max-w-sm rotate-[-1deg] rounded-3xl bg-card p-5 shadow-glow ring-1 ring-border">
            <div className="flex flex-col items-center text-center">
              <Avatar name={match.name} hue={match.hue} size={96} />
              <h2 className="mt-4 font-display text-3xl">
                {match.name}, {match.age}
              </h2>
              <p className="mt-1 text-sm italic text-muted-foreground">{match.vibe}</p>
              <p className="mt-1 text-xs text-muted-foreground">{formatDistance(match.distance)} away</p>
              <p className="mt-4 max-w-xs font-display text-lg italic text-foreground/90">"{match.bio}"</p>

              <div className="mt-6 flex w-full items-center justify-center gap-3">
                <button className="grid h-14 w-14 place-items-center rounded-full bg-secondary text-foreground active:scale-95">
                  <X size={22} />
                </button>
                <Link
                  to="/chat/$id"
                  params={{ id: match.id }}
                  className="bg-primary-gradient flex items-center gap-2 rounded-full px-6 py-3.5 font-medium text-primary-foreground shadow-glow"
                >
                  <MessageCircle size={16} /> Say hi
                </Link>
                <button className="grid h-14 w-14 place-items-center rounded-full bg-accent text-accent-foreground active:scale-95">
                  <Heart size={22} fill="currentColor" />
                </button>
              </div>
            </div>
          </article>
        )}
      </div>
    </AppShell>
  );
}
