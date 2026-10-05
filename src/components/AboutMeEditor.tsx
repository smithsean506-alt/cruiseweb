import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ETHNICITIES, BODY_TYPES, POSITIONS } from "@/lib/ai.functions";

const split = (s: string) => [...new Set(s.split(",").map(x => x.trim().toLowerCase()).filter(Boolean))].slice(0, 20);

export function AboutMeEditor({ userId }: { userId: string }) {
  const [age, setAge] = useState("");
  const [ethnicity, setEthnicity] = useState("");
  const [body, setBody] = useState("");
  const [position, setPosition] = useState("");
  const [interests, setInterests] = useState("");
  const [kinks, setKinks] = useState("");
  const [looking, setLooking] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.from("profiles").select("age,ethnicity,body_type,position,interests,kinks,looking_for").eq("id", userId).maybeSingle().then(({ data }) => {
      if (!data) return;
      setAge(data.age ? String(data.age) : ""); setEthnicity(data.ethnicity ?? ""); setBody(data.body_type ?? ""); setPosition(data.position ?? "");
      setInterests((data.interests ?? []).join(", ")); setKinks((data.kinks ?? []).join(", ")); setLooking((data.looking_for ?? []).join(", "));
    });
  }, [userId]);

  const save = async () => {
    const a = age ? Number(age) : null;
    if (a !== null && (a < 18 || a > 99)) return setMsg("Age must be 18–99.");
    const { error } = await supabase.from("profiles").update({ age: a, ethnicity: ethnicity || null, body_type: body || null, position: position || null, interests: split(interests), kinks: split(kinks), looking_for: split(looking) }).eq("id", userId);
    setMsg(error ? error.message : "Saved — your AI matches will use this tomorrow, or tap refresh on Matches.");
  };
  const sel = (label: string, v: string, set: (s: string) => void, opts: string[]) => <label className="flex flex-col gap-1 text-xs text-muted-foreground">{label}<select value={v} onChange={e => set(e.target.value)} className="h-10 rounded-md border border-border bg-background px-2 text-sm text-foreground"><option value="">Not shown</option>{opts.map(o => <option key={o}>{o}</option>)}</select></label>;
  const txt = (label: string, v: string, set: (s: string) => void, ph: string) => <label className="flex flex-col gap-1 text-xs text-muted-foreground">{label}<input value={v} onChange={e => set(e.target.value)} placeholder={ph} className="h-10 rounded-md border border-border bg-background px-2 text-sm text-foreground"/></label>;

  return <section className="mx-5 mt-6 space-y-3 rounded-2xl bg-card p-4 ring-1 ring-border">
    <h3 className="text-xs uppercase tracking-[0.3em] text-muted-foreground">About me & what I'm into</h3>
    <div className="grid grid-cols-2 gap-3">
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">Age<input type="number" min={18} max={99} value={age} onChange={e => setAge(e.target.value)} className="h-10 rounded-md border border-border bg-background px-2 text-sm text-foreground"/></label>
      {sel("Ethnicity", ethnicity, setEthnicity, ETHNICITIES)}
      {sel("Body type", body, setBody, BODY_TYPES)}
      {sel("Position", position, setPosition, POSITIONS)}
    </div>
    {txt("Interests (comma separated)", interests, setInterests, "gym, hiking, techno")}
    {txt("Kinks & fetishes (comma separated)", kinks, setKinks, "leather, gear, pup")}
    {txt("Looking for", looking, setLooking, "dates, friends, right now")}
    <Button onClick={save} className="w-full">Save</Button>
    {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
  </section>;
}
