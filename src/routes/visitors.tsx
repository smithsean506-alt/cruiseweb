import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { SubPage, useRequireUser, timeAgo } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/visitors")({
  head: () => ({ meta: [{ title: "Who cruised me — CRUISE" }, { name: "description", content: "Everyone who checked your profile this week." }, { property: "og:title", content: "Who cruised me — CRUISE" }, { property: "og:description", content: "Everyone who checked your profile this week." }] }),
  component: Visitors,
});

interface V { id: string; visitor_id: string; created_at: string; v: { name: string; hue: number; avatar_url?: string | null } | null }

function Visitors() {
  const { user } = useRequireUser();
  const [list, setList] = useState<V[]>([]);
  const load = useCallback(async () => {
    if (!user) return;
    const since = new Date(Date.now() - 7 * 864e5).toISOString();
    const { data } = await supabase.from("visits").select("id,visitor_id,created_at, v:profiles!visits_visitor_id_fkey(name,hue,avatar_url)").eq("profile_id", user.id).gte("created_at", since).order("created_at", { ascending: false });
    const seen = new Set<string>();
    setList(((data as unknown as V[]) || []).filter((x) => !seen.has(x.visitor_id) && seen.add(x.visitor_id)));
  }, [user]);
  useEffect(() => {
    if (!user) return;
    load();
    const ch = supabase.channel("visits-live").on("postgres_changes", { event: "INSERT", schema: "public", table: "visits", filter: `profile_id=eq.${user.id}` }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);
  return (
    <SubPage title="Who cruised me">
      <p className="text-sm text-muted-foreground">Last 7 days · updates live</p>
      <ul className="mt-4 divide-y divide-border rounded-lg bg-card ring-1 ring-border">
        {list.map((x) => (
          <li key={x.id}><Link to="/u/$id" params={{ id: x.visitor_id }} className="flex items-center gap-3 px-4 py-3 active:bg-secondary">
            <Avatar src={x.v?.avatar_url} name={x.v?.name ?? "?"} hue={x.v?.hue ?? 290} size={40} /><span className="flex-1">{x.v?.name ?? "Someone"}</span>
            <span className="text-xs text-muted-foreground">{timeAgo(x.created_at)}</span></Link></li>
        ))}
        {list.length === 0 && <li className="px-4 py-6 text-center text-sm text-muted-foreground">No visitors yet this week.</li>}
      </ul>
    </SubPage>
  );
}
