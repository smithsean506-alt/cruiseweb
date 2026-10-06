import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

/** Live-synced own profile row with an update helper. */
export function useMyProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Tables<"profiles"> | null>(null);
  useEffect(() => {
    if (!userId) return;
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle().then(({ data }) => setProfile(data));
    const ch = supabase.channel(`me-${userId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, (p) => setProfile(p.new as Tables<"profiles">))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [userId]);
  const update = useCallback(async (patch: TablesUpdate<"profiles">) => {
    if (!userId) return;
    setProfile((p) => (p ? { ...p, ...patch } as Tables<"profiles"> : p));
    const { error } = await supabase.from("profiles").update(patch).eq("id", userId);
    return error?.message;
  }, [userId]);
  return { profile, update };
}
