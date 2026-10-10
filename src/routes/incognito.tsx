import { createFileRoute } from "@tanstack/react-router";
import { VenetianMask } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SubPage, Toggle, useRequireUser } from "@/components/Page";
import { useMyProfile } from "@/hooks/use-my-profile";

export const Route = createFileRoute("/incognito")({
  head: () => ({ meta: [{ title: "Incognito — CRUISE" }, { name: "description", content: "Hide from the grid while you browse." }, { property: "og:title", content: "Incognito — CRUISE" }, { property: "og:description", content: "Hide from the grid while you browse." }] }),
  component: Incognito,
});

function Incognito() {
  const { user } = useRequireUser();
  const { profile, update } = useMyProfile(user?.id);
  const on = !!profile?.incognito;
  return (
    <SubPage title="Incognito" back="/settings">
      <div className="grid place-items-center py-6">
        <div className="relative">
          <Avatar src={profile?.avatar_url} name={profile?.name ?? "Me"} hue={profile?.hue ?? 290} size={120} className={on ? "opacity-40 blur-[2px]" : ""} />
          {on && <VenetianMask size={64} className="absolute inset-0 m-auto text-foreground" />}
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">{on ? "You're hidden. Only guys you both follow can see you." : "You're visible on the grid to everyone nearby."}</p>
      </div>
      <div className="flex items-center justify-between rounded-lg bg-card p-4 ring-1 ring-border">
        <span className="font-medium">Incognito mode</span>
        <Toggle label="Incognito" checked={on} onChange={(v) => update({ incognito: v })} />
      </div>
    </SubPage>
  );
}
