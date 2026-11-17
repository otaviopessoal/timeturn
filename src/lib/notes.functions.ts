import { aiTarget } from "./ai.server";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  apiKey: z.string().max(400).optional(),
  text: z.string().min(1).max(20000),
  lang: z.enum(["en", "pt"]).default("pt"),
});

/** On-demand only: fixes spelling, grammar and formatting of a note. */
export const polishNote = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const ai = aiTarget(data.apiKey);

    const instructions =
      data.lang === "pt"
        ? "Você revisa anotações. Corrija ortografia, acentuação, pontuação e gramática, e organize em parágrafos ou listas quando ajudar a leitura. Mantenha o sentido, o tom e o idioma original. Não adicione conteúdo novo. Responda apenas com o texto revisado."
        : "You polish notes. Fix spelling, punctuation and grammar, and organize into paragraphs or lists when it helps readability. Keep the meaning, tone and original language. Do not add new content. Reply with the revised text only.";

    const res = await fetch(`${ai.base}/responses`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...ai.headers },
      body: JSON.stringify({
        model: ai.model,
        instructions,
        input: [{ role: "user", content: [{ type: "input_text", text: data.text }] }],
        stream: true,
        reasoning: ai.reasoning,
        store: false,
      }),
    });

    if (!res.ok || !res.body) {
      if (res.status === 429) throw new Error("rate_limited");
      if (res.status === 402) throw new Error("no_credits");
      throw new Error(`ai_error_${res.status}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let text = "";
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
          const ev = JSON.parse(payload) as { type?: string; delta?: string; response?: { output_text?: string } };
          if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") text += ev.delta;
          if (ev.type === "response.completed" && !text && ev.response?.output_text) text = ev.response.output_text;
        } catch {
          /* partial frame */
        }
      }
    }
    return { text: text.trim() };
  });
