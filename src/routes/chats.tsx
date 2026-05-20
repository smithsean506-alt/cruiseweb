import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { chats, getPerson } from "@/lib/mock-data";
import { Search, CheckCheck } from "lucide-react";

export const Route = createFileRoute("/chats")({
  head: () => ({
    meta: [{ title: "Chats — CRUISE" }, { name: "description", content: "Your CRUISE conversations." }],
  }),
  component: ChatsPage,
});

function ChatsPage() {
  return (
    <AppShell>
      <header className="px-5 pt-6">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Inbox</p>
        <h1 className="font-display text-4xl">Chats</h1>
        <div className="mt-4 flex items-center gap-2 rounded-full bg-card px-4 py-2.5 ring-1 ring-border">
          <Search size={16} className="text-muted-foreground" />
          <input placeholder="Search conversations" className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        </div>
      </header>

      <ul className="mt-3 divide-y divide-border">
        {chats.map((c) => {
          const p = getPerson(c.personId);
          return (
            <li key={c.id}>
              <Link to="/chat/$id" params={{ id: c.personId }} className="flex items-center gap-3 px-5 py-3 active:bg-secondary/60">
                <div className="relative">
                  <Avatar name={p.name} hue={p.hue} size={52} />
                  {p.online && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-success ring-2 ring-background" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-lg leading-none">{p.name}</p>
                    <span className={`text-[11px] ${c.unread ? "text-accent" : "text-muted-foreground"}`}>{c.time}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm">
                    {!c.unread && !c.typing && <CheckCheck size={14} className="shrink-0 text-success" />}
                    {c.typing ? (
                      <span className="italic text-accent">typing…</span>
                    ) : (
                      <span className="truncate text-muted-foreground">{c.last}</span>
                    )}
                  </div>
                </div>
                {c.unread > 0 && (
                  <span className="grid min-w-[22px] place-items-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">
                    {c.unread}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
