import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Mic, Send, Smile, Plus, CheckCheck, User as UserIcon, Square } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/chat/$id")({
  head: () => ({ meta: [{ title: "Chat — CRUISE" }] }),
  component: ChatView,
});

interface Msg {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  kind: string;
  created_at: string;
  read_at: string | null;
  media_url?: string | null;
}
interface OtherProfile { id: string; name: string; hue: number; online: boolean }

async function findOrCreateDm(meId: string, otherId: string): Promise<string> {
  const { data: mine } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("user_id", meId);
  const ids = (mine || []).map((m) => m.conversation_id);
  if (ids.length) {
    const { data: shared } = await supabase
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", otherId)
      .in("conversation_id", ids);
    if (shared && shared.length) return shared[0].conversation_id;
  }
  const { data: conv, error } = await supabase
    .from("conversations")
    .insert({ kind: "dm", created_by: meId })
    .select("id")
    .single();
  if (error || !conv) throw new Error(error?.message || "Could not start chat");
  await supabase.from("conversation_members").insert([
    { conversation_id: conv.id, user_id: meId },
    { conversation_id: conv.id, user_id: otherId },
  ]);
  return conv.id;
}

function ChatView() {
  const { id: otherId } = Route.useParams();
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const [convId, setConvId] = useState<string | null>(null);
  const [other, setOther] = useState<OtherProfile | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [theyTyping, setTheyTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const typingChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => { if (!loading && !user) navigate({ to: "/login" }); }, [loading, user, navigate]);

  // Load other profile + resolve/create conversation
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const [{ data: prof }, cid] = await Promise.all([
        supabase.from("profiles").select("id,name,hue,online").eq("id", otherId).maybeSingle(),
        findOrCreateDm(user.id, otherId),
      ]);
      if (cancelled) return;
      if (prof) setOther(prof);
      setConvId(cid);
    })().catch((e) => console.error(e));
    return () => { cancelled = true; };
  }, [user, otherId]);

  // Subscribe to messages + typing presence
  useEffect(() => {
    if (!convId || !user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", convId)
        .order("created_at", { ascending: true })
        .limit(200);
      if (!cancelled && data) setMessages(data as Msg[]);
      // mark read
      await supabase.from("conversation_members")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", convId)
        .eq("user_id", user.id);
    })();

    const msgChannel = supabase
      .channel(`messages:${convId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${convId}` },
        (payload) => setMessages((m) => [...m, payload.new as Msg]))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: `conversation_id=eq.${convId}` },
        (payload) => setMessages((m) => m.map((x) => x.id === (payload.new as Msg).id ? (payload.new as Msg) : x)))
      .subscribe();

    const typingChannel = supabase.channel(`typing:${convId}`, { config: { presence: { key: user.id } } });
    typingChannel
      .on("presence", { event: "sync" }, () => {
        const state = typingChannel.presenceState() as Record<string, Array<{ typing: boolean }>>;
        const someoneElseTyping = Object.entries(state).some(([uid, arr]) => uid !== user.id && arr.some((a) => a.typing));
        setTheyTyping(someoneElseTyping);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") await typingChannel.track({ typing: false });
      });
    typingChannelRef.current = typingChannel;

    return () => {
      cancelled = true;
      supabase.removeChannel(msgChannel);
      supabase.removeChannel(typingChannel);
      typingChannelRef.current = null;
    };
  }, [convId, user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, theyTyping]);

  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onDraftChange = (v: string) => {
    setDraft(v);
    const ch = typingChannelRef.current;
    if (!ch) return;
    ch.track({ typing: true });
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => ch.track({ typing: false }), 1500);
  };

  const send = async (body: string, kind: "text" | "sticker" = "text") => {
    if (!convId || !user) return;
    const text = body.trim();
    if (!text) return;
    if (kind === "text") { setDraft(""); setShowEmoji(false); }
    await supabase.from("messages").insert({
      conversation_id: convId, sender_id: user.id, body: text, kind,
    });
    typingChannelRef.current?.track({ typing: false });
  };

  const [showEmoji, setShowEmoji] = useState(false);
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const recStart = useRef(0);

  const sendFile = async (blob: Blob, kind: "image" | "voice", duration?: number) => {
    if (!convId || !user) return;
    const bucket = kind === "image" ? "posts" : "voice";
    const ext = kind === "image" ? (blob.type.split("/")[1] || "jpg") : "webm";
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType: blob.type });
    if (error) return alert(error.message);
    const url = supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    await supabase.from("messages").insert({ conversation_id: convId, sender_id: user.id, kind, body: kind === "image" ? "📷 Photo" : "🎤 Voice note", media_url: url, duration_s: duration ?? null });
  };

  const toggleRecord = async () => {
    if (recording) { recRef.current?.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        sendFile(new Blob(chunks, { type: "audio/webm" }), "voice", Math.round((Date.now() - recStart.current) / 1000));
      };
      recRef.current = rec; recStart.current = Date.now(); rec.start(); setRecording(true);
    } catch { alert("Microphone permission is needed for voice notes."); }
  };

  const personName = other?.name ?? "…";
  const personHue = other?.hue ?? 290;
  const sortedMessages = useMemo(() => messages, [messages]);

  return (
    <div className="mx-auto flex h-screen max-w-md flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border bg-popover/95 px-3 py-2.5 backdrop-blur">
        <Link to="/chats" className="grid h-9 w-9 place-items-center rounded-full text-foreground active:bg-secondary">
          <ArrowLeft size={18} />
        </Link>
        <Avatar name={personName} hue={personHue} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-none">{personName}</p>
          <p className="text-[11px] text-muted-foreground">
            {theyTyping ? <span className="italic text-accent">typing…</span> : other?.online ? "online now" : "active recently"}
          </p>
        </div>
        <Link to="/u/$id" params={{ id: otherId }} aria-label="View profile" className="grid h-9 w-9 place-items-center rounded-full bg-secondary"><UserIcon size={16} /></Link>
      </header>

      <div ref={scrollRef} className="scrollbar-hide flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {sortedMessages.map((m) => <Bubble key={m.id} m={m} mine={m.sender_id === user?.id} />)}
        {theyTyping && <TypingBubble />}
        {sortedMessages.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">Be the first to break the silence.</p>
        )}
      </div>

      <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 py-2">
        {["💜", "😘", "🥹", "🔥", "👀", "💌", "🌙"].map((s) => (
          <button key={s} onClick={() => send(s, "sticker")} className="shrink-0 rounded-full bg-secondary px-3 py-1.5 text-lg active:scale-95">{s}</button>
        ))}
      </div>

      {showEmoji && (
        <div className="grid grid-cols-8 gap-1 border-t border-border bg-popover px-3 py-2 text-2xl">
          {"😀😂😍😘😉😎🤤😈🥵🔥💦🍑🍆💪👅👀💜❤️💋🙈🤝👋🎉🌈".match(/\p{Extended_Pictographic}\uFE0F?/gu)!.map((e) => (
            <button key={e} onClick={() => setDraft((d) => d + e)} className="rounded active:bg-secondary">{e}</button>
          ))}
        </div>
      )}
      <div className="flex items-end gap-2 border-t border-border bg-popover px-3 py-3 pb-5">
        <label aria-label="Send photo" className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full bg-secondary">
          <Plus size={18} />
          <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) sendFile(f, "image"); e.target.value = ""; }} />
        </label>
        <div className="flex flex-1 items-center gap-2 rounded-3xl bg-card px-3 py-2 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
          <input
            value={draft}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send(draft)}
            placeholder={recording ? "Recording… tap ■ to send" : "Write something soft…"}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button aria-label="Emoji" onClick={() => setShowEmoji((v) => !v)} className="text-muted-foreground"><Smile size={18} /></button>
        </div>
        {draft.trim() ? (
          <button aria-label="Send" onClick={() => send(draft)} className="bg-primary-gradient grid h-10 w-10 shrink-0 place-items-center rounded-full text-primary-foreground shadow-glow"><Send size={16} /></button>
        ) : (
          <button aria-label={recording ? "Stop and send voice note" : "Record voice note"} onClick={toggleRecord} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-primary-foreground shadow-glow ${recording ? "animate-pulse bg-destructive" : "bg-primary-gradient"}`}>{recording ? <Square size={16} /> : <Mic size={18} />}</button>
        )}
      </div>
    </div>
  );
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function Bubble({ m, mine }: { m: Msg; mine: boolean }) {
  if (m.kind === "sticker") {
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <span className="select-none text-5xl drop-shadow-lg">{m.body}</span>
      </div>
    );
  }
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${mine ? "bg-primary-gradient rounded-br-sm text-primary-foreground" : "rounded-bl-sm bg-card text-foreground"}`}>
        {m.kind === "image" && m.media_url ? <a href={m.media_url} target="_blank" rel="noreferrer"><img src={m.media_url} alt="Photo" className="max-h-64 rounded-lg" /></a>
          : m.kind === "voice" && m.media_url ? <audio controls src={m.media_url} className="h-10 max-w-[220px]" />
          : <p>{m.body}</p>}
        <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
          <span>{formatTime(m.created_at)}</span>
          {mine && <CheckCheck size={12} className={m.read_at ? "text-accent" : ""} />}
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-card px-4 py-3">
        {[0, 120, 240].map((d) => (
          <span key={d} className="block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d}ms` }} />
        ))}
      </div>
    </div>
  );
}
