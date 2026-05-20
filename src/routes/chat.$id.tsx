import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Mic, Send, Smile, Plus, CheckCheck, Phone, Play } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { getPerson, initialThread, type Message } from "@/lib/mock-data";

export const Route = createFileRoute("/chat/$id")({
  head: () => ({
    meta: [{ title: "Chat — CRUISE" }],
  }),
  component: ChatView,
});

function ChatView() {
  const { id } = Route.useParams();
  const person = getPerson(id);
  const [messages, setMessages] = useState<Message[]>(initialThread);
  const [draft, setDraft] = useState("");
  const [theyTyping, setTheyTyping] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setTheyTyping(false), 2400);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, theyTyping]);

  const send = () => {
    const body = draft.trim();
    if (!body) return;
    setMessages((m) => [
      ...m,
      { id: crypto.randomUUID(), from: "me", kind: "text", body, time: now(), read: false },
    ]);
    setDraft("");
  };

  const sendSticker = (s: string) =>
    setMessages((m) => [...m, { id: crypto.randomUUID(), from: "me", kind: "sticker", body: s, time: now() }]);

  return (
    <div className="mx-auto flex h-screen max-w-md flex-col bg-background">
      {/* Header */}
      <header className="flex items-center gap-3 border-b border-border bg-popover/95 px-3 py-2.5 backdrop-blur">
        <Link to="/chats" className="grid h-9 w-9 place-items-center rounded-full text-foreground active:bg-secondary">
          <ArrowLeft size={18} />
        </Link>
        <Avatar name={person.name} hue={person.hue} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-none">{person.name}</p>
          <p className="text-[11px] text-muted-foreground">
            {theyTyping ? <span className="italic text-accent">typing…</span> : person.online ? "online now" : "active recently"}
          </p>
        </div>
        <button className="grid h-9 w-9 place-items-center rounded-full bg-secondary">
          <Phone size={16} />
        </button>
      </header>

      {/* Thread */}
      <div ref={scrollRef} className="scrollbar-hide flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
        {messages.map((m) => (
          <Bubble key={m.id} message={m} />
        ))}
        {theyTyping && <TypingBubble />}
      </div>

      {/* Sticker rail */}
      <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 py-2">
        {["💜", "😘", "🥹", "🔥", "👀", "💌", "🌙"].map((s) => (
          <button
            key={s}
            onClick={() => sendSticker(s)}
            className="shrink-0 rounded-full bg-secondary px-3 py-1.5 text-lg active:scale-95"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="flex items-end gap-2 border-t border-border bg-popover px-3 py-3 pb-5">
        <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary">
          <Plus size={18} />
        </button>
        <div className="flex flex-1 items-center gap-2 rounded-3xl bg-card px-3 py-2 ring-1 ring-border focus-within:ring-2 focus-within:ring-primary">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Write something soft…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <button className="text-muted-foreground"><Smile size={18} /></button>
        </div>
        {draft.trim() ? (
          <button
            onClick={send}
            className="bg-primary-gradient grid h-10 w-10 shrink-0 place-items-center rounded-full text-primary-foreground shadow-glow"
          >
            <Send size={16} />
          </button>
        ) : (
          <button className="bg-primary-gradient grid h-10 w-10 shrink-0 place-items-center rounded-full text-primary-foreground shadow-glow">
            <Mic size={18} />
          </button>
        )}
      </div>
    </div>
  );
}

function Bubble({ message }: { message: Message }) {
  const mine = message.from === "me";
  if (message.kind === "sticker") {
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <span className="select-none text-5xl drop-shadow-lg">{message.body}</span>
      </div>
    );
  }
  if (message.kind === "voice") {
    return (
      <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
        <div className={`flex max-w-[80%] items-center gap-2 rounded-2xl px-3 py-2.5 ${mine ? "bg-primary-gradient text-primary-foreground" : "bg-card"}`}>
          <button className="grid h-8 w-8 place-items-center rounded-full bg-black/20">
            <Play size={14} />
          </button>
          <div className="flex h-6 items-end gap-0.5">
            {Array.from({ length: 22 }).map((_, i) => (
              <span
                key={i}
                className={`w-0.5 rounded-full ${mine ? "bg-primary-foreground/80" : "bg-foreground/60"}`}
                style={{ height: `${20 + Math.sin(i) * 14 + (i % 3) * 4}%` }}
              />
            ))}
          </div>
          <span className="text-[11px] opacity-80">0:{String(message.duration ?? 0).padStart(2, "0")}</span>
        </div>
      </div>
    );
  }
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${mine ? "bg-primary-gradient rounded-br-sm text-primary-foreground" : "rounded-bl-sm bg-card text-foreground"}`}>
        <p>{message.body}</p>
        <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
          <span>{message.time}</span>
          {mine && <CheckCheck size={12} className={message.read ? "text-accent" : ""} />}
        </div>
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-card px-4 py-3">
        <Dot delay={0} />
        <Dot delay={120} />
        <Dot delay={240} />
      </div>
    </div>
  );
}

function Dot({ delay }: { delay: number }) {
  return (
    <span
      className="block h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

function now() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
