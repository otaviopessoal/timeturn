import { useSyncExternalStore } from "react";
import type {
  AppState,
  CalendarEvent,
  Habit,
  Interest,
  Note,
  Routine,
  RoutineActivity,
  Session,
  SomedayItem,
  Task,
  TimerState,
} from "./types";

const KEY = "time-turn-v1";

export const PRESETS = [
  { id: "quick", label: "Quick Focus", focus: 15, break: 5, sessions: 4 },
  { id: "standard", label: "Standard", focus: 25, break: 5, sessions: 4 },
  { id: "deep", label: "Deep Focus", focus: 50, break: 10, sessions: 3 },
  { id: "heavy", label: "Heavy Focus", focus: 90, break: 15, sessions: 2 },
  { id: "custom", label: "Custom", focus: 45, break: 10, sessions: 4 },
];

export const ACCENTS = [
  { id: "amber", label: "Amber", value: "38 0.16" },
  { id: "lime", label: "Lime", value: "140 0.16" },
  { id: "cyan", label: "Cyan", value: "215 0.14" },
  { id: "rose", label: "Rose", value: "18 0.17" },
  { id: "violet", label: "Violet", value: "295 0.16" },
];

export const defaultState = (): AppState => ({
  version: 1,
  userName: null,
  settings: {
    theme: "dark",
    accent: "amber",
    hour12: false,
    showDate: true,
    autoStartBreak: true,
    autoStartNext: false,
    soundsEnabled: true,
    volume: 0.5,
    alertSound: "chime",
    notifyTimer: true,
    notifyBreak: true,
    notifyDeadline: true,
    notifyReminders: true,
    notifySpeak: true,
    notifyCheckins: true,
    musicUrl: "",
    background: "shuffle",
    language: "en",
  },
  tasks: [],
  notes: [],
  habits: [],
  interests: [],
  sessions: [],
  routines: [],
  events: [],
  someday: [],
  scratch: "",
  timer: {
    kind: "focus",
    presetId: "standard",
    focusMin: 25,
    breakMin: 5,
    totalSessions: 4,
    sessionIndex: 1,
    durationMs: 25 * 60_000,
    startedAt: null,
    remainingMs: 25 * 60_000,
    running: false,
    taskId: null,
    interestId: null,
    intensity: "normal",
    startedRealAt: null,
  },
});

/** Older task records lacked estimate units, full deadlines and tracked time. */
function migrateTask(t: Task): Task {
  const estimateMin = typeof t.estimateMin === "number" ? t.estimateMin : null;
  return {
    ...t,
    estimateMin,
    estimateValue: t.estimateValue ?? estimateMin,
    estimateUnit: t.estimateUnit ?? "min",
    deadlineAt: t.deadlineAt ?? null,
    timeSpentMin: t.timeSpentMin ?? 0,
  };
}

let state: AppState = defaultState();
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = {
        ...defaultState(),
        ...parsed,
        settings: { ...defaultState().settings, ...(parsed.settings ?? {}) },
        timer: { ...defaultState().timer, ...(parsed.timer ?? {}) },
        interests: Array.isArray(parsed.interests) ? parsed.interests : [],
        routines: Array.isArray(parsed.routines) ? parsed.routines : [],
        events: Array.isArray(parsed.events) ? parsed.events : [],
        someday: Array.isArray(parsed.someday) ? parsed.someday : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks.map(migrateTask) : [],
      };
    }
  } catch {
    /* corrupted storage -> defaults */
  }
  emit();
}

function persist() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota */
  }
}

export function setState(updater: (s: AppState) => AppState) {
  state = updater(state);
  persist();
  emit();
}

export function getState() {
  return state;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Subscribe from outside React (used by the cloud sync). */
export function subscribeStore(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Wipes the in-memory + device copy when a user signs out. */
export function clearLocalWorkspace() {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  state = defaultState();
  emit();
}

const serverSnapshot = defaultState();

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(serverSnapshot),
  );
}

export function useAppState() {
  return useStore((s) => s);
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* ---------------- actions ---------------- */

export const setName = (name: string) => setState((s) => ({ ...s, userName: name }));

export const updateSettings = (patch: Partial<AppState["settings"]>) =>
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

export const setScratch = (v: string) => setState((s) => ({ ...s, scratch: v }));

export const addTask = (t: Omit<Task, "id" | "createdAt" | "done" | "completedAt">) =>
  setState((s) => ({
    ...s,
    tasks: [{ ...t, id: uid(), createdAt: Date.now(), done: false, completedAt: null }, ...s.tasks],
  }));

export const updateTask = (id: string, patch: Partial<Task>) =>
  setState((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));

export const toggleTask = (id: string) =>
  setState((s) => ({
    ...s,
    tasks: s.tasks.map((t) =>
      t.id === id ? { ...t, done: !t.done, completedAt: t.done ? null : Date.now() } : t,
    ),
  }));

export const removeTask = (id: string) =>
  setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }));

export const addNote = (): string => {
  const id = uid();
  setState((s) => ({
    ...s,
    notes: [{ id, title: "Untitled note", body: "", pinned: false, updatedAt: Date.now() }, ...s.notes],
  }));
  return id;
};

export const updateNote = (id: string, patch: Partial<Note>) =>
  setState((s) => ({
    ...s,
    notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
  }));

export const removeNote = (id: string) =>
  setState((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));

export const addInterest = (i: Omit<Interest, "id" | "createdAt" | "lastUsedAt">) =>
  setState((s) => ({
    ...s,
    interests: [{ ...i, id: uid(), createdAt: Date.now(), lastUsedAt: null }, ...s.interests],
  }));

export const updateInterest = (id: string, patch: Partial<Interest>) =>
  setState((s) => ({
    ...s,
    interests: s.interests.map((i) => (i.id === id ? { ...i, ...patch } : i)),
  }));

