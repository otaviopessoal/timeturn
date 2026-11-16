import { createFileRoute } from "@tanstack/react-router";

type Due = { id: string; level: string; title: string; body: string };

function localParts(tz: string, now: Date) {
  let f: Intl.DateTimeFormat;
  try {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  } catch {
    f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  }
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p["year"]}-${p["month"]}-${p["day"]}`, min: Number(p["hour"]) * 60 + Number(p["minute"]), dom: Number(p["day"]) };
}
const toMin = (hm: string) => {
  const [h = 0, m = 0] = String(hm || "0:0").split(":").map(Number);
  return h * 60 + m;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeDue(st: any, tz: string, now: Date): Due[] {
  const s = st?.settings ?? {};
  const pt = s.language === "pt";
  const { day, min, dom } = localParts(tz, now);
  const inWin = (t: number) => min >= t && min - t < 3;
  const due: Due[] = [];
  if (s.notifyReminders !== false) {
    const r = (st.routines ?? []).find((x: any) => x.date === day);
    for (const a of r?.activities ?? []) {
      if (a.done || !inWin(toMin(a.start))) continue;
      due.push({ id: `r:${day}:${a.id}`, level: a.priority ?? "medium", title: pt ? `Agora: ${a.title}` : `Now: ${a.title}`, body: a.note || (pt ? `Começa às ${a.start}` : `Starts at ${a.start}`) });
    }
    for (const e of st.events ?? []) {
      if (e.date !== day || !inWin(toMin(e.start) - 10)) continue;
      due.push({ id: `e:${e.id}:${e.date}:${e.start}`, level: e.priority ?? "medium", title: pt ? `Em 10 min: ${e.title}` : `In 10 min: ${e.title}`, body: e.description || e.start });
    }
    for (const t of st.tasks ?? []) {
      if (t.done || !t.deadlineAt) continue;
      const left = (t.deadlineAt - now.getTime()) / 60000;
      const lead = t.priority === "high" ? 60 : 30;
      if (left > lead || left < lead - 3) continue;
      due.push({ id: `t:${t.id}:${t.deadlineAt}`, level: t.priority ?? "medium", title: pt ? `Prazo chegando: ${t.title}` : `Deadline soon: ${t.title}`, body: pt ? `Faltam ${lead} minutos` : `${lead} minutes left` });
    }
  }
  if (s.notifyCheckins !== false) {
    if (inWin(13 * 60)) {
      const n = (st.habits ?? []).filter((h: any) => !h.log?.[day]).length;
      if (n) due.push({ id: `c:habits:${day}`, level: "checkin", title: pt ? "Como estão as metas?" : "How are your goals going?", body: pt ? `${n} hábito(s) ainda pendentes hoje.` : `${n} habit(s) still open today.` });
    }
    if (inWin(18 * 60)) {
      const open = (st.someday ?? []).filter((i: any) => !i.done);
      if (open.length) due.push({ id: `c:someday:${day}`, level: "checkin", title: pt ? "Lembrete da sua lista" : "From your list", body: open[dom % open.length].title });
    }
    if (inWin(21 * 60 + 30)) {
      const r = (st.routines ?? []).find((x: any) => x.date === day);
      if (r?.activities?.length && !String(r.reflection ?? "").trim()) {
        const d = r.activities.filter((a: any) => a.done).length;
        due.push({ id: `c:reflect:${day}`, level: "checkin", title: pt ? "Como foi o seu dia?" : "How did today go?", body: pt ? `Você concluiu ${d} de ${r.activities.length}.` : `You finished ${d} of ${r.activities.length}.` });
      }
    }
  }
  return due;
}

// Free mode: the every-minute server check is switched off.
// Turning this back on keeps the database awake 24/7 and spends Cloud credits.
const PUSH_TICK_ENABLED: boolean = false;

export const Route = createFileRoute("/api/public/push-tick")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Answer without touching the database so it can stay asleep.
        if (!PUSH_TICK_ENABLED) return Response.json({ sent: 0, disabled: true });
        const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
        if (!token) return new Response("Unauthorized", { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: tok } = await supabaseAdmin.from("push_cron_token").select("token").eq("id", 1).single();
        if (!tok || tok.token !== token) return new Response("Unauthorized", { status: 401 });

        const jwk = JSON.parse(process.env["VAPID_PRIVATE_JWK"] ?? "{}");
        const { buildPushHTTPRequest } = await import("@pushforge/builder");
        const { data: subs } = await supabaseAdmin.from("push_subscriptions").select("*");
        if (!subs?.length) return Response.json({ sent: 0 });
        const userIds = [...new Set(subs.map((s) => s.user_id))];
        const { data: states } = await supabaseAdmin.from("user_state").select("user_id,data").in("user_id", userIds);
        const now = new Date();
        let sent = 0;
        for (const uid of userIds) {
          const st = states?.find((x) => x.user_id === uid)?.data;
          if (!st) continue;
          const mine = subs.filter((s) => s.user_id === uid);
          const due = computeDue(st, mine[0]!.timezone, now);
          for (const d of due) {
            const key = `${uid}:${d.id}`;
            const { error } = await supabaseAdmin.from("push_sent").insert({ id: key });
            if (error) continue; // already sent
            for (const sub of mine) {
              try {
                const req = await buildPushHTTPRequest({
                  privateJWK: jwk,
                  subscription: { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                  message: {
                    payload: { title: d.title, body: d.body, tag: d.id, level: d.level },
                    adminContact: "mailto:hello@timeturn.app",
                    options: { urgency: d.level === "high" ? "high" : "normal", ttl: 600 },
                  },
                });
                const res = await fetch(req.endpoint, { method: "POST", headers: req.headers, body: req.body });
                if (res.status === 404 || res.status === 410) await supabaseAdmin.from("push_subscriptions").delete().eq("id", sub.id);
                else if (res.ok) sent++;
              } catch (e) {
                console.error("push failed", e);
              }
            }
          }
        }
        await supabaseAdmin.from("push_sent").delete().lt("created_at", new Date(Date.now() - 3 * 864e5).toISOString());
        return Response.json({ sent });
      },
    },
  },
});
