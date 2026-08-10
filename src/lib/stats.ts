import type { AppState, Habit, Session } from "./types";

export const dayKey = (d: Date | number) => {
  const dt = typeof d === "number" ? new Date(d) : d;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};

export const startOfWeek = (d = new Date()) => {
  const dt = new Date(d);
  const day = (dt.getDay() + 6) % 7; // monday = 0
  dt.setHours(0, 0, 0, 0);
  dt.setDate(dt.getDate() - day);
  return dt;
};

export const weekDays = (d = new Date()) => {
  const s = startOfWeek(d);
  return Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(s);
    dt.setDate(s.getDate() + i);
    return dt;
  });
};

export const RANGES = [
  { id: "today", label: "Today", days: 1 },
  { id: "week", label: "Week", days: 7 },
  { id: "month", label: "Month", days: 30 },
  { id: "3m", label: "3 Months", days: 90 },
  { id: "6m", label: "6 Months", days: 180 },
  { id: "1y", label: "1 Year", days: 365 },
  { id: "all", label: "All Time", days: 100000 },
] as const;

export function sessionsInRange(sessions: Session[], days: number) {
  if (days === 1) {
    const k = dayKey(new Date());
    return sessions.filter((s) => dayKey(s.startedAt) === k);
  }
  const from = Date.now() - days * 86400000;
  return sessions.filter((s) => s.startedAt >= from);
}

export function focusMinutes(sessions: Session[]) {
  return sessions.filter((s) => s.kind === "focus").reduce((a, s) => a + s.actualMin, 0);
}

export function fmtMinutes(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function focusStreak(sessions: Session[]) {
  const days = new Set(sessions.filter((s) => s.kind === "focus").map((s) => dayKey(s.startedAt)));
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function habitStreak(habit: Habit) {
  let streak = 0;
  const d = new Date();
  if (!habit.log[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (habit.log[dayKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function bestHabitStreak(habits: Habit[]) {
  let best = 0;
  for (const h of habits) {
    const days = Object.keys(h.log)
      .filter((k) => h.log[k])
      .sort();
    let run = 0;
    let prev: number | null = null;
    for (const k of days) {
      const t = new Date(k + "T00:00:00").getTime();
      run = prev !== null && t - prev === 86400000 ? run + 1 : 1;
      prev = t;
      best = Math.max(best, run);
    }
  }
  return best;
}

/** Focus score 0-100 from real data. */
export function focusScore(state: AppState) {
  const recent = sessionsInRange(state.sessions, 30).filter((s) => s.kind === "focus");
  if (recent.length === 0) return { score: 0, parts: [] as { label: string; value: string }[] };
  const completed = recent.filter((s) => s.status === "completed").length;
  const completion = completed / recent.length; // 0..1
  const onTarget = recent.filter((s) => s.actualMin >= s.plannedMin * 0.9).length / recent.length;
  const streak = Math.min(focusStreak(state.sessions), 10) / 10;
  const habitDays = state.habits.length
    ? state.habits.reduce((a, h) => a + (Object.values(h.log).filter(Boolean).length ? 1 : 0), 0) /
      state.habits.length
    : 0;
  const tasksDone = state.tasks.filter((t) => t.done).length;
  const taskFactor = Math.min(tasksDone, 10) / 10;
  const score = Math.round(
    (completion * 45 + onTarget * 20 + streak * 15 + habitDays * 10 + taskFactor * 10),
  );
  return {
    score,
    parts: [
      { label: "Sessions completed", value: `${Math.round(completion * 100)}% · 45 pts max` },
      { label: "Finished within target", value: `${Math.round(onTarget * 100)}% · 20 pts max` },
      { label: "Focus streak", value: `${focusStreak(state.sessions)} days · 15 pts max` },
      { label: "Habits kept", value: `${Math.round(habitDays * 100)}% · 10 pts max` },
      { label: "Tasks completed", value: `${tasksDone} · 10 pts max` },
    ],
  };
}

export function insights(state: AppState) {
  const focus = state.sessions.filter((s) => s.kind === "focus");
  const out: string[] = [];
  if (focus.length === 0) return out;
  const avg = focus.reduce((a, s) => a + s.actualMin, 0) / focus.length;
  out.push(`Your average focus session is ${Math.round(avg)} minutes.`);

  const byHour = new Map<number, number>();
  for (const s of focus) {
    const h = new Date(s.startedAt).getHours();
    byHour.set(h, (byHour.get(h) ?? 0) + s.actualMin);
  }
  const bestHour = [...byHour.entries()].sort((a, b) => b[1] - a[1])[0];
  if (bestHour)
    out.push(
      `You focus best between ${String(bestHour[0]).padStart(2, "0")}:00 and ${String((bestHour[0] + 1) % 24).padStart(2, "0")}:00.`,
    );

  const week = sessionsInRange(state.sessions, 7).filter((s) => s.kind === "focus");
  if (week.length) {
    const done = week.filter((s) => s.status === "completed").length;
    out.push(`You completed ${Math.round((done / week.length) * 100)}% of your sessions this week.`);
    const byDay = new Map<string, number>();
    for (const s of week) {
      const label = new Date(s.startedAt).toLocaleDateString(undefined, { weekday: "long" });
      byDay.set(label, (byDay.get(label) ?? 0) + s.actualMin);
    }
    const bestDay = [...byDay.entries()].sort((a, b) => b[1] - a[1])[0];
    if (bestDay) out.push(`Your most productive day was ${bestDay[0]}.`);
  }
  return out;
}

export function heatmapData(sessions: Session[], days = 119) {
  const map = new Map<string, number>();
  for (const s of sessions.filter((x) => x.kind === "focus")) {
    const k = dayKey(s.startedAt);
    map.set(k, (map.get(k) ?? 0) + s.actualMin);
  }
  const cells: { key: string; date: Date; minutes: number }[] = [];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const k = dayKey(d);
    cells.push({ key: k, date: d, minutes: map.get(k) ?? 0 });
  }
  return cells;
}

export function trendData(sessions: Session[], days = 7) {
  const out: { label: string; minutes: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = dayKey(d);
    const minutes = sessions
      .filter((s) => s.kind === "focus" && dayKey(s.startedAt) === k)
      .reduce((a, s) => a + s.actualMin, 0);
    out.push({
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      minutes,
    });
  }
  return out;
}
