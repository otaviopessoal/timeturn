import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const Input = z.object({
  text: z.string().min(1).max(4000),
  lang: z.enum(["en", "pt"]).default("en"),
  date: z.string().min(1),
});

const Activity = z.object({
  title: z.string(),
  start: z.string(),
  end: z.string().nullable(),
  category: z.enum(["work", "study", "health", "personal", "rest", "other"]),
  priority: z.enum(["low", "medium", "high"]),
  note: z.string(),
});

export type PlannedActivity = z.infer<typeof Activity>;

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["activities"],
  properties: {
    activities: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "start", "end", "category", "priority", "note"],
        properties: {
          title: { type: "string" },
          start: { type: "string", description: "HH:MM 24h" },
          end: { type: ["string", "null"], description: "HH:MM 24h or null" },
          category: { type: "string", enum: ["work", "study", "health", "personal", "rest", "other"] },
          priority: { type: "string", enum: ["low", "medium", "high"] },
          note: { type: "string" },
        },
      },
    },
  },
} as const;

/** On-demand only: turns a free-form description of the day into routine blocks. */
export const organizeRoutine = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured");

    const instructions =
      data.lang === "pt"
        ? "Você organiza rotinas diárias. Converta a descrição do usuário em blocos de rotina realistas e em ordem cronológica, em JSON. Use os horários citados; quando faltar horário, estime algo razoável. Títulos curtos em português. Não invente muitas atividades além do que foi dito."
        : "You organize daily routines. Turn the user's description into realistic, chronologically ordered routine blocks as JSON. Respect any times given; estimate reasonable ones when missing. Keep titles short. Don't invent many extra activities.";

    const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": key,
        "X-Lovable-AIG-SDK": "fetch",
      },
      body: JSON.stringify({
        model: "openai/gpt-6-astra",
        instructions,
        input: [
          {
            role: "user",
            content: [{ type: "input_text", text: `Date: ${data.date}\n\n${data.text}` }],
          },
        ],
        stream: true,
        reasoning: { effort: "low", summary: "auto" },
        store: false,
        text: {
          format: { type: "json_schema", name: "routine_plan", strict: true, schema },
        },
      }),
    });

    if (!res.ok || !res.body) {
      const body = await res.text().catch(() => "");
      if (res.status === 429) throw new Error("rate_limited");
      if (res.status === 402) throw new Error("no_credits");
      throw new Error(`ai_error_${res.status}: ${body.slice(0, 200)}`);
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
          const ev = JSON.parse(payload) as {
            type?: string;
            delta?: string;
            response?: { output_text?: string };
          };
          if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") text += ev.delta;
          if (ev.type === "response.completed" && !text && ev.response?.output_text) {
            text = ev.response.output_text;
          }
        } catch {
          /* ignore partial frames */
        }
      }
    }

    if (!text.trim()) return { activities: [] as PlannedActivity[] };
    const parsed = z.object({ activities: z.array(Activity) }).safeParse(JSON.parse(text));
    if (!parsed.success) return { activities: [] as PlannedActivity[] };
    return parsed.data;
  });
