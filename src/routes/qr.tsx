import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SubPage } from "@/components/Page";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { claimQrToken, createQrToken, redeemQrToken } from "@/lib/qr.functions";

export const Route = createFileRoute("/qr")({
  validateSearch: (s) => z.object({ claim: z.string().optional() }).parse(s),
  head: () => ({ meta: [{ title: "QR login — CRUISE" }, { name: "description", content: "Sign in on desktop by scanning a code with your phone." }, { property: "og:title", content: "QR login — CRUISE" }, { property: "og:description", content: "Sign in on desktop by scanning a code with your phone." }] }),
  component: QrPage,
});

function QrPage() {
  const { claim } = Route.useSearch();
  const { user, loading } = useSession();
  const navigate = useNavigate();
  const create = useServerFn(createQrToken);
  const redeem = useServerFn(redeemQrToken);
  const claimQr = useServerFn(claimQrToken);
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [left, setLeft] = useState(300);

  // Phone side: approve the desktop
  const approve = async () => {
    if (!user || !claim) return;
    const result = await claimQr({ data: { token: claim } });
    setStatus(result.ok ? "Approved! Your desktop is signing in." : "That code expired or was already used. Generate a new one.");
  };

  // Desktop side: generate + poll
  useEffect(() => {
    if (claim || loading || user) return;
    create().then((r) => { setToken(r.token); setLeft(300); });
  }, [claim, loading, user, create]);
  useEffect(() => {
    if (!token) return;
    const t = setInterval(async () => {
      setLeft((n) => n - 2);
      const r = await redeem({ data: { token } });
      if (r.status === "ok") {
        clearInterval(t);
        const { error } = await supabase.auth.verifyOtp({ token_hash: r.tokenHash, type: "magiclink" });
        if (!error) navigate({ to: "/grid" });
      } else if (r.status === "expired") { clearInterval(t); setToken(null); setStatus("Code expired."); }
    }, 2000);
    return () => clearInterval(t);
  }, [token, redeem, navigate]);

  if (claim) return (
    <SubPage title="Approve login" back="/profile">
      {!user ? <p>Sign in on this phone first, then scan again.</p> : <>
        <p className="text-sm text-muted-foreground">Sign in as <b>{user.email}</b> on the other device?</p>
        <button onClick={approve} className="bg-primary-gradient mt-4 w-full rounded-full py-3.5 font-medium text-primary-foreground">Approve</button>
      </>}
      {status && <p className="mt-4 text-sm">{status}</p>}
    </SubPage>
  );

  if (user) return (
    <SubPage title="QR login" back="/profile">
      <p className="text-sm text-muted-foreground">Open CRUISE on your computer at the QR login page, then scan the code shown there with this phone's camera. You'll be asked to approve.</p>
      <p className="mt-4 rounded-md bg-card p-3 font-mono text-sm">{typeof window !== "undefined" ? `${window.location.origin}/qr` : "/qr"}</p>
    </SubPage>
  );

  const url = token && typeof window !== "undefined" ? `${window.location.origin}/qr?claim=${token}` : "";
  return (
    <SubPage title="QR login" back="/login">
      <p className="text-sm text-muted-foreground">Scan with your phone where you're already signed in to CRUISE.</p>
      <div className="mt-5 grid place-items-center rounded-lg bg-foreground p-5">
        {url ? <img src={`https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(url)}`} alt="Login QR code" width={260} height={260} />
          : <button onClick={() => create().then((r) => { setToken(r.token); setLeft(300); setStatus(""); })} className="rounded-full bg-primary px-5 py-3 text-primary-foreground">New code</button>}
      </div>
      {token && <p className="mt-3 text-center text-sm text-muted-foreground">Expires in {Math.max(0, Math.floor(left / 60))}:{String(Math.max(0, left % 60)).padStart(2, "0")}</p>}
      {status && <p className="mt-3 text-center text-sm">{status}</p>}
    </SubPage>
  );
}
