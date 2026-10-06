import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { SubPage, useRequireUser } from "@/components/Page";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/create")({
  head: () => ({ meta: [{ title: "New post — CRUISE" }, { name: "description", content: "Share a photo or story on CRUISE." }, { property: "og:title", content: "New post — CRUISE" }, { property: "og:description", content: "Share a photo or story on CRUISE." }] }),
  component: CreatePost,
});

function CreatePost() {
  const { user } = useRequireUser();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [kind, setKind] = useState<"feed" | "story">("feed");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!user || (!file && !caption.trim())) return setErr("Add a photo or caption.");
    setBusy(true); setErr("");
    let image_url: string | null = null;
    if (file) {
      const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.]/g, "")}`;
      const { error } = await supabase.storage.from("posts").upload(path, file);
      if (error) { setBusy(false); return setErr(error.message); }
      image_url = supabase.storage.from("posts").getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from("posts").insert({
      author_id: user.id, kind, caption: caption.trim(), image_url,
      expires_at: kind === "story" ? new Date(Date.now() + 864e5).toISOString() : null,
    });
    setBusy(false);
    if (error) return setErr(error.message);
    navigate({ to: "/feed" });
  };

  return (
    <SubPage title="New post" back="/feed">
      <div className="flex gap-2">
        {(["feed", "story"] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-full px-4 py-2 text-sm capitalize ${kind === k ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{k === "story" ? "Story (24h)" : "Feed"}</button>
        ))}
      </div>
      <label className="mt-4 grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-border bg-card">
        {file ? <img src={URL.createObjectURL(file)} alt="Preview" className="h-full w-full object-cover" />
          : <span className="flex flex-col items-center gap-2 text-muted-foreground"><ImagePlus size={32} /> Choose a photo</span>}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Say something…" rows={3} className="mt-4 w-full rounded-md border border-border bg-card p-3 text-sm outline-none" />
      {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      <button onClick={submit} disabled={busy} className="bg-primary-gradient mt-4 w-full rounded-full py-3.5 font-medium text-primary-foreground disabled:opacity-60">{busy ? "Posting…" : "Share"}</button>
    </SubPage>
  );
}
