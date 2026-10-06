import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** Desktop (signed out) asks for a fresh 5-minute QR token. */
export const createQrToken = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
  const { error } = await supabaseAdmin.from("qr_sessions").insert({ token });
  if (error) throw new Error("Could not create QR code");
  return { token };
});

/** Desktop polls; once a phone has claimed the token, returns a one-time sign-in hash. */
export const redeemQrToken = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: z.string().min(32).max(80) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("qr_sessions").select("*").eq("token", data.token).maybeSingle();
    if (!row || new Date(row.expires_at) < new Date()) return { status: "expired" as const };
    if (!row.claimed || !row.user_id) return { status: "waiting" as const };
    const { data: u } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
    if (!u.user?.email) return { status: "expired" as const };
    const { data: link, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: u.user.email });
    await supabaseAdmin.from("qr_sessions").delete().eq("token", data.token);
    if (error || !link.properties?.hashed_token) return { status: "expired" as const };
    return { status: "ok" as const, tokenHash: link.properties.hashed_token };
  });
