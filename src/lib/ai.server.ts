// Server-only helper: streams a Responses call through the Lovable AI Gateway and returns the final text.
export class AiGatewayError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function askAiJson(system: string, user: string): Promise<unknown> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new AiGatewayError(401, "AI is not configured.");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      instructions: system,
      input: user,
      stream: true,
      store: false,
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
      text: { format: { type: "json_object" } },
    }),
  });
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    const msg = res.status === 429 ? "AI is busy, try again shortly." : res.status === 402 ? "AI credits have run out." : `AI request failed (${res.status}).`;
    console.error("AI gateway error", res.status, body.slice(0, 300));
    throw new AiGatewayError(res.status, msg);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "", text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      try {
        const ev = JSON.parse(data);
        if (ev.type === "response.output_text.delta") text += ev.delta ?? "";
        if (ev.type === "response.failed" || ev.type === "error") throw new AiGatewayError(500, "AI request failed.");
      } catch (e) { if (e instanceof AiGatewayError) throw e; }
    }
  }
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new AiGatewayError(500, "AI returned no result.");
  return JSON.parse(m[0]);
}
