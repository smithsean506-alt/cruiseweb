import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Pin, LogOut } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SubPage, useRequireUser, timeAgo } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/parlour/$id")({
  head: () => ({ meta: [{ title: "Parlour — CRUISE" }, { name: "description", content: "Live group chat on CRUISE." }, { property: "og:title", content: "Parlour — CRUISE" }, { property: "og:description", content: "Live group chat on CRUISE." }] }),
  component: ParlourChat,
});

interface M { id: string; body: string; sender_id: string; created_at: string; sender: { name: string; hue: number; avatar_url?: string | null } | null }

function ParlourChat() {
  const { id } = Route.useParams();
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [info, setInfo] = useState<{ name: string; created_by: string; pinned_message_id: string | null } | null>(null);
  const [msgs, setMsgs] = useState<M[]>([]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const [{ data: p }, { data: m }] = await Promise.all([
      supabase.from("parlours").select("name,created_by,pinned_message_id").eq("id", id).maybeSingle(),
      supabase.from("parlour_messages").select("*, sender:profiles!parlour_messages_sender_id_fkey(name,hue,avatar_url)").eq("parlour_id", id).order("created_at").limit(300),
    ]);
    setInfo(p); setMsgs((m as unknown as M[]) || []);
  }, [id]);
  useEffect(() => {
    if (!user) return;
    supabase.from("parlour_members").upsert({ parlour_id: id, user_id: user.id }, { onConflict: "parlour_id,user_id", ignoreDuplicates: true }).then(load);
    const ch = supabase.channel(`parlour-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "parlour_messages", filter: `parlour_id=eq.${id}` }, load)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "parlours", filter: `id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, id, load]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs.length]);

  const send = async () => {
    if (!user || !text.trim()) return;
    const body = text.trim(); setText("");
    await supabase.from("parlour_messages").insert({ parlour_id: id, sender_id: user.id, body }); load();
  };
  const pin = async (mid: string) => { await supabase.from("parlours").update({ pinned_message_id: mid }).eq("id", id); };
  const leave = async () => { if (!user) return; await supabase.from("parlour_members").delete().eq("parlour_id", id).eq("user_id", user.id); navigate({ to: "/parlours" }); };
  const isOwner = info?.created_by === user?.id;
  const pinned = msgs.find((m) => m.id === info?.pinned_message_id);

  return (
    <SubPage title={info?.name ?? "Parlour"} back="/parlours" action={<button onClick={leave} aria-label="Leave parlour" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><LogOut size={16} /></button>}>
      {pinned && <div className="mb-3 flex items-start gap-2 rounded-md bg-accent/15 p-3 text-sm"><Pin size={14} className="mt-0.5 text-accent" /><span><b>{pinned.sender?.name}:</b> {pinned.body}</span></div>}
      <div className="space-y-3">
        {msgs.map((m) => (
          <div key={m.id} className="flex gap-2.5">
            <Avatar src={m.sender?.avatar_url} name={m.sender?.name ?? "?"} hue={m.sender?.hue ?? 290} size={32} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground"><b className="text-foreground">{m.sender?.name}</b> · {timeAgo(m.created_at)}
                {isOwner && <button onClick={() => pin(m.id)} className="ml-2 text-primary">pin</button>}</p>
              <p className="text-sm">{m.body}</p>
            </div>
          </div>
        ))}
        {msgs.length === 0 && <p className="text-center text-sm text-muted-foreground">Say hi to the parlour.</p>}
        <div ref={end} />
      </div>
      <div className="sticky bottom-24 mt-4 flex gap-2 bg-background py-2 md:bottom-0">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Message the parlour…" className="h-11 flex-1 rounded-md border border-border bg-card px-3 text-sm outline-none" />
        <button onClick={send} aria-label="Send" className="bg-primary-gradient grid h-11 w-11 place-items-center rounded-md text-primary-foreground"><Send size={16} /></button>
      </div>
    </SubPage>
  );
}
