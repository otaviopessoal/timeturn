import type { AppState, Interest, Session } from "./types";

export const INTEREST_CATEGORIES = ["Learn", "Watch", "Practice", "Study", "Personal"] as const;

export type InterestStats = { sessions: number; totalMin: number; lastAt: number | null };

export function interestStats(sessions: Session[], id: string): InterestStats {
  let count = 0;
  let totalMin = 0;
  let lastAt: number | null = null;
  for (const s of sessions) {
    if (s.interestId !== id || s.kind !== "focus") continue;
    count++;
    totalMin += s.actualMin;
    if (!lastAt || s.endedAt > lastAt) lastAt = s.endedAt;
  }
  return { sessions: count, totalMin, lastAt };
}

export function fmtTotal(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

const PRIORITY_WEIGHT = { high: 2, medium: 1, low: 0 } as const;

/**
 * Simple, deterministic-but-rotating pick: prefers never-used interests,
 * then the least recently practiced, nudged by priority. `skip` lets the UI
 * rotate through options when the user says "not now".
 */
export function suggestInterest(state: AppState, skip: string[] = []): Interest | null {
  const pool = state.interests.filter((i) => !skip.includes(i.id));
  const list = pool.length ? pool : state.interests;
  if (list.length === 0) return null;

  const scored = list.map((i) => {
    const stats = interestStats(state.sessions, i.id);
    const last = stats.lastAt ?? i.lastUsedAt;
    const daysSince = last ? (Date.now() - last) / 86400000 : 999;
    const score = daysSince * 2 + PRIORITY_WEIGHT[i.priority] * 3 - Math.min(stats.sessions, 10) * 0.5;
    return { i, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.i ?? null;
}
