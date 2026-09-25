import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, MapPin, X, MessageCircle, UserPlus, Radio, ShieldCheck, Camera, Heart } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/grid")({
  head: () => ({ meta: [
    { title: "Nearby — CRUISE" },
    { name: "description", content: "Meet men nearby and see who's live on CRUISE." },
    { property: "og:title", content: "Nearby — CRUISE" },
    { property: "og:description", content: "Meet men nearby and see who's live on CRUISE." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: GridPage,
});

type Profile = { id: string; name: string; bio: string | null; vibe: string | null; hue: number; online: boolean; interests: string[]; avatar_url: string | null; live_until: string | null };

function GridPage() {
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const [people, setPeople] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<Profile | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "online" | "live">("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [myLiveUntil, setMyLiveUntil] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [following, setFollowing] = useState(false);

  useEffect(() => { if (!loading && !user) navigate({ to: "/login" }); }, [loading, user, navigate]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    const load = async () => {
      const [{ data, error: readError }, { data: own }] = await Promise.all([
        supabase.from("profiles").select("id,name,bio,vibe,hue,online,interests,avatar_url,live_until").neq("id", user.id).limit(120),
        supabase.from("profiles").select("live_until").eq("id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (readError) setError("Couldn't load nearby profiles. Try again in a moment.");
      else { setError(""); setPeople(data ?? []); }
      setMyLiveUntil(own?.live_until ?? null);
    };
    load();
    const channel = supabase.channel("nearby-live").on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, load).subscribe();
    return () => { active = false; supabase.removeChannel(channel); };
  }, [user]);

  const live = useMemo(() => people.filter(p => p.live_until && new Date(p.live_until).getTime() > now).sort((a,b) => new Date(a.live_until ?? 0).getTime() - new Date(b.live_until ?? 0).getTime()), [people, now]);
  const visible = useMemo(() => people.filter(p => (filter === "all" || (filter === "online" ? p.online : live.some(l => l.id === p.id))) && `${p.name} ${p.vibe ?? ""} ${p.interests.join(" ")}`.toLowerCase().includes(query.toLowerCase().trim())), [people, query, filter, live]);
  const myLive = myLiveUntil ? new Date(myLiveUntil).getTime() > now : false;
  const toggleLive = async () => {
    if (!user) return;
    const until = myLive ? null : new Date(Date.now() + 5 * 60_000).toISOString();
    const { error } = await supabase.from("profiles").update({ live_until: until }).eq("id", user.id);
    if (error) setError(error.message); else { setMyLiveUntil(until); setError(""); }
  };
  const openProfile = async (p: Profile) => {
    setSelected(p);
    if (user) {
      const { data } = await supabase.from("follows").select("following_id").eq("follower_id", user.id).eq("following_id", p.id).maybeSingle();
      setFollowing(Boolean(data));
      await supabase.from("visits").insert({ visitor_id: user.id, profile_id: p.id });
    }
  };
  const toggleFollow = async () => {
    if (!selected || !user) return;
    const result = following
      ? await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", selected.id)
      : await supabase.from("follows").insert({ follower_id: user.id, following_id: selected.id });
    if (result.error) setError(result.error.message); else setFollowing(!following);
  };

  return <AppShell>
    <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-5">
        <div className="min-w-0"><p className="text-xs font-semibold uppercase text-accent">Discover</p><h1 className="truncate font-display text-4xl uppercase sm:text-5xl">Nearby</h1></div>
        <Button onClick={toggleLive} variant={myLive ? "default" : "secondary"} className="h-10 shrink-0 px-3" title={myLive ? "End your live spotlight" : "Go live for five minutes"}><Radio size={17}/><span>{myLive ? `${Math.ceil((new Date(myLiveUntil ?? 0).getTime()-now)/1000)}s` : "Go live"}</span></Button>
      </header>
      <div className="mt-5 flex items-center justify-between gap-3"><div className="min-w-0"><h2 className="font-display text-2xl uppercase">Live now</h2><p className="text-xs text-muted-foreground">Five minutes in the spotlight</p></div><span className="shrink-0 text-xs text-muted-foreground">{live.length} live</span></div>
      <div className="scrollbar-hide -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0" aria-label="Live profiles">
        {live.map(p => <Button key={p.id} variant="ghost" onClick={() => openProfile(p)} className="h-auto w-20 shrink-0 snap-start flex-col gap-1.5 p-0 text-left"><span className="relative"><Photo p={p} className="h-16 w-16 rounded-full ring-2 ring-accent"/><span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-success ring-2 ring-background"/></span><span className="w-full truncate text-center text-xs">{p.name}</span></Button>)}
        {live.length === 0 && <p className="py-5 text-sm text-muted-foreground">No one is live right now. Be the first.</p>}
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2"><label className="flex min-w-0 items-center gap-2 rounded-md border border-border bg-card px-3"><Search size={17} className="shrink-0 text-muted-foreground"/><input aria-label="Search people" value={query} onChange={e => setQuery(e.target.value)} placeholder="Name, vibe or interest" className="h-11 min-w-0 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"/></label><Button variant="secondary" size="icon" className="h-11 w-11" onClick={() => setFiltersOpen(!filtersOpen)} aria-label="Filters" title="Filter profiles"><SlidersHorizontal/></Button></div>
      {filtersOpen && <div className="mt-3 flex gap-2" aria-label="Profile filters">{(["all","online","live"] as const).map(option => <Button key={option} size="sm" variant={filter === option ? "default" : "secondary"} onClick={() => setFilter(option)} className="capitalize">{option}</Button>)}</div>}
      <div className="mt-6 flex items-center justify-between"><h2 className="font-display text-2xl uppercase">Explore</h2><span className="text-xs text-muted-foreground">{visible.length} profiles</span></div>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      <section className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-label="Nearby profiles">
        {visible.map(p => <Button key={p.id} variant="ghost" onClick={() => openProfile(p)} className="group relative h-auto min-w-0 overflow-hidden rounded-md p-0 text-left transition-transform hover:-translate-y-0.5"><Photo p={p} className="aspect-[3/4] w-full rounded-md"/><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background via-background/75 to-transparent px-2.5 pb-2 pt-8"><span className="block truncate font-semibold text-foreground">{p.name}</span><span className="block truncate text-xs text-muted-foreground">{p.vibe || (p.online ? "Online now" : "On CRUISE")}</span></span>{p.online && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-background"/>}</Button>)}
      </section>
      {!error && visible.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">{people.length ? "No profiles match these filters." : "No profiles to show yet. Invite someone to join you."}</p>}
      <p className="mt-6 flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck size={15} className="shrink-0"/>Distances are hidden for your privacy. Online status is only as current as the latest update.</p>
    </div>
    {selected && <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${selected.name}'s profile`}><div className="absolute inset-0 bg-background/85" onClick={() => setSelected(null)}/><div className="absolute inset-x-0 bottom-0 mx-auto max-h-[90dvh] max-w-lg overflow-y-auto rounded-t-lg border border-border bg-popover p-5 shadow-xl"><div className="flex justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Photo p={selected} className="h-16 w-16 shrink-0 rounded-md"/><div className="min-w-0"><h2 className="truncate font-display text-3xl uppercase">{selected.name}</h2><p className="truncate text-sm text-muted-foreground"><MapPin size={13} className="inline"/> Nearby · {selected.vibe || "Say hello"}</p></div></div><Button size="icon" variant="secondary" onClick={() => setSelected(null)} aria-label="Close profile"><X/></Button></div><p className="mt-5 text-sm">{selected.bio || "No bio yet."}</p><div className="mt-4 flex flex-wrap gap-2">{selected.interests.map(tag => <span key={tag} className="rounded-md bg-secondary px-2 py-1 text-xs">{tag}</span>)}</div><div className="mt-6 grid grid-cols-2 gap-3"><Button asChild className="h-11"><Link to="/chat/$id" params={{id:selected.id}}><MessageCircle/> Chat</Link></Button><Button variant="secondary" className="h-11" onClick={toggleFollow}>{following ? <Heart fill="currentColor"/> : <UserPlus/>}{following ? "Following" : "Follow"}</Button></div></div></div>}
  </AppShell>;
}
function Photo({p,className}: {p:Profile;className:string}) { return p.avatar_url ? <img src={p.avatar_url} alt={p.name} className={`${className} object-cover bg-secondary`}/> : <div className={`${className} flex items-center justify-center bg-secondary text-muted-foreground`}><Camera size={28}/></div>; }
