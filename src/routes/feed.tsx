import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Plus, Heart, MessageCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { useRequireUser, timeAgo } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/feed")({
  head: () => ({ meta: [
    { title: "Feed — CRUISE" },
    { name: "description", content: "Live posts and stories from guys on CRUISE." },
    { property: "og:title", content: "Feed — CRUISE" },
    { property: "og:description", content: "Live posts and stories from guys on CRUISE." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Feed,
});

export interface PostRow { id: string; author_id: string; kind: string; image_url: string | null; caption: string; created_at: string; expires_at: string | null;
  author: { name: string; hue: number; avatar_url?: string | null } | null; likes: { user_id: string }[]; comments: { id: string }[] }

export const POST_SELECT = "*, author:profiles!posts_author_id_fkey(name,hue,avatar_url), likes:post_likes(user_id), comments:post_comments(id)";

export async function toggleLike(post: PostRow, me: string) {
  const liked = post.likes.some((l) => l.user_id === me);
  if (liked) await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", me);
  else await supabase.from("post_likes").insert({ post_id: post.id, user_id: me });
}

function Feed() {
  const { user } = useRequireUser();
  const [posts, setPosts] = useState<PostRow[]>([]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("posts").select(POST_SELECT).order("created_at", { ascending: false }).limit(60);
    setPosts(((data as unknown as PostRow[]) || []).filter((p) => !p.expires_at || new Date(p.expires_at) > new Date()));
  }, []);
  useEffect(() => {
    if (!user) return;
    load();
    const ch = supabase.channel("feed-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_likes" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_comments" }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);

  const stories = posts.filter((p) => p.kind === "story");
  const feed = posts.filter((p) => p.kind !== "story");

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl px-5 pt-5">
        <header className="flex items-center justify-between">
          <h1 className="font-display text-4xl uppercase">Feed</h1>
          <Link to="/create" className="bg-primary-gradient flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-primary-foreground"><Plus size={16} /> Post</Link>
        </header>
        {stories.length > 0 && (
          <div className="scrollbar-hide mt-4 flex gap-3 overflow-x-auto pb-2">
            {stories.map((s) => (
              <Link key={s.id} to="/post/$id" params={{ id: s.id }} className="flex w-16 shrink-0 flex-col items-center gap-1">
                <div className="rounded-full p-0.5 ring-2 ring-primary"><Avatar src={s.author?.avatar_url} name={s.author?.name ?? "?"} hue={s.author?.hue ?? 290} size={56} /></div>
                <span className="w-full truncate text-center text-[11px]">{s.author?.name}</span>
              </Link>
            ))}
          </div>
        )}
        <div className="mt-4 space-y-5 pb-6">
          {feed.length === 0 && <p className="py-16 text-center text-muted-foreground">No posts yet. Be the first — tap Post.</p>}
          {feed.map((p) => {
            const liked = !!user && p.likes.some((l) => l.user_id === user.id);
            return (
              <article key={p.id} className="overflow-hidden rounded-lg border border-border bg-card">
                <Link to="/u/$id" params={{ id: p.author_id }} className="flex items-center gap-3 p-3">
                  <Avatar src={p.author?.avatar_url} name={p.author?.name ?? "?"} hue={p.author?.hue ?? 290} size={36} />
                  <span className="flex-1 font-medium">{p.author?.name}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(p.created_at)}</span>
                </Link>
                <Link to="/post/$id" params={{ id: p.id }}>
                  {p.image_url ? <img src={p.image_url} alt={p.caption || "Post"} className="aspect-square w-full object-cover" loading="lazy" />
                    : <p className="px-4 pb-4 text-lg">{p.caption}</p>}
                </Link>
                <div className="flex items-center gap-4 px-3 py-2.5">
                  <button onClick={() => user && toggleLike(p, user.id)} className="flex items-center gap-1 text-sm" aria-label="Like">
                    <Heart size={20} className={liked ? "fill-primary text-primary" : ""} /> {p.likes.length}
                  </button>
                  <Link to="/post/$id" params={{ id: p.id }} className="flex items-center gap-1 text-sm"><MessageCircle size={20} /> {p.comments.length}</Link>
                </div>
                {p.image_url && p.caption && <p className="px-3 pb-3 text-sm">{p.caption}</p>}
              </article>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
