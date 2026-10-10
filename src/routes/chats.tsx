import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { Search, CheckCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/chats")({
  head: () => ({ meta: [{ title: "Chats — CRUISE" }, { name: "description", content: "Your CRUISE conversations." }] }),
  component: ChatsPage,
});

interface ChatRow {
  conversationId: string;
  otherId: string;
  name: string;
  hue: number;
  online: boolean;
  avatar: string | null;
  last: string;
  time: string;
  unread: number;
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (diffDays === 1) return "yest";
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString();
}

function ChatsPage() {
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const load = async () => {
      // 1. my memberships
      const { data: mine } = await supabase
        .from("conversation_members")
        .select("conversation_id,last_read_at")
        .eq("user_id", user.id);
      if (!mine || mine.length === 0) { setRows([]); return; }
      const convIds = mine.map((m) => m.conversation_id);

      // 2. all members of those convs to find the "other" user
      const { data: members } = await supabase
        .from("conversation_members")
        .select("conversation_id,user_id")
        .in("conversation_id", convIds);

      const otherByConv = new Map<string, string>();
      for (const m of members || []) if (m.user_id !== user.id) otherByConv.set(m.conversation_id, m.user_id);

      // 3. conversations (for last_message_at sort)
      const { data: convs } = await supabase
        .from("conversations")
        .select("id,last_message_at")
        .in("id", convIds)
        .order("last_message_at", { ascending: false });

      // 4. last message body for each
      const { data: lastMsgs } = await supabase
        .from("messages")
        .select("conversation_id,body,kind,created_at,sender_id")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: false });
      const lastByConv = new Map<string, { body: string; kind: string; created_at: string }>();
      for (const m of lastMsgs || []) if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);

      // 5. profiles for the other users
      const otherIds = Array.from(otherByConv.values());
      const { data: profiles } = otherIds.length
        ? await supabase.from("profiles").select("id,name,hue,online,avatar_url").in("id", otherIds)
        : { data: [] as { id: string; name: string; hue: number; online: boolean }[] };
      const profById = new Map(profiles?.map((p) => [p.id, p]) ?? []);

      // 6. unread counts
      const lastReadByConv = new Map(mine.map((m) => [m.conversation_id, m.last_read_at]));

      const rows: ChatRow[] = (convs || [])
        .map((c) => {
          const otherId = otherByConv.get(c.id);
          if (!otherId) return null;
          const prof = profById.get(otherId);
          const last = lastByConv.get(c.id);
          const lastRead = lastReadByConv.get(c.id);
          const unread = (lastMsgs || []).filter(
            (m) => m.conversation_id === c.id && m.sender_id !== user.id && (!lastRead || m.created_at > lastRead),
          ).length;
          return {
            conversationId: c.id,
            otherId,
            name: prof?.name ?? "Cruiser",
            hue: prof?.hue ?? 290,
            online: prof?.online ?? false,
            avatar: (prof as { avatar_url?: string | null } | undefined)?.avatar_url ?? null,
            last: last ? (last.kind === "ephemeral_photo" ? "Disappearing photo" : last.kind === "voice" ? "Voice message" : last.body || "—") : "Say hi 👋",
            time: last ? formatTime(last.created_at) : "",
            unread,
          } as ChatRow;
        })
        .filter(Boolean) as ChatRow[];
      if (!cancelled) setRows(rows);
    };
    load();

    const channel = supabase
      .channel("chats-list")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_members" }, load)
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [user]);

  return (
    <AppShell>
      <header className="px-5 pt-6">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Inbox</p>
        <h1 className="font-display text-4xl">Chats</h1>
        <div className="mt-4 flex items-center gap-2 rounded-full bg-card px-4 py-2.5 ring-1 ring-border">
          <Search size={16} className="text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations" className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </div>
      </header>

      {rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted-foreground">No chats yet — find someone nearby and say hi.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {rows.filter(c => c.name.toLowerCase().includes(query.toLowerCase())).map((c) => (
            <li key={c.conversationId}>
              <Link to="/chat/$id" params={{ id: c.otherId }} className="flex items-center gap-3 px-5 py-3 active:bg-secondary/60">
                <div className="relative">
                  <Avatar src={c.avatar} name={c.name} hue={c.hue} size={52} />
                  {c.online && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success ring-2 ring-background" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-lg leading-none">{c.name}</p>
                    <span className={`text-[11px] ${c.unread ? "text-accent" : "text-muted-foreground"}`}>{c.time}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm">
                    {!c.unread && <CheckCheck size={14} className="shrink-0 text-success" />}
                    <span className="truncate text-muted-foreground">{c.last}</span>
                  </div>
                </div>
                {c.unread > 0 && (
                  <span className="grid min-w-[22px] place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">
                    {c.unread}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
