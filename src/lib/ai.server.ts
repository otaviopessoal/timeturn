/** Streams a Responses call and returns the final text. Server-only. */
export async function streamResponseText(opts: {
  instructions: string;
  text: string;
  schema?: { name: string; schema: unknown };
}): Promise<string> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI is not configured");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      instructions: opts.instructions,
      input: [{ role: "user", content: [{ type: "input_text", text: opts.text }] }],
      stream: true,
      reasoning: { effort: "low", summary: "auto" },
      store: false,
      ...(opts.schema
        ? { text: { format: { type: "json_schema", name: opts.schema.name, strict: true, schema: opts.schema.schema } } }
        : {}),
    }),
  });
  if (!res.ok || !res.body) {
    if (res.status === 429) throw new Error("rate_limited");
    if (res.status === 402) throw new Error("no_credits");
    throw new Error(`ai_error_${res.status}`);
  }
  return readSse(res.body, (ev, acc) => {
    if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") return acc + ev.delta;
    if (ev.type === "response.completed" && !acc && ev.response?.output_text) return ev.response.output_text;
    return acc;
  });
}

type Ev = { type?: string; delta?: string; text?: string; response?: { output_text?: string } };

export async function readSse(body: ReadableStream<Uint8Array>, step: (ev: Ev, acc: string) => string) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let acc = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        acc = step(JSON.parse(payload) as Ev, acc);
      } catch {
        /* partial frame */
      }
    }
  }
  return acc.trim();
}
