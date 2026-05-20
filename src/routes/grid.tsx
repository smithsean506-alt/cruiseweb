import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal, MapPin, X, MessageCircle, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { people, formatDistance, type CruisePerson } from "@/lib/mock-data";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/grid")({
  head: () => ({
    meta: [
      { title: "Proximity grid — CRUISE" },
      { name: "description", content: "A corkboard of people near you. Tap a polaroid to peek." },
    ],
  }),
  component: GridPage,
});

function GridPage() {
  const [selected, setSelected] = useState<CruisePerson | null>(null);

  return (
    <AppShell>
      <header className="sticky top-0 z-30 bg-background/85 px-5 pb-3 pt-5 backdrop-blur">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Cruising</p>
            <h1 className="font-display text-3xl leading-tight">12 nearby</h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-foreground">
              <Search size={18} />
            </button>
            <button className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-foreground">
              <SlidersHorizontal size={18} />
            </button>
          </div>
        </div>
      </header>

      <section className="bg-corkboard mx-3 mt-2 rounded-3xl p-4 shadow-[inset_0_0_30px_rgba(0,0,0,0.45)]">
        <div className="grid grid-cols-2 gap-y-7 gap-x-3 pt-3">
          {people.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              style={{ transform: `rotate(${p.rotation}deg)` }}
              className="shadow-polaroid relative block rounded-sm bg-[#f6efe2] p-2 pb-5 text-left transition-transform active:scale-95"
            >
              <span className="pin absolute -top-2 left-1/2 -translate-x-1/2" />
              <span className="tape left-1/2 top-1 -translate-x-1/2 rotate-[-3deg]" />
              <div
                className="aspect-square w-full rounded-[2px]"
                style={{
                  background: `linear-gradient(135deg, hsl(${p.hue} 70% 55%), hsl(${(p.hue + 50) % 360} 70% 40%))`,
                }}
              >
                <div className="flex h-full items-center justify-center font-display text-5xl text-white/90">
                  {p.name[0]}
                </div>
              </div>
              <div className="mt-2 flex items-end justify-between gap-1">
                <div className="min-w-0">
                  <p className="font-display text-lg leading-none text-stone-900">
                    {p.name} <span className="text-stone-500">{p.age}</span>
                  </p>
                  <p className="truncate text-[11px] italic text-stone-600">{p.vibe}</p>
                </div>
                <span className="rounded-full bg-stone-900 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {formatDistance(p.distance)}
                </span>
              </div>
              {p.online && (
                <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-[#f6efe2]" />
              )}
            </button>
          ))}
        </div>
      </section>

      <ProfileSheet person={selected} onClose={() => setSelected(null)} />
    </AppShell>
  );
}

function ProfileSheet({ person, onClose }: { person: CruisePerson | null; onClose: () => void }) {
  return (
    <div
      className={`fixed inset-0 z-50 transition ${person ? "pointer-events-auto" : "pointer-events-none"}`}
      aria-hidden={!person}
    >
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 transition-opacity ${person ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`absolute inset-x-0 bottom-0 mx-auto max-w-md rounded-t-3xl bg-popover p-5 pb-8 shadow-glow transition-transform duration-300 ${
          person ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
        {person && (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <Avatar name={person.name} hue={person.hue} size={56} />
                <div>
                  <h2 className="font-display text-2xl leading-none">
                    {person.name} <span className="text-muted-foreground">{person.age}</span>
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin size={12} /> {formatDistance(person.distance)} away · {person.vibe}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-secondary">
                <X size={16} />
              </button>
            </div>

            <p className="mt-4 text-sm text-foreground/90">{person.bio}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {person.interests.map((tag) => (
                <span key={tag} className="rounded-full bg-secondary px-3 py-1 text-xs">
                  {tag}
                </span>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link
                to="/chat/$id"
                params={{ id: person.id }}
                className="bg-primary-gradient flex items-center justify-center gap-2 rounded-full py-3 font-medium text-primary-foreground shadow-glow"
              >
                <MessageCircle size={16} /> Chat
              </Link>
              <button className="flex items-center justify-center gap-2 rounded-full border border-border py-3 font-medium">
                <UserPlus size={16} /> Follow
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
