import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SubPage, Toggle, useRequireUser } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";
import { logout } from "@/lib/auth-store";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — CRUISE" }, { name: "description", content: "Privacy, safety and account settings." }, { property: "og:title", content: "Settings — CRUISE" }, { property: "og:description", content: "Privacy, safety and account settings." }] }),
  component: Settings,
});

function Settings() {
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [blocked, setBlocked] = useState<{ blocked_id: string; p: { name: string } | null }[]>([]);
  const [notify, setNotify] = useState(false);
  useEffect(() => {
    setNotify(typeof Notification !== "undefined" && Notification.permission === "granted");
    if (!user) return;
    supabase.from("blocks").select("blocked_id, p:profiles!blocks_blocked_id_fkey(name)").eq("blocker_id", user.id)
      .then(({ data }) => setBlocked((data as never) || []));
  }, [user]);
  const unblock = async (id: string) => { if (!user) return; await supabase.from("blocks").delete().eq("blocker_id", user.id).eq("blocked_id", id); setBlocked((b) => b.filter((x) => x.blocked_id !== id)); };
  const askNotify = async (v: boolean) => { if (v && typeof Notification !== "undefined") setNotify((await Notification.requestPermission()) === "granted"); };
  const del = async () => {
    if (!user || !confirm("Delete your profile permanently?")) return;
    await supabase.from("profiles").delete().eq("id", user.id); await logout(); navigate({ to: "/" });
  };
  const rows = [
    { to: "/edit-profile", label: "Edit profile" }, { to: "/incognito", label: "Incognito mode" },
    { to: "/cruise-control", label: "Cruise Control" }, { to: "/visitors", label: "Who cruised me" },
    { to: "/parlours", label: "Parlours" }, { to: "/qr", label: "QR login" },
  ] as const;
  return (
    <SubPage title="Settings">
      <div className="divide-y divide-border overflow-hidden rounded-lg bg-card ring-1 ring-border">
        {rows.map((r) => <Link key={r.to} to={r.to} className="flex justify-between px-4 py-3.5 text-sm active:bg-secondary">{r.label}<span className="text-muted-foreground">›</span></Link>)}
        <div className="flex items-center justify-between px-4 py-3.5 text-sm">Browser notifications<Toggle label="Notifications" checked={notify} onChange={askNotify} /></div>
      </div>
      <h2 className="mt-6 text-xs uppercase tracking-widest text-muted-foreground">Blocked</h2>
      <ul className="mt-2 divide-y divide-border rounded-lg bg-card ring-1 ring-border">
        {blocked.map((b) => <li key={b.blocked_id} className="flex items-center justify-between px-4 py-3 text-sm">{b.p?.name ?? "User"}<button onClick={() => unblock(b.blocked_id)} className="text-primary">Unblock</button></li>)}
        {blocked.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Nobody blocked.</li>}
      </ul>
      <button onClick={() => logout().then(() => navigate({ to: "/" }))} className="mt-6 w-full rounded-full border border-border py-3 text-sm">Log out</button>
      <button onClick={del} className="mt-3 w-full rounded-full py-3 text-sm text-destructive">Delete profile</button>
    </SubPage>
  );
}