export const removeInterest = (id: string) =>
  setState((s) => ({ ...s, interests: s.interests.filter((i) => i.id !== id) }));

export const markInterestUsed = (id: string) =>
  setState((s) => ({
    ...s,
    interests: s.interests.map((i) => (i.id === id ? { ...i, lastUsedAt: Date.now() } : i)),
  }));

/** Adds real tracked minutes to a task (from finished focus sessions). */
export const addTaskTime = (id: string, minutes: number) =>
  setState((s) => ({
    ...s,
    tasks: s.tasks.map((t) => (t.id === id ? { ...t, timeSpentMin: (t.timeSpentMin ?? 0) + minutes } : t)),
  }));

export const addHabit = (h: Omit<Habit, "id" | "createdAt" | "log">) =>
  setState((s) => ({ ...s, habits: [...s.habits, { ...h, id: uid(), createdAt: Date.now(), log: {} }] }));

export const removeHabit = (id: string) =>
  setState((s) => ({ ...s, habits: s.habits.filter((h) => h.id !== id) }));

export const toggleHabitDay = (id: string, day: string) =>
  setState((s) => ({
    ...s,
    habits: s.habits.map((h) =>
      h.id === id ? { ...h, log: { ...h.log, [day]: !h.log[day] } } : h,
    ),
  }));

export const addSession = (session: Session) =>
  setState((s) => ({ ...s, sessions: [session, ...s.sessions].slice(0, 2000) }));

export const setTimer = (patch: Partial<TimerState>) =>
  setState((s) => ({ ...s, timer: { ...s.timer, ...patch } }));

export function exportData() {
  return JSON.stringify(state, null, 2);
}

export function importData(json: string) {
  const parsed = JSON.parse(json) as AppState;
  if (!parsed || typeof parsed !== "object") throw new Error("Invalid file");
  setState(() => ({ ...defaultState(), ...parsed }));
}

export function resetData() {
  setState(() => defaultState());
}

/* ---------------- routine ---------------- */

const sortActivities = (list: RoutineActivity[]) =>
  [...list].sort((a, b) => a.start.localeCompare(b.start));

function withRoutine(s: AppState, date: string, fn: (r: Routine) => Routine): AppState {
  const existing = s.routines.find((r) => r.date === date) ?? { date, activities: [], reflection: "" };
  const next = fn(existing);
  const others = s.routines.filter((r) => r.date !== date);
  return { ...s, routines: [...others, next].sort((a, b) => a.date.localeCompare(b.date)) };
}

export const getRoutine = (s: AppState, date: string): Routine =>
  s.routines.find((r) => r.date === date) ?? { date, activities: [], reflection: "" };

export const addRoutineActivity = (date: string, a: Omit<RoutineActivity, "id" | "done">) =>
  setState((s) =>
    withRoutine(s, date, (r) => ({
      ...r,
      activities: sortActivities([...r.activities, { ...a, id: uid(), done: false }]),
    })),
  );

export const updateRoutineActivity = (date: string, id: string, patch: Partial<RoutineActivity>) =>
  setState((s) =>
    withRoutine(s, date, (r) => ({
      ...r,
      activities: sortActivities(r.activities.map((a) => (a.id === id ? { ...a, ...patch } : a))),
    })),
  );

export const toggleRoutineActivity = (date: string, id: string) =>
  setState((s) =>
    withRoutine(s, date, (r) => ({
      ...r,
      activities: r.activities.map((a) => (a.id === id ? { ...a, done: !a.done } : a)),
    })),
  );

export const removeRoutineActivity = (date: string, id: string) =>
  setState((s) =>
    withRoutine(s, date, (r) => ({ ...r, activities: r.activities.filter((a) => a.id !== id) })),
  );

export const setRoutineReflection = (date: string, reflection: string) =>
  setState((s) => withRoutine(s, date, (r) => ({ ...r, reflection })));

export const clearRoutine = (date: string) =>
  setState((s) => ({ ...s, routines: s.routines.filter((r) => r.date !== date) }));

/** Copies every activity from one day into another (unchecked). */
export const copyRoutine = (from: string, to: string) =>
  setState((s) => {
    const src = getRoutine(s, from);
    return withRoutine(s, to, (r) => ({
      ...r,
      activities: sortActivities([
        ...r.activities,
        ...src.activities.map((a) => ({ ...a, id: uid(), done: false })),
      ]),
    }));
  });

/* ---------------- calendar ---------------- */

export const addEvent = (e: Omit<CalendarEvent, "id" | "createdAt" | "updatedAt">) => {
  const id = uid();
  setState((s) => ({
    ...s,
    events: [...s.events, { ...e, id, createdAt: Date.now(), updatedAt: Date.now() }],
  }));
  return id;
};

export const updateEvent = (id: string, patch: Partial<CalendarEvent>) =>
  setState((s) => ({
    ...s,
    events: s.events.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e)),
  }));

export const removeEvent = (id: string) =>
  setState((s) => ({ ...s, events: s.events.filter((e) => e.id !== id) }));

/* ---------------- someday ("want to do") ---------------- */

export const addSomeday = (item: Pick<SomedayItem, "title" | "description">) =>
  setState((s) => ({
    ...s,
    someday: [{ ...item, id: uid(), done: false, createdAt: Date.now() }, ...s.someday],
  }));

export const updateSomeday = (id: string, patch: Partial<SomedayItem>) =>
  setState((s) => ({ ...s, someday: s.someday.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));

export const toggleSomeday = (id: string) =>
  setState((s) => ({ ...s, someday: s.someday.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));

export const removeSomeday = (id: string) =>
  setState((s) => ({ ...s, someday: s.someday.filter((i) => i.id !== id) }));
