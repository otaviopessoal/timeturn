export type Priority = "low" | "medium" | "high";

export type EstimateUnit = "min" | "hour" | "day";

export type Task = {
  id: string;
  title: string;
  priority: Priority;
  /** Estimated time normalised to minutes. null = user didn't estimate. */
  estimateMin: number | null;
  estimateValue: number | null;
  estimateUnit: EstimateUnit;
  /** Legacy time-only deadline ("HH:MM") kept for older data. */
  deadline: string | null;
  /** Full deadline timestamp (date + time). */
  deadlineAt: number | null;
  goal: string;
  done: boolean;
  createdAt: number;
  completedAt: number | null;
  /** Real time tracked through focus sessions. */
  timeSpentMin: number;
};

export type InterestCategory = "Learn" | "Watch" | "Practice" | "Study" | "Personal";

export type Interest = {
  id: string;
  name: string;
  category: InterestCategory;
  description: string;
  defaultMin: number;
  priority: Priority;
  createdAt: number;
  lastUsedAt: number | null;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
};

export type Habit = {
  id: string;
  name: string;
  icon: string;
  frequency: number; // times per week target
  goal: string;
  log: Record<string, boolean>; // yyyy-mm-dd -> done
  createdAt: number;
};

export type Session = {
  id: string;
  startedAt: number;
  endedAt: number;
  plannedMin: number;
  actualMin: number;
  taskId: string | null;
  taskTitle: string;
  interestId?: string | null;
  interestName?: string | null;
  status: "completed" | "interrupted";
  mode: string;
  kind: "focus" | "break";
};

export type TimerState = {
  kind: "focus" | "break";
  presetId: string;
  focusMin: number;
  breakMin: number;
  totalSessions: number;
  sessionIndex: number;
  durationMs: number;
  startedAt: number | null; // epoch ms when current run started
  remainingMs: number; // remaining when paused / not running
  running: boolean;
  taskId: string | null;
  interestId: string | null;
  intensity: "normal" | "focus" | "hard";
  startedRealAt: number | null; // when the whole session began
};

export type Settings = {
  theme: "dark" | "light";
  accent: string;
  hour12: boolean;
  showDate: boolean;
  autoStartBreak: boolean;
  autoStartNext: boolean;
  soundsEnabled: boolean;
  volume: number;
  alertSound: "chime" | "beep" | "bell";
  notifyTimer: boolean;
  notifyBreak: boolean;
  notifyDeadline: boolean;
  /** Routine/calendar/task reminders with priority-based sounds. */
  notifyReminders: boolean;
  /** Speak reminders out loud. */
  notifySpeak: boolean;
  /** Gentle daily check-ins (habits, reflection, want-to-do list). */
  notifyCheckins: boolean;
  musicUrl: string;
  /** Ambient background scene id (see lib/backgrounds). */
  background: string;
  language: "en" | "pt";
};

export type RoutineCategory = "work" | "study" | "health" | "personal" | "rest" | "other";

export type RoutineActivity = {
  id: string;
  title: string;
  /** "HH:MM" */
  start: string;
  /** "HH:MM" or null when open-ended. */
  end: string | null;
  category: RoutineCategory;
  priority: Priority;
  note: string;
  done: boolean;
};

export type Routine = {
  /** yyyy-mm-dd */
  date: string;
  activities: RoutineActivity[];
  reflection: string;
};

export type CalendarEvent = {
  id: string;
  title: string;
  /** yyyy-mm-dd */
  date: string;
  /** "HH:MM" */
  start: string;
  /** "HH:MM" or null */
  end: string | null;
  description: string;
  priority: Priority | null;
  taskId: string | null;
  routineLinked: boolean;
  /** Notion page id when this event mirrors a Notion row. */
  notionPageId?: string | null;
  createdAt: number;
  updatedAt: number;
};

export type SomedayItem = {
  id: string;
  title: string;
  description: string;
  done: boolean;
  createdAt: number;
};

export type AppState = {
  version: 1;
  userName: string | null;
  settings: Settings;
  tasks: Task[];
  notes: Note[];
  habits: Habit[];
  interests: Interest[];
  sessions: Session[];
  routines: Routine[];
  events: CalendarEvent[];
  someday: SomedayItem[];
  scratch: string;
  timer: TimerState;
};
