import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { aiTarget, readSse, streamResponseText } from "./ai.server";

/** Transcribes a short voice recording (base64) into text. */
export const transcribeAudio = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ apiKey: z.string().max(400).optional(), audio: z.string().min(10).max(14_000_000), mime: z.string(), lang: z.enum(["en", "pt"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const ai = aiTarget(data.apiKey);
    const bytes = Uint8Array.from(atob(data.audio), (c) => c.charCodeAt(0));
    const type = data.mime.startsWith("audio/") ? data.mime.split(";")[0]! : "audio/webm";
    const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
    const form = new FormData();
    form.append("model", ai.sttModel);
    form.append("file", new File([bytes], `voice.${ext}`, { type }));
    form.append("response_format", "json");
    form.append("stream", "true");
    form.append("language", ai.own ? data.lang : data.lang === "pt" ? "pt-BR" : "en");
    const res = await fetch(`${ai.base}/audio/transcriptions`, {
      method: "POST",
      headers: ai.headers,
      body: form,
    });
    if (!res.ok || !res.body) {
      if (res.status === 429) throw new Error("rate_limited");
      if (res.status === 402) throw new Error("no_credits");
      throw new Error(`stt_error_${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
    }
    const text = await readSse(res.body, (ev, acc) => {
      if (ev.type === "transcript.text.delta" && typeof ev.delta === "string") return acc + ev.delta;
      if (ev.type === "transcript.text.done" && typeof ev.text === "string") return ev.text;
      return acc;
    });
    return { text };
  });

const TaskItem = z.object({
  title: z.string(),
  priority: z.enum(["low", "medium", "high"]),
  estimateMin: z.number().nullable(),
  deadline: z.string().nullable(),
  goal: z.string(),
});
const HabitItem = z.object({ name: z.string(), icon: z.string(), frequency: z.number(), goal: z.string() });

export type AiTask = z.infer<typeof TaskItem>;
export type AiHabit = z.infer<typeof HabitItem>;

/** On-demand: turns free text (typed or spoken) into tasks. */
export const organizeTasks = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ apiKey: z.string().max(400).optional(), text: z.string().min(1).max(6000), lang: z.enum(["en", "pt"]), now: z.string() }).parse(d),
  )
  .handler(async ({ data }) => {
    const out = await streamResponseText({
      apiKey: data.apiKey,
      instructions:
        (data.lang === "pt"
          ? "Transforme o que o usuário disse em tarefas claras e curtas, em português. "
          : "Turn what the user said into short, clear tasks. ") +
        "priority low|medium|high. estimateMin = estimated minutes or null. deadline = ISO local datetime (YYYY-MM-DDTHH:MM) if a due date/time was mentioned, else null. goal = short note or empty string. Don't invent tasks.",
      text: `Now: ${data.now}\n\n${data.text}`,
      schema: {
        name: "tasks",
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["items"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["title", "priority", "estimateMin", "deadline", "goal"],
                properties: {
                  title: { type: "string" },
                  priority: { type: "string", enum: ["low", "medium", "high"] },
                  estimateMin: { type: ["number", "null"] },
                  deadline: { type: ["string", "null"] },
                  goal: { type: "string" },
                },
              },
            },
          },
        },
      },
    });
    const p = z.object({ items: z.array(TaskItem) }).safeParse(JSON.parse(out || "{}"));
    return { items: p.success ? p.data.items : [] };
  });

/** On-demand: turns free text into habits. */
export const organizeHabits = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ apiKey: z.string().max(400).optional(), text: z.string().min(1).max(6000), lang: z.enum(["en", "pt"]) }).parse(d))
  .handler(async ({ data }) => {
    const out = await streamResponseText({
      apiKey: data.apiKey,
      instructions:
        (data.lang === "pt" ? "Transforme o que o usuário disse em hábitos, nomes curtos em português. " : "Turn what the user said into habits with short names. ") +
        "icon = one emoji. frequency = times per week (1-7). goal = short goal or empty string. Don't invent habits.",
      text: data.text,
      schema: {
        name: "habits",
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["items"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["name", "icon", "frequency", "goal"],
                properties: {
                  name: { type: "string" },
                  icon: { type: "string" },
                  frequency: { type: "number" },
                  goal: { type: "string" },
                },
              },
            },
          },
        },
      },
    });
    const p = z.object({ items: z.array(HabitItem) }).safeParse(JSON.parse(out || "{}"));
    return { items: p.success ? p.data.items : [] };
  });

const SomedaySchema = z.object({ title: z.string(), description: z.string() });

/** On-demand: turns free text (typed or spoken) into "want to do" items. */
export const organizeSomeday = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ apiKey: z.string().max(400).optional(), text: z.string().min(1).max(6000), lang: z.enum(["en", "pt"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    const out = await streamResponseText({
      apiKey: data.apiKey,
      instructions:
        (data.lang === "pt"
          ? "Transforme o que o usuário disse em uma lista de coisas que ele quer fazer ou lembrar, em português. "
          : "Turn what the user said into a list of things they want to do or remember. ") +
        "title = short and clear. description = one short sentence of context, or empty string. No dates unless mentioned. Don't invent items.",
      text: data.text,
      schema: {
        name: "someday",
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["items"],
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["title", "description"],
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
          },
        },
      },
    });
    const p = z.object({ items: z.array(SomedaySchema) }).safeParse(JSON.parse(out || "{}"));
    return { items: p.success ? p.data.items : [] };
  });
