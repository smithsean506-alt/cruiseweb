import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const ETHNICITIES = ["Asian", "Black", "Latino", "Middle Eastern", "Mixed", "Native", "South Asian", "White", "Other"];
export const BODY_TYPES = ["Slim", "Average", "Toned", "Muscular", "Stocky", "Large"];
export const POSITIONS = ["Top", "Vers Top", "Versatile", "Vers Bottom", "Bottom", "Side"];

const COLS = "id,name,bio,vibe,interests,kinks,looking_for,age,ethnicity,body_type,position,online,live_until,avatar_url,hue";
const compact = (p: any) => ({ id: p.id, a: p.age, e: p.ethnicity, b: p.body_type, p: p.position, t: [...(p.interests ?? []), ...(p.kinks ?? [])].slice(0, 12), l: p.looking_for, v: p.vibe, bio: (p.bio ?? "").slice(0, 120) });

function overlapScore(me: any, p: any) {
  const mine = new Set([...(me.interests ?? []), ...(me.kinks ?? []), ...(me.looking_for ?? [])].map((s: string) => s.toLowerCase()));
  const theirs = [...(p.interests ?? []), ...(p.kinks ?? []), ...(p.looking_for ?? [])].map((s: string) => s.toLowerCase());
  let s = theirs.filter(t => mine.has(t)).length * 12;
  if (me.age && p.age) s += Math.max(0, 20 - Math.abs(me.age - p.age));
  if (p.online) s += 8;
  if (p.avatar_url) s += 5;
  return Math.min(99, 30 + s);
}

export const getDailyMatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ refresh: z.boolean().optional() }).parse(d ?? {}))
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const today = new Date().toISOString().slice(0, 10);
    if (data.refresh) await sb.from("ai_matches").delete().eq("user_id", context.userId).eq("day", today).is("action", null);
    const existing = await sb.from("ai_matches").select("match_user_id,score,reason,action").eq("user_id", context.userId).eq("day", today).order("score", { ascending: false });
    let rows = existing.data ?? [];
    let note = "";
    if (rows.length === 0 || data.refresh) {
      const [{ data: me }, { data: cands }] = await Promise.all([
        sb.from("profiles").select(COLS).eq("id", context.userId).maybeSingle(),
        sb.from("profiles").select(COLS).neq("id", context.userId).eq("incognito", false).limit(300),
      ]);
      const done = new Set(rows.map(r => r.match_user_id));
      const pool = (cands ?? []).filter(c => !done.has(c.id)).map(c => ({ c, s: overlapScore(me ?? {}, c) })).sort((a, b) => b.s - a.s).slice(0, 150);
      const scored = new Map<string, { score: number; reason: string }>();
      pool.forEach(({ c, s }) => scored.set(c.id, { score: s, reason: "Shared vibes nearby" }));
      if (pool.length) {
        try {
          const out = (await (await import("./ai.server")).askAiJson(
            "You are CRUISE's matchmaker for gay, bi and queer men. Rank candidates by compatibility with the user (shared interests and kinks, complementary positions, what they're looking for, age fit). Return JSON {\"matches\":[{\"id\":string,\"score\":0-100,\"reason\":string}]} with at most 100 entries, best first. Reasons: max 12 words, playful, tasteful, no explicit language.",
            JSON.stringify({ user: compact(me ?? {}), candidates: pool.map(x => compact(x.c)) }),
          )) as { matches?: { id: string; score: number; reason: string }[] };
          for (const m of out.matches ?? []) if (scored.has(m.id)) scored.set(m.id, { score: Math.max(0, Math.min(100, Math.round(m.score))), reason: String(m.reason ?? "").slice(0, 120) });
        } catch (e) {
          note = e instanceof Error ? e.message : "AI unavailable";
        }
      }
      const insert = [...scored.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 100 - rows.length)
        .map(([id, v]) => ({ user_id: context.userId, match_user_id: id, day: today, score: v.score, reason: v.reason }));
      if (insert.length) await sb.from("ai_matches").upsert(insert, { onConflict: "user_id,match_user_id,day", ignoreDuplicates: true });
      rows = [...rows, ...insert.map(r => ({ ...r, action: null }))];
    }
    const ids = rows.map(r => r.match_user_id);
    const { data: profiles } = ids.length ? await sb.from("profiles").select(COLS).in("id", ids) : { data: [] as any[] };
    const byId = new Map((profiles ?? []).map(p => [p.id, p]));
    return {
      note,
      matches: rows.filter(r => byId.has(r.match_user_id)).sort((a, b) => b.score - a.score).map(r => ({ ...r, profile: byId.get(r.match_user_id)! })),
    };
  });

export const actOnMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ matchUserId: z.string().uuid(), action: z.enum(["like", "pass"]) }).parse(d))
  .handler(async ({ context, data }) => {
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await context.supabase.from("ai_matches").update({ action: data.action }).eq("user_id", context.userId).eq("match_user_id", data.matchUserId).eq("day", today);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export type SearchFilters = { minAge: number | null; maxAge: number | null; ethnicities: string[]; bodyTypes: string[]; positions: string[]; tags: string[]; onlineOnly: boolean };

export const aiParseSearch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().min(1).max(300) }).parse(d))
  .handler(async ({ data }): Promise<SearchFilters & { error?: string }> => {
    const empty: SearchFilters = { minAge: null, maxAge: null, ethnicities: [], bodyTypes: [], positions: [], tags: [], onlineOnly: false };
    try {
      const out = (await (await import("./ai.server")).askAiJson(
        `Turn a gay dating search into filters. Allowed ethnicities: ${ETHNICITIES.join(", ")}. Body types: ${BODY_TYPES.join(", ")}. Positions: ${POSITIONS.join(", ")}. Return JSON {"minAge":number|null,"maxAge":number|null,"ethnicities":string[],"bodyTypes":string[],"positions":string[],"tags":string[],"onlineOnly":boolean}. tags = interests, kinks or fetishes mentioned, lowercase single words or short phrases, include close synonyms. Only use allowed values for the enumerated lists.`,
        data.query,
      )) as Partial<SearchFilters>;
      const pick = (v: unknown, allowed: string[]) => (Array.isArray(v) ? v.filter((x): x is string => allowed.includes(x)) : []);
      const num = (v: unknown) => (typeof v === "number" && v >= 18 && v <= 99 ? Math.round(v) : null);
      return {
        minAge: num(out.minAge), maxAge: num(out.maxAge),
        ethnicities: pick(out.ethnicities, ETHNICITIES), bodyTypes: pick(out.bodyTypes, BODY_TYPES), positions: pick(out.positions, POSITIONS),
        tags: Array.isArray(out.tags) ? out.tags.filter(t => typeof t === "string").map(t => t.toLowerCase().slice(0, 30)).slice(0, 10) : [],
        onlineOnly: Boolean(out.onlineOnly),
      };
    } catch (e) {
      return { ...empty, tags: data.query.toLowerCase().split(/[,\s]+/).filter(Boolean).slice(0, 6), error: e instanceof Error ? e.message : "AI unavailable" };
    }
  });
