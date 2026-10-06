import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { SubPage, useRequireUser } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/parlours")({
  head: () => ({ meta: [{ title: "Parlours — CRUISE" }, { name: "description", content: "Group chats for every scene on CRUISE." }, { property: "og:title", content: "Parlours — CRUISE" }, { property: "og:description", content: "Group chats for every scene on CRUISE." }] }),
  component: Parlours,
});

interface P { id: string; name: string; description: string | null }

function Parlours() {
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [list, setList] = useState<P[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const load = useCallback(async () => {
    if (!user) return;
    const [{ data }, { data: m }] = await Promise.all([
      supabase.from("parlours").select("id,name,description").order("created_at", { ascending: false }),
      supabase.from("parlour_members").select("parlour_id").eq("user_id", user.id),
    ]);
    setList(data || []); setMine(new Set((m || []).map((x) => x.parlour_id)));
  }, [user]);
  useEffect(() => {
    load();
    const ch = supabase.channel("parlours-live").on("postgres_changes", { event: "*", schema: "public", table: "parlours" }, load).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [load]);

  const join = async (id: string) => {
    if (!user) return;
    if (!mine.has(id)) await supabase.from("parlour_members").insert({ parlour_id: id, user_id: user.id });
    navigate({ to: "/parlour/$id", params: { id } });
  };
  const create = async () => {
    if (!user || !name.trim()) return;
    const { data } = await supabase.from("parlours").insert({ name: name.trim(), created_by: user.id }).select("id").single();
    if (data) { await supabase.from("parlour_members").insert({ parlour_id: data.id, user_id: user.id, role: "owner" }); setName(""); navigate({ to: "/parlour/$id", params: { id: data.id } }); }
  };

  return (
    <SubPage title="Parlours">
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Start a new parlour…" className="h-11 flex-1 rounded-md border border-border bg-card px-3 text-sm outline-none" />
        <button onClick={create} aria-label="Create parlour" className="bg-primary-gradient grid h-11 w-11 place-items-center rounded-md text-primary-foreground"><Plus size={18} /></button>
      </div>
      <ul className="mt-5 space-y-3">
        {list.map((p) => (
          <li key={p.id}>
            <button onClick={() => join(p.id)} className="flex w-full items-center gap-3 rounded-lg border border-border bg-card p-4 text-left active:bg-secondary">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/20 text-primary"><Users size={20} /></span>
              <span className="flex-1"><span className="block font-medium">{p.name}</span><span className="text-xs text-muted-foreground">{p.description || "Group chat"}</span></span>
              <span className="text-xs text-primary">{mine.has(p.id) ? "Open" : "Join"}</span>
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="text-center text-sm text-muted-foreground">No parlours yet — start one.</li>}
      </ul>
      <Link to="/profile" className="sr-only">Back</Link>
    </SubPage>
  );
}
