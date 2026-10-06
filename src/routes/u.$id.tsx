import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MessageCircle, UserPlus, UserCheck, Ban } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SubPage, useRequireUser } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/u/$id")({
  head: () => ({ meta: [{ title: "Profile — CRUISE" }, { name: "description", content: "See who's around on CRUISE." }, { property: "og:title", content: "Profile — CRUISE" }, { property: "og:description", content: "See who's around on CRUISE." }] }),
  component: UserProfile,
});

function UserProfile() {
  const { id } = Route.useParams();
  const { user } = useRequireUser();
  const [p, setP] = useState<Tables<"profiles"> | null>(null);
  const [following, setFollowing] = useState(false);
  const [followers, setFollowers] = useState(0);
  const [posts, setPosts] = useState<{ id: string; image_url: string | null; caption: string }[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data }, { count }, { data: f }, { data: ps }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
        supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", id),
        supabase.from("follows").select("follower_id").eq("follower_id", user.id).eq("following_id", id),
        supabase.from("posts").select("id,image_url,caption").eq("author_id", id).eq("kind", "feed").order("created_at", { ascending: false }).limit(12),
      ]);
      setP(data); setFollowers(count ?? 0); setFollowing(!!f?.length); setPosts(ps || []);
    };
    load();
    if (user.id !== id) supabase.from("visits").insert({ visitor_id: user.id, profile_id: id }).then(() => {});
    const ch = supabase.channel(`u-${id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${id}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "follows" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, id]);

  const toggleFollow = async () => {
    if (!user) return;
    if (following) await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", id);
    else await supabase.from("follows").insert({ follower_id: user.id, following_id: id });
    setFollowing(!following); setFollowers((n) => n + (following ? -1 : 1));
  };
  const block = async () => {
    if (!user || !confirm("Block this person? They won't see you and you won't see them.")) return;
    await supabase.from("blocks").insert({ blocker_id: user.id, blocked_id: id });
    history.back();
  };

  if (!p) return <SubPage title="Profile" back="/grid"><p className="text-muted-foreground">Loading…</p></SubPage>;
  const facts = [p.age && `${p.age} yrs`, p.height_cm && `${p.height_cm} cm`, p.body_type, p.position, p.ethnicity].filter(Boolean) as string[];
  return (
    <SubPage title={p.name} back="/grid" action={user?.id !== id ? <button onClick={block} aria-label="Block" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><Ban size={16} /></button> : null}>
      <div className="flex items-center gap-4">
        {p.avatar_url ? <img src={p.avatar_url} alt={p.name} className="h-24 w-24 rounded-full object-cover" /> : <Avatar name={p.name} hue={p.hue} size={96} />}
        <div>
          <p className="text-sm text-muted-foreground">{p.online ? "● Online now" : "Active recently"}</p>
          <p className="mt-1 text-sm">{followers} followers</p>
          {p.vibe && <p className="mt-1 text-sm text-accent">{p.vibe}</p>}
        </div>
      </div>
      {facts.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{facts.map((f) => <span key={f} className="rounded-md bg-secondary px-2 py-1 text-xs">{f}</span>)}</div>}
      <p className="mt-4 text-sm">{p.bio || "No bio yet."}</p>
      <div className="mt-3 flex flex-wrap gap-2">{[...p.interests, ...p.looking_for].map((t) => <span key={t} className="rounded-full border border-border px-2.5 py-1 text-xs">{t}</span>)}</div>
      {user?.id !== id && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link to="/chat/$id" params={{ id }} className="bg-primary-gradient flex h-11 items-center justify-center gap-2 rounded-md font-medium text-primary-foreground"><MessageCircle size={18} /> Chat</Link>
          <button onClick={toggleFollow} className="flex h-11 items-center justify-center gap-2 rounded-md bg-secondary">{following ? <UserCheck size={18} /> : <UserPlus size={18} />}{following ? "Following" : "Follow"}</button>
        </div>
      )}
      {posts.length > 0 && <div className="mt-6 grid grid-cols-3 gap-1">{posts.map((ps) => (
        <Link key={ps.id} to="/post/$id" params={{ id: ps.id }} className="aspect-square overflow-hidden rounded bg-card">
          {ps.image_url ? <img src={ps.image_url} alt={ps.caption} className="h-full w-full object-cover" /> : <p className="p-2 text-xs">{ps.caption}</p>}
        </Link>))}</div>}
    </SubPage>
  );
}
