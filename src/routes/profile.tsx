import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { Avatar } from "@/components/Avatar";
import { Settings, Edit3, LogOut, Sparkles, MapPin } from "lucide-react";
import { logout } from "@/lib/auth-store";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/hooks/use-session";
import { AboutMeEditor } from "@/components/AboutMeEditor";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Your profile — CRUISE" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [name, setName] = useState("Cruiser");
  const [hue, setHue] = useState(290);
  const [bio, setBio] = useState("");
  const [interests, setInterests] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) {
        setName(data.name);
        setHue(data.hue);
        setBio(data.bio || "");
        setInterests(data.interests || []);
      }
    });
  }, [user]);

  const onLogout = async () => {
    await logout();
    navigate({ to: "/" });
  };

  const stats = [
    { label: "Cruised", value: "—" },
    { label: "Matches", value: "—" },
    { label: "Pinned", value: "—" },
  ];

  return (
    <AppShell>
      <header className="flex items-center justify-between px-5 pt-6">
        <h1 className="font-display text-3xl">Me</h1>
        <div className="flex items-center gap-2">
          <Link to="/edit-profile" aria-label="Edit profile" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><Edit3 size={16} /></Link>
          <Link to="/settings" aria-label="Settings" className="grid h-10 w-10 place-items-center rounded-full bg-secondary"><Settings size={16} /></Link>
        </div>
      </header>

      <section className="mx-5 mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a1648] to-[#1a0f30] p-5 shadow-glow ring-1 ring-border">
        <div className="flex items-center gap-4">
          <Avatar name={name} hue={hue} size={72} />
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Member</p>
            <h2 className="font-display text-3xl leading-none">{name}</h2>
            <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin size={12} /> {user?.email ?? "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 divide-x divide-border/60 rounded-2xl bg-black/20 py-3 text-center">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="font-display text-2xl">{s.value}</p>
              <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-accent/15 px-3 py-2.5 text-sm">
          <Sparkles size={16} className="text-accent" />
          <span>{bio || "Tell people what you're about — add a bio."}</span>
        </div>
      </section>

      <section className="mx-5 mt-5">
        <h3 className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Interests</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {(interests.length ? interests : ["add interests"]).map((t) => (
            <span key={t} className="rounded-full bg-secondary px-3 py-1.5 text-sm">{t}</span>
          ))}
        </div>
      </section>

      {user && <AboutMeEditor userId={user.id} />}

      <section className="mx-5 mt-6 divide-y divide-border overflow-hidden rounded-2xl bg-card ring-1 ring-border">
        {([
          ["/cruise-control", "Cruise Control"], ["/visitors", "Who cruised me"], ["/parlours", "Parlours"],
          ["/incognito", "Incognito mode"], ["/qr", "QR login"], ["/settings", "Privacy & safety"],
        ] as const).map(([to, row]) => (
          <Link key={to} to={to} className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm active:bg-secondary/60">
            <span>{row}</span>
            <span className="text-muted-foreground">›</span>
          </Link>
        ))}
      </section>

      <button
        onClick={onLogout}
        className="mx-5 mt-6 flex w-[calc(100%-2.5rem)] items-center justify-center gap-2 rounded-full border border-border py-3 text-sm text-muted-foreground active:bg-secondary"
      >
        <LogOut size={14} /> Log out
      </button>
    </AppShell>
  );
}
