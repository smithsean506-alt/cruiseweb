import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SubPage, useRequireUser } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/parlours")({
  head: () => ({ meta: [
    { title: "Parlours — CRUISE" },
    { name: "description", content: "Group chats for every scene on CRUISE." },
    { property: "og:title", content: "Parlours — CRUISE" },
    { property: "og:description", content: "Group chats for every scene on CRUISE." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Parlours,
});

interface Parlour { id: string; name: string; description: string | null }

function Parlours() {
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [list, setList] = useState<Parlour[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [parlours, memberships] = await Promise.all([
        supabase.from("parlours").select("id,name,description").order("created_at", { ascending: false }),
        supabase.from("parlour_members").select("parlour_id").eq("user_id", user.id),
      ]);
      if (parlours.error || memberships.error) throw new Error("load failed");
      setList(parlours.data ?? []);
      setMine(new Set((memberships.data ?? []).map((membership) => membership.parlour_id)));
      setError(null);
    } catch {
      setError("Couldn’t load parlours. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void load();
    const channel = supabase
      .channel(`parlours-live-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "parlours" }, () => { void load(); })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "parlours" }, () => { void load(); })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setError("Live updates are temporarily unavailable. Try refreshing the list.");
        }
      });
    return () => { void supabase.removeChannel(channel); };
  }, [user, load]);

  const join = async (id: string) => {
    if (!user || joining) return;
    setJoining(id);
    setError(null);
    try {
      if (!mine.has(id)) {
        const { error: joinError } = await supabase
          .from("parlour_members")
          .upsert({ parlour_id: id, user_id: user.id }, { onConflict: "parlour_id,user_id", ignoreDuplicates: true });
        if (joinError) throw new Error("join failed");
      }
      await navigate({ to: "/parlour/$id", params: { id } });
    } catch {
      setError("Couldn’t join that parlour. It may have been removed; refresh and try again.");
    } finally {
      setJoining(null);
    }
  };

  const create = async () => {
    if (!user || !name.trim() || creating) return;
    setCreating(true);
    setError(null);
    let createdId: string | null = null;
    try {
      const { data, error: createError } = await supabase
        .from("parlours")
        .insert({ name: name.trim(), created_by: user.id })
        .select("id")
        .single();
      if (createError || !data) throw new Error("create failed");
      createdId = data.id;

      const { error: membershipError } = await supabase
        .from("parlour_members")
        .insert({ parlour_id: data.id, user_id: user.id });
      if (membershipError) {
        const { error: cleanupError } = await supabase.from("parlours").delete().eq("id", data.id);
        await load();
        setError(cleanupError
          ? "The parlour was created, but your access could not be set up. Please contact support."
          : "Couldn’t finish setting up the parlour. Please try again.");
        return;
      }

      setName("");
      await navigate({ to: "/parlour/$id", params: { id: data.id } });
    } catch {
      if (!createdId) setError("Couldn’t create the parlour. Check your connection and try again.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <SubPage title="Parlours">
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void create(); }}>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Start a new parlour…"
          aria-label="New parlour name"
          maxLength={80}
          disabled={creating}
        />
        <Button type="submit" size="icon" aria-label="Create parlour" disabled={creating || !name.trim()}>
          <Plus />
        </Button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error} <Button variant="link" className="h-auto p-0" onClick={() => { void load(); }}>Try again</Button></p>}
      <ul className="mt-5 space-y-3">
        {list.map((parlour) => (
          <li key={parlour.id}>
            <Button
              variant="outline"
              onClick={() => { void join(parlour.id); }}
              disabled={joining !== null}
              className="h-auto min-h-20 w-full justify-start gap-3 p-4 text-left"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/20 text-primary"><Users size={20} /></span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate font-medium">{parlour.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{parlour.description || "Group chat"}</span>
              </span>
              <span className="shrink-0 text-xs text-primary">
                {joining === parlour.id ? "Joining…" : mine.has(parlour.id) ? "Open" : "Join"}
              </span>
            </Button>
          </li>
        ))}
        {!loading && list.length === 0 && !error && <li className="text-center text-sm text-muted-foreground">No parlours yet — start one.</li>}
        {loading && <li className="text-center text-sm text-muted-foreground">Loading parlours…</li>}
      </ul>
      <Link to="/profile" className="sr-only">Back</Link>
    </SubPage>
  );
}