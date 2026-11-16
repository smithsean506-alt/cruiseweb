import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Heart, Send, Trash2 } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SubPage, useRequireUser, timeAgo } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";
import { POST_SELECT, toggleLike, withPostEngagement, type PostRow } from "./feed";

export const Route = createFileRoute("/post/$id")({
  head: () => ({ meta: [{ title: "Post — CRUISE" }, { name: "description", content: "A post on CRUISE." }, { property: "og:title", content: "Post — CRUISE" }, { property: "og:description", content: "A post on CRUISE." }] }),
  component: PostDetail,
});

interface Comment { id: string; body: string; user_id: string; created_at: string; author: { name: string; hue: number; avatar_url?: string | null } | null }

function PostDetail() {
  const { id } = Route.useParams();
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [post, setPost] = useState<PostRow | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [text, setText] = useState("");
  const load = useCallback(async () => {
    const [{ data: p }, { data: c }] = await Promise.all([
      supabase.from("posts").select(POST_SELECT).eq("id", id).maybeSingle(),
      supabase.from("post_comments").select("*, author:profiles!post_comments_user_id_fkey(name,hue,avatar_url)").eq("post_id", id).order("created_at"),
    ]);
    const enriched = p ? await withPostEngagement([p as unknown as Omit<PostRow, "likes_count" | "comments_count" | "liked_by_me">]) : [];
    setPost(enriched[0] ?? null); setComments((c as unknown as Comment[]) || []);
  }, [id]);
  useEffect(() => {
    if (!user) return;
    load();
    const ch = supabase.channel(`post-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_comments", filter: `post_id=eq.${id}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "post_likes", filter: `post_id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, id, load]);

  const send = async () => {
    if (!user || !text.trim()) return;
    await supabase.from("post_comments").insert({ post_id: id, user_id: user.id, body: text.trim() });
    setText(""); load();
  };
  const del = async () => { await supabase.from("posts").delete().eq("id", id); navigate({ to: "/feed" }); };
  const liked = !!user && !!post?.liked_by_me;

  return (
    <SubPage title="Post" back="/feed" action={post && user?.id === post.author_id ? <button onClick={del} aria-label="Delete post" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><Trash2 size={16} /></button> : null}>
      {!post ? <p className="text-muted-foreground">Loading…</p> : (
        <>
          <Link to="/u/$id" params={{ id: post.author_id }} className="flex items-center gap-3">
            <Avatar src={post.author?.avatar_url} name={post.author?.name ?? "?"} hue={post.author?.hue ?? 290} size={40} />
            <span className="font-medium">{post.author?.name}</span>
            <span className="text-xs text-muted-foreground">{timeAgo(post.created_at)}</span>
          </Link>
          {post.image_url && <img src={post.image_url} alt={post.caption || "Post"} className="mt-4 w-full rounded-lg object-cover" />}
          {post.caption && <p className="mt-3">{post.caption}</p>}
          <button onClick={() => user && toggleLike(post, user.id).then(load)} className="mt-3 flex items-center gap-1.5 text-sm">
            <Heart size={22} className={liked ? "fill-primary text-primary" : ""} /> {post.likes_count} likes
          </button>
          <h2 className="mt-6 text-xs uppercase tracking-widest text-muted-foreground">Comments</h2>
          <ul className="mt-2 space-y-3">
            {comments.map((c) => (
              <li key={c.id} className="flex gap-2.5">
                <Avatar src={c.author?.avatar_url} name={c.author?.name ?? "?"} hue={c.author?.hue ?? 290} size={30} />
                <div className="text-sm"><span className="font-medium">{c.author?.name}</span> {c.body}
                  <span className="ml-2 text-xs text-muted-foreground">{timeAgo(c.created_at)}</span></div>
              </li>
            ))}
            {comments.length === 0 && <li className="text-sm text-muted-foreground">No comments yet.</li>}
          </ul>
          <div className="mt-4 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Add a comment…" className="h-11 flex-1 rounded-md border border-border bg-card px-3 text-sm outline-none" />
            <button onClick={send} aria-label="Send comment" className="bg-primary-gradient grid h-11 w-11 place-items-center rounded-md text-primary-foreground"><Send size={16} /></button>
          </div>
        </>
      )}
    </SubPage>
  );
}
