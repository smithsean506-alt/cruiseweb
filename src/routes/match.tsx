import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Heart, X, MessageCircle, Sparkles, RefreshCw, Camera } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { getDailyMatches, actOnMatch } from "@/lib/ai.functions";

export const Route = createFileRoute("/match")({
  head: () => ({ meta: [
    { title: "Today's AI matches — CRUISE" },
    { name: "description", content: "Up to 100 AI-picked matches every day, ranked by what you're into." },
    { property: "og:title", content: "Today's AI matches — CRUISE" },
    { property: "og:description", content: "Up to 100 AI-picked matches every day, ranked by what you're into." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: MatchPage,
});

type Match = Awaited<ReturnType<typeof getDailyMatches>>["matches"][number];

function MatchPage() {
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const fetchMatches = useServerFn(getDailyMatches);
  const act = useServerFn(actOnMatch);
  const [matches, setMatches] = useState<Match[]>([]);
  const [busy, setBusy] = useState(true);
  const [note, setNote] = useState("");
  const [showDone, setShowDone] = useState(false);

  useEffect(() => { if (!loading && !user) navigate({ to: "/login" }); }, [loading, user, navigate]);
  const load = async (refresh = false) => {
    setBusy(true);
    try { const r = await fetchMatches({ data: { refresh } }); setMatches(r.matches); setNote(r.note); }
    catch (e) { setNote(e instanceof Error ? e.message : "Couldn't load matches."); }
    setBusy(false);
  };
  useEffect(() => { if (user) load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const decide = async (m: Match, action: "like" | "pass") => {
    setMatches(ms => ms.map(x => x.match_user_id === m.match_user_id ? { ...x, action } : x));
    await act({ data: { matchUserId: m.match_user_id, action } }).catch(() => {});
  };
  const pending = matches.filter(m => !m.action);
  const list = showDone ? matches.filter(m => m.action) : pending;

  return <AppShell>
    <div className="mx-auto max-w-5xl px-4 pb-8 sm:px-6">
      <header className="flex items-end justify-between gap-3 border-b border-border py-5">
        <div className="min-w-0"><p className="flex items-center gap-1 text-xs font-semibold uppercase text-accent"><Sparkles size={13}/> AI matchmaker</p><h1 className="font-display text-4xl uppercase sm:text-5xl">Today's picks</h1><p className="text-xs text-muted-foreground">{pending.length} waiting · up to 100 a day, refreshed at midnight</p></div>
        <Button variant="secondary" size="icon" onClick={() => load(true)} disabled={busy} aria-label="Refresh matches" title="Find fresh matches"><RefreshCw className={busy ? "animate-spin" : ""}/></Button>
      </header>
      <div className="mt-4 flex gap-2"><Button size="sm" variant={showDone ? "secondary" : "default"} onClick={() => setShowDone(false)}>New</Button><Button size="sm" variant={showDone ? "default" : "secondary"} onClick={() => setShowDone(true)}>Reviewed</Button></div>
      {note && <p className="mt-3 text-xs text-muted-foreground">Smart ranking is paused ({note}). Showing matches by shared interests.</p>}
      {busy && matches.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">Your matchmaker is reading the room…</p>}
      {!busy && list.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">{showDone ? "Nothing reviewed yet." : "You're all caught up. Add more interests to your profile for sharper picks."}</p>}
      <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {list.map(m => { const p = m.profile; return <article key={m.match_user_id} className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-card">
          <div className="relative">{p.avatar_url ? <img src={p.avatar_url} alt={p.name} className="aspect-[3/4] w-full bg-secondary object-cover"/> : <div className="flex aspect-[3/4] w-full items-center justify-center bg-secondary text-muted-foreground"><Camera size={28}/></div>}
            <span className="absolute left-2 top-2 rounded-md bg-background/85 px-2 py-0.5 text-xs font-semibold text-accent">{m.score}%</span></div>
          <div className="flex flex-1 flex-col gap-1 p-2.5"><p className="truncate font-semibold">{p.name}{p.age ? `, ${p.age}` : ""}</p><p className="line-clamp-2 text-xs text-muted-foreground">{m.reason}</p>
            {m.action ? <p className="mt-auto pt-2 text-xs capitalize text-muted-foreground">{m.action === "like" ? "Liked" : "Passed"}</p> :
            <div className="mt-auto grid grid-cols-3 gap-1.5 pt-2"><Button size="icon" variant="secondary" className="w-full" onClick={() => decide(m, "pass")} aria-label="Pass"><X/></Button><Button size="icon" variant="secondary" className="w-full" asChild><Link to="/chat/$id" params={{ id: p.id }} aria-label="Chat"><MessageCircle/></Link></Button><Button size="icon" className="w-full" onClick={() => decide(m, "like")} aria-label="Like"><Heart fill="currentColor"/></Button></div>}
          </div></article>; })}
      </section>
    </div>
  </AppShell>;
}
