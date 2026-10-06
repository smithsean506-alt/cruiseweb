import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { SubPage, Toggle, useRequireUser } from "@/components/Page";
import { useMyProfile } from "@/hooks/use-my-profile";

export const Route = createFileRoute("/cruise-control")({
  head: () => ({ meta: [{ title: "Cruise Control — CRUISE" }, { name: "description", content: "Set when and where you show up." }, { property: "og:title", content: "Cruise Control — CRUISE" }, { property: "og:description", content: "Set when and where you show up." }] }),
  component: CruiseControl,
});

function CruiseControl() {
  const { user } = useRequireUser();
  const { profile, update } = useMyProfile(user?.id);
  const [msg, setMsg] = useState("");
  if (!profile) return <SubPage title="Cruise Control" back="/settings"><p className="text-muted-foreground">Loading…</p></SubPage>;
  const locate = () => navigator.geolocation?.getCurrentPosition(
    (p) => update({ lat: p.coords.latitude, lng: p.coords.longitude }).then(() => setMsg("Location updated.")),
    () => setMsg("Location permission denied."));
  return (
    <SubPage title="Cruise Control" back="/settings">
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg bg-card p-4 ring-1 ring-border">
          <div><p className="font-medium">Cruise Control</p><p className="text-xs text-muted-foreground">Only appear during your schedule & radius</p></div>
          <Toggle label="Cruise Control" checked={profile.cc_enabled} onChange={(v) => update({ cc_enabled: v })} />
        </div>
        <div className="flex items-center justify-between rounded-lg bg-card p-4 ring-1 ring-border">
          <div><p className="font-medium">Show me as online</p></div>
          <Toggle label="Online" checked={profile.online} onChange={(v) => update({ online: v, last_seen: new Date().toISOString() })} />
        </div>
        <div className="rounded-lg bg-card p-4 ring-1 ring-border">
          <p className="font-medium">Schedule</p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <label>From<input type="time" value={profile.cc_start?.slice(0, 5) ?? ""} onChange={(e) => update({ cc_start: e.target.value || null })} className="mt-1 h-10 w-full rounded-md border border-border bg-background px-2" /></label>
            <label>To<input type="time" value={profile.cc_end?.slice(0, 5) ?? ""} onChange={(e) => update({ cc_end: e.target.value || null })} className="mt-1 h-10 w-full rounded-md border border-border bg-background px-2" /></label>
          </div>
        </div>
        <div className="rounded-lg bg-card p-4 ring-1 ring-border">
          <p className="font-medium">Radius: {(profile.cc_radius_m / 1000).toFixed(1)} km</p>
          <input type="range" min={500} max={50000} step={500} value={profile.cc_radius_m} onChange={(e) => update({ cc_radius_m: Number(e.target.value) })} className="mt-3 w-full accent-[var(--color-primary)]" aria-label="Radius" />
          <button onClick={locate} className="mt-3 rounded-full bg-secondary px-4 py-2 text-sm">Use my current location</button>
          {msg && <p className="mt-2 text-xs text-muted-foreground">{msg}</p>}
        </div>
      </div>
    </SubPage>
  );
}
