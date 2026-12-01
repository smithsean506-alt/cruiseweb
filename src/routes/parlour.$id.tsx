import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { Send, Pin, LogOut } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SubPage, useRequireUser, timeAgo } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/parlour/$id")({
  head: () => ({ meta: [
    { title: "Parlour chat — CRUISE" },
    { name: "description", content: "Live group chat on CRUISE." },
    { property: "og:title", content: "Parlour chat — CRUISE" },
    { property: "og:description", content: "Live group chat on CRUISE." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ParlourChat,
});

interface Message {
  id: string;
  body: string;
  sender_id: string;
  created_at: string;
  sender: { name: string; hue: number; avatar_url?: string | null } | null;
}

function ParlourChat() {
  const { id } = Route.useParams();
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [info, setInfo] = useState<{ name: string; created_by: string; pinned_message_id: string | null } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(true);
  const [sending, setSending] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [parlour, chatMessages] = await Promise.all([
        supabase.from("parlours").select("name,created_by,pinned_message_id").eq("id", id).maybeSingle(),
        supabase.from("parlour_messages").select("*, sender:profiles!parlour_messages_sender_id_fkey(name,hue,avatar_url)").eq("parlour_id", id).order("created_at").limit(300),
      ]);
      if (parlour.error || chatMessages.error) throw new Error("load failed");
      if (!parlour.data) {
        setInfo(null);
        setMessages([]);
        setError("This parlour doesn’t exist or you can’t access it.");
        return;
      }
      setInfo(parlour.data);
      setMessages((chatMessages.data as unknown as Message[] | null) ?? []);
      setError(null);
    } catch {
      setError("Couldn’t load this parlour. Check your connection and try again.");
    }
  }, [id, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let channel: RealtimeChannel | null = null;

    const joinAndListen = async () => {
      const { error: membershipError } = await supabase
        .from("parlour_members")
        .upsert({ parlour_id: id, user_id: user.id }, { onConflict: "parlour_id,user_id", ignoreDuplicates: true });
      if (!active) return;
      setJoining(false);
      if (membershipError) {
        setError("Couldn’t join this parlour. It may have been removed; return to the list and try again.");
        return;
      }

      channel = supabase
        .channel(`parlour-${id}-${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "parlour_messages", filter: `parlour_id=eq.${id}` }, () => { void load(); })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "parlours", filter: `id=eq.${id}` }, () => { void load(); })
        .subscribe((status) => {
          if (!active) return;
          if (status === "SUBSCRIBED") void load();
          if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            setError("Live updates are temporarily unavailable. Your messages can still be sent.");
          }
        });
      void load();
    };

    void joinAndListen();
    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [id, user, load]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  const send = async () => {
    if (!user || !text.trim() || sending || joining) return;
    const body = text.trim();
    setSending(true);
    setError(null);
    try {
      const { error: sendError } = await supabase.from("parlour_messages").insert({ parlour_id: id, sender_id: user.id, body });
      if (sendError) throw new Error("send failed");
      setText("");
      void load();
    } catch {
      setError("Your message wasn’t sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const pin = async (messageId: string) => {
    const { error: pinError } = await supabase.from("parlours").update({ pinned_message_id: messageId }).eq("id", id);
    if (pinError) setError("Couldn’t pin that message. Please try again.");
  };

  const leave = async () => {
    if (!user || leaving) return;
    setLeaving(true);
    const { error: leaveError } = await supabase.from("parlour_members").delete().eq("parlour_id", id).eq("user_id", user.id);
    if (leaveError) {
      setError("Couldn’t leave this parlour. Please try again.");
      setLeaving(false);
      return;
    }
    await navigate({ to: "/parlours" });
  };

  const isOwner = info?.created_by === user?.id;
  const pinned = messages.find((message) => message.id === info?.pinned_message_id);

  return (
    <SubPage title={info?.name ?? "Parlour"} back="/parlours" action={
      <Button onClick={() => { void leave(); }} aria-label="Leave parlour" variant="secondary" size="icon" disabled={leaving}>
        <LogOut />
      </Button>
    }>
      {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
      {pinned && <div className="mb-3 flex items-start gap-2 rounded-md bg-accent/15 p-3 text-sm"><Pin size={14} className="mt-0.5 text-accent" /><span><b>{pinned.sender?.name}:</b> {pinned.body}</span></div>}
      <div className="space-y-3">
        {messages.map((message) => (
          <div key={message.id} className="flex gap-2.5">
            <Avatar src={message.sender?.avatar_url} name={message.sender?.name ?? "?"} hue={message.sender?.hue ?? 290} size={32} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">
                <b className="text-foreground">{message.sender?.name}</b> · {timeAgo(message.created_at)}
                {isOwner && <Button variant="link" size="sm" onClick={() => { void pin(message.id); }} className="ml-2 h-auto p-0">Pin</Button>}
              </p>
              <p className="break-words text-sm">{message.body}</p>
            </div>
          </div>
        ))}
        {!joining && messages.length === 0 && !error && <p className="text-center text-sm text-muted-foreground">Say hi to the parlour.</p>}
        {joining && <p className="text-center text-sm text-muted-foreground">Joining parlour…</p>}
        <div ref={end} />
      </div>
      <form className="sticky bottom-24 mt-4 flex gap-2 bg-background py-2 md:bottom-0" onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <Input value={text} onChange={(event) => setText(event.target.value)} placeholder="Message the parlour…" aria-label="Message the parlour" disabled={joining || sending} />
        <Button type="submit" size="icon" aria-label="Send message" disabled={joining || sending || !text.trim()}>
          <Send />
        </Button>
      </form>
    </SubPage>
  );
}