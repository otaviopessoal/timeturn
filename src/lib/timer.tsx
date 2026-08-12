import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { addSession, addTaskTime, getState, markInterestUsed, setTimer, uid, useStore } from "./store";
import { playAlert } from "./sound";

type TimerApi = {
  remainingMs: number;
  running: boolean;
  kind: "focus" | "break";
  durationMs: number;
  progress: number; // 0..1 elapsed
  justFinished: null | { kind: "focus" | "break" };
  dismissFinished: () => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  stopAndLog: () => void;
  configure: (opts: {
    presetId?: string;
    focusMin?: number;
    breakMin?: number;
    totalSessions?: number;
    taskId?: string | null;
    interestId?: string | null;
    intensity?: "normal" | "focus" | "hard";
  }) => void;
  startFocus: (opts?: {
    focusMin?: number;
    taskId?: string | null;
    interestId?: string | null;
    presetId?: string;
  }) => void;
};

const Ctx = createContext<TimerApi | null>(null);

export const computeRemaining = (t: ReturnType<typeof getState>["timer"], now: number) =>
  t.running && t.startedAt ? Math.max(0, t.remainingMs - (now - t.startedAt)) : t.remainingMs;

export function TimerProvider({ children }: { children: ReactNode }) {
  const timer = useStore((s) => s.timer);
  const [now, setNow] = useState(() => Date.now());
  const [justFinished, setJustFinished] = useState<null | { kind: "focus" | "break" }>(null);
  const finishing = useRef(false);

  useEffect(() => {
    if (!timer.running) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [timer.running]);

  const remainingMs = computeRemaining(timer, now);

  const finish = useCallback(() => {
    const s = getState();
    const t = s.timer;
    const task = s.tasks.find((x) => x.id === t.taskId);
    const interest = s.interests.find((x) => x.id === t.interestId);
    const minutes = Math.round(t.durationMs / 60000);
    addSession({
      id: uid(),
      startedAt: t.startedRealAt ?? Date.now() - t.durationMs,
      endedAt: Date.now(),
      plannedMin: minutes,
      actualMin: minutes,
      taskId: t.taskId,
      taskTitle: task?.title ?? interest?.name ?? "Untitled focus",
      interestId: t.interestId,
      interestName: interest?.name ?? null,
      status: "completed",
      mode: t.presetId,
      kind: t.kind,
    });
    if (t.kind === "focus") {
      if (t.taskId) addTaskTime(t.taskId, minutes);
      if (t.interestId) markInterestUsed(t.interestId);
    }
    if (s.settings.soundsEnabled) playAlert(s.settings.alertSound, s.settings.volume);
    setJustFinished({ kind: t.kind });

    const nextKind = t.kind === "focus" ? "break" : "focus";
    const nextMin = nextKind === "focus" ? t.focusMin : t.breakMin;
    const nextIndex = nextKind === "focus" ? Math.min(t.totalSessions, t.sessionIndex + 1) : t.sessionIndex;
    const auto = nextKind === "break" ? s.settings.autoStartBreak : s.settings.autoStartNext;
    setTimer({
      kind: nextKind,
      sessionIndex: nextIndex,
      durationMs: nextMin * 60000,
      remainingMs: nextMin * 60000,
      running: auto,
      startedAt: auto ? Date.now() : null,
      startedRealAt: auto ? Date.now() : null,
    });
  }, []);

  useEffect(() => {
    if (timer.running && remainingMs <= 0 && !finishing.current) {
      finishing.current = true;
      finish();
      setTimeout(() => (finishing.current = false), 500);
    }
  }, [timer.running, remainingMs, finish]);

  const start = useCallback(() => {
    const t = getState().timer;
    if (t.running) return;
    setTimer({
      running: true,
      startedAt: Date.now(),
      startedRealAt: t.startedRealAt ?? Date.now(),
      remainingMs: t.remainingMs > 0 ? t.remainingMs : t.durationMs,
    });
    setNow(Date.now());
  }, []);

  const pause = useCallback(() => {
    const t = getState().timer;
    if (!t.running) return;
    setTimer({ running: false, remainingMs: computeRemaining(t, Date.now()), startedAt: null });
  }, []);

  const reset = useCallback(() => {
    const t = getState().timer;
    setTimer({ running: false, startedAt: null, remainingMs: t.durationMs, startedRealAt: null });
  }, []);

  const stopAndLog = useCallback(() => {
    const s = getState();
    const t = s.timer;
    const elapsed = t.durationMs - computeRemaining(t, Date.now());
    if (t.kind === "focus" && elapsed > 30_000) {
      const task = s.tasks.find((x) => x.id === t.taskId);
      const interest = s.interests.find((x) => x.id === t.interestId);
      const actualMin = Math.max(1, Math.round(elapsed / 60000));
      addSession({
        id: uid(),
        startedAt: t.startedRealAt ?? Date.now() - elapsed,
        endedAt: Date.now(),
        plannedMin: Math.round(t.durationMs / 60000),
        actualMin,
        taskId: t.taskId,
        taskTitle: task?.title ?? interest?.name ?? "Untitled focus",
        interestId: t.interestId,
        interestName: interest?.name ?? null,
        status: "interrupted",
        mode: t.presetId,
        kind: "focus",
      });
      if (t.taskId) addTaskTime(t.taskId, actualMin);
      if (t.interestId) markInterestUsed(t.interestId);
    }
    setTimer({ running: false, startedAt: null, remainingMs: t.durationMs, startedRealAt: null });
  }, []);

  const configure: TimerApi["configure"] = useCallback((opts) => {
    const t = getState().timer;
    const focusMin = opts.focusMin ?? t.focusMin;
    const breakMin = opts.breakMin ?? t.breakMin;
    const kind = t.kind;
    const dur = (kind === "focus" ? focusMin : breakMin) * 60000;
    setTimer({
      ...opts,
      focusMin,
      breakMin,
      durationMs: dur,
      remainingMs: t.running ? t.remainingMs : dur,
      ...(t.running ? {} : { startedAt: null, startedRealAt: null }),
    });
  }, []);

  const startFocus: TimerApi["startFocus"] = useCallback((opts = {}) => {
    const t = getState().timer;
    const focusMin = opts.focusMin ?? t.focusMin;
    setTimer({
      kind: "focus",
      focusMin,
      presetId: opts.presetId ?? t.presetId,
      taskId: opts.taskId ?? null,
      interestId: opts.interestId ?? null,
      durationMs: focusMin * 60000,
      remainingMs: focusMin * 60000,
      running: true,
      startedAt: Date.now(),
      startedRealAt: Date.now(),
    });
    setNow(Date.now());
  }, []);

  const api: TimerApi = {
    remainingMs,
    running: timer.running,
    kind: timer.kind,
    durationMs: timer.durationMs,
    progress: timer.durationMs ? 1 - remainingMs / timer.durationMs : 0,
    justFinished,
    dismissFinished: () => setJustFinished(null),
    start,
    pause,
    reset,
    stopAndLog,
    configure,
    startFocus,
  };

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useTimer() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTimer must be used inside TimerProvider");
  return v;
}

export function formatMs(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
