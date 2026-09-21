import { supabase } from "@/integrations/supabase/client";
import { defaultState, getState, setState, subscribeStore } from "./store";
import type { AppState } from "./types";

/**
 * Every user keeps one private document with their whole TIME TURN workspace.
 * Row level security makes it unreadable to anyone else.
 */
function sanitize(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const parsed = raw as Partial<AppState>;
  if (!parsed.settings && !parsed.tasks) return null;
  const base = defaultState();
  return {
    ...base,
    ...parsed,
    settings: { ...base.settings, ...(parsed.settings ?? {}) },
    timer: { ...base.timer, ...(parsed.timer ?? {}) },
    tasks: parsed.tasks ?? [],
    notes: parsed.notes ?? [],
    habits: parsed.habits ?? [],
    interests: parsed.interests ?? [],
    sessions: parsed.sessions ?? [],
    routines: parsed.routines ?? [],
    events: parsed.events ?? [],
  } as AppState;
}

const hasLocalContent = (s: AppState) =>
  s.tasks.length > 0 ||
  s.notes.length > 0 ||
  s.habits.length > 0 ||
  s.interests.length > 0 ||
  s.routines.length > 0 ||
  s.sessions.length > 0 ||
  (s.events?.length ?? 0) > 0;

async function push(userId: string, state: AppState) {
  await supabase
    .from("user_state")
    .upsert({ user_id: userId, data: state as never, updated_at: new Date().toISOString() });
}

/** Loads the signed-in user's workspace; copies this device's data up on first login. */
export async function loadUserWorkspace(userId: string, fallbackName: string) {
  const { data } = await supabase
    .from("user_state")
    .select("data")
    .eq("user_id", userId)
    .maybeSingle();

  const remote = sanitize(data?.data);
  const local = getState();

  if (remote) {
    setState(() => ({ ...remote, userName: remote.userName ?? fallbackName }));
    return;
  }

  const seed: AppState = hasLocalContent(local)
    ? { ...local, userName: local.userName ?? fallbackName }
    : { ...defaultState(), userName: fallbackName };
  setState(() => seed);
  await push(userId, seed);
}

/** Keeps the cloud copy in sync with local edits (debounced). */
export function startCloudSync(userId: string) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = subscribeStore(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void push(userId, getState());
    }, 900);
  });
  return () => {
    if (timer) clearTimeout(timer);
    unsubscribe();
  };
}
