import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { getState, useStore } from "@/lib/store";
import { alreadyFired, markFired, playUrgency, showSystemNotification, speak } from "@/lib/notify";
import type { Priority } from "@/lib/types";

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (hm: string) => {
  const [h = 0, m = 0] = hm.split(":").map(Number);
  return h * 60 + m;
};

type Reminder = { id: string; level: Priority | "checkin"; title: string; body: string; say: string };

/** Gentle daily check-ins at fixed hours — at most one each per day. */
const CHECKINS = [
  { id: "habits", at: 13 * 60 },
  { id: "someday", at: 18 * 60 },
  { id: "reflect", at: 21 * 60 + 30 },
] as const;

export function ReminderEngine() {
  const settings = useStore((s) => s.settings);
  const ref = useRef(settings);
  ref.current = settings;

  useEffect(() => {
    const tick = () => {
      const s = ref.current;
      if (!s.notifyReminders && !s.notifyCheckins) return;
      const st = getState();
      const pt = s.language === "pt";
      const now = new Date();
      const today = dayKey(now);
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const due: Reminder[] = [];
      // Only fire within a 3-minute window so opening the app late doesn't spam old alerts.
      const inWindow = (target: number) => nowMin >= target && nowMin - target < 15;

      if (s.notifyReminders) {
        const routine = st.routines.find((r) => r.date === today);
        for (const a of routine?.activities ?? []) {
          if (a.done || !inWindow(toMin(a.start))) continue;
          due.push({
            id: `r:${today}:${a.id}`,
            level: a.priority,
            title: pt ? `Agora: ${a.title}` : `Now: ${a.title}`,
            body: a.note || (pt ? `Começa às ${a.start}` : `Starts at ${a.start}`),
            say: pt ? `Hora de começar: ${a.title}` : `Time to start: ${a.title}`,
          });
        }
        for (const e of st.events) {
          if (e.date !== today || !inWindow(toMin(e.start) - 10)) continue;
          due.push({
            id: `e:${e.id}:${e.date}:${e.start}`,
            level: e.priority ?? "medium",
            title: pt ? `Em 10 min: ${e.title}` : `In 10 min: ${e.title}`,
            body: e.description || e.start,
            say: pt ? `Daqui a dez minutos: ${e.title}` : `In ten minutes: ${e.title}`,
          });
        }
        for (const t of st.tasks) {
          if (t.done || !t.deadlineAt) continue;
          const left = (t.deadlineAt - now.getTime()) / 60000;
          const lead = t.priority === "high" ? 60 : 30;
          if (left > lead || left < lead - 15) continue;
          due.push({
            id: `t:${t.id}:${t.deadlineAt}`,
            level: t.priority,
            title: pt ? `Prazo chegando: ${t.title}` : `Deadline soon: ${t.title}`,
            body: pt ? `Faltam ${lead} minutos` : `${lead} minutes left`,
            say: pt ? `Faltam ${lead} minutos para ${t.title}` : `${lead} minutes left for ${t.title}`,
          });
        }
      }

      if (s.notifyCheckins) {
        for (const c of CHECKINS) {
          if (!inWindow(c.at)) continue;
          if (c.id === "habits") {
            const pending = st.habits.filter((h) => !h.log[today]).length;
            if (!pending) continue;
            due.push({
              id: `c:habits:${today}`,
              level: "checkin",
              title: pt ? "Como estão as metas?" : "How are your goals going?",
              body: pt ? `${pending} hábito(s) ainda pendentes hoje.` : `${pending} habit(s) still open today.`,
              say: pt ? "Passando para lembrar dos seus hábitos de hoje." : "A quick nudge about today's habits.",
            });
          } else if (c.id === "someday") {
            const open = st.someday.filter((i) => !i.done);
            if (!open.length) continue;
            const pick = open[now.getDate() % open.length]!;
            due.push({
              id: `c:someday:${today}`,
              level: "checkin",
              title: pt ? "Lembrete da sua lista" : "From your list",
              body: pick.title,
              say: pt ? `Não esqueça: ${pick.title}` : `Don't forget: ${pick.title}`,
            });
          } else {
            const r = st.routines.find((x) => x.date === today);
            if (!r?.activities.length || r.reflection.trim()) continue;
            const done = r.activities.filter((a) => a.done).length;
            due.push({
              id: `c:reflect:${today}`,
              level: "checkin",
              title: pt ? "Como foi o seu dia?" : "How did today go?",
              body: pt
                ? `Você concluiu ${done} de ${r.activities.length}. Que tal uma reflexão rápida?`
                : `You finished ${done} of ${r.activities.length}. Fancy a quick reflection?`,
              say: pt ? "Como foi o seu dia?" : "How did today go?",
            });
          }
        }
      }

      // One sound per tick, using the most urgent reminder.
      const fresh = due.filter((d) => !alreadyFired(d.id));
      if (!fresh.length) return;
      const rank = { high: 3, medium: 2, low: 1, checkin: 0 } as const;
      fresh.sort((a, b) => rank[b.level] - rank[a.level]);
      const top = fresh[0]!;
      if (s.soundsEnabled) playUrgency(top.level, s.volume);
      if (s.notifySpeak) setTimeout(() => speak(top.say, s.language), top.level === "high" ? 1500 : 900);
      for (const d of fresh) {
        markFired(d.id);
        showSystemNotification(d.title, d.body, d.level === "high");
        toast(d.title, { description: d.body, duration: d.level === "high" ? 15000 : 7000 });
      }
    };
    tick();
    const id = setInterval(tick, 20000);
    const onWake = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", onWake);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", onWake);
    };
  }, []);

  return null;
}
