import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { SubPage, useRequireUser } from "@/components/Page";
import { useMyProfile } from "@/hooks/use-my-profile";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/edit-profile")({
  head: () => ({ meta: [{ title: "Edit profile — CRUISE" }, { name: "description", content: "Update your photo, bio and interests." }, { property: "og:title", content: "Edit profile — CRUISE" }, { property: "og:description", content: "Update your photo, bio and interests." }] }),
  component: EditProfile,
});

function EditProfile() {
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const { profile, update } = useMyProfile(user?.id);
  const [name, setName] = useState(""); const [bio, setBio] = useState(""); const [vibe, setVibe] = useState("");
  const [interests, setInterests] = useState<string[]>([]); const [tag, setTag] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  useEffect(() => { if (profile) { setName(profile.name); setBio(profile.bio ?? ""); setVibe(profile.vibe ?? ""); setInterests(profile.interests); } }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = async (f: File) => {
    if (!user) return;
    const path = `${user.id}/${Date.now()}-${f.name.replace(/[^\w.]/g, "")}`;
    const { error } = await supabase.storage.from("avatars").upload(path, f, { upsert: true });
    if (error) return setMsg(error.message);
    await update({ avatar_url: supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl });
  };
  const save = async () => {
    setBusy(true);
    const err = await update({ name: name.trim() || "Cruiser", bio, vibe, interests });
    setBusy(false);
    if (err) setMsg(err); else navigate({ to: "/profile" });
  };
  const input = "mt-1 h-11 w-full rounded-md border border-border bg-card px-3 text-sm outline-none";
  return (
    <SubPage title="Edit profile">
      <label className="flex cursor-pointer items-center gap-4">
        {profile?.avatar_url ? <img src={profile.avatar_url} alt="Your photo" className="h-20 w-20 rounded-full object-cover" /> : <Avatar name={name || "Me"} hue={profile?.hue ?? 290} size={80} />}
        <span className="text-sm text-primary">Change photo</span>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      <label className="mt-5 block text-sm">Name<input value={name} onChange={(e) => setName(e.target.value)} className={input} /></label>
      <label className="mt-4 block text-sm">Vibe<input value={vibe} onChange={(e) => setVibe(e.target.value)} placeholder="e.g. Coffee then see" className={input} /></label>
      <label className="mt-4 block text-sm">Bio<textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} className="mt-1 w-full rounded-md border border-border bg-card p-3 text-sm outline-none" /></label>
      <p className="mt-4 text-sm">Interests</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {interests.map((t) => <button key={t} onClick={() => setInterests(interests.filter((x) => x !== t))} className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-sm text-primary-foreground">{t}<X size={12} /></button>)}
        <input value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && tag.trim()) { e.preventDefault(); setInterests([...new Set([...interests, tag.trim().toLowerCase()])]); setTag(""); } }} placeholder="Add, press Enter" className="h-8 rounded-full border border-border bg-card px-3 text-sm" />
      </div>
      {msg && <p className="mt-3 text-sm text-destructive">{msg}</p>}
      <button onClick={save} disabled={busy} className="bg-primary-gradient mt-6 w-full rounded-full py-3.5 font-medium text-primary-foreground disabled:opacity-60">{busy ? "Saving…" : "Save"}</button>
    </SubPage>
  );
}
