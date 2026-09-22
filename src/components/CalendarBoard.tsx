import { useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, Play, Trash2 } from "lucide-react";
import { addEvent, removeEvent, useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { localeFor, useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CalendarEvent, Priority } from "@/lib/types";

type View = "month" | "week" | "day";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const addDays = (d: Date, n: number) => {
  const next = new Date(d);
  next.setDate(next.getDate() + n);
  return next;
};

const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

const hhmm = (ts: number) =>
  `${String(new Date(ts).getHours()).padStart(2, "0")}:${String(new Date(ts).getMinutes()).padStart(2, "0")}`;

type Entry = {
  key: string;
  time: string;
  end?: string | null;
  title: string;
  kind: "event" | "deadline" | "routine" | "focus";
  taskId?: string | null;
  eventId?: string;
};

const KIND_STYLE: Record<Entry["kind"], string> = {
  event: "border-primary/50 bg-primary/15 text-foreground",
  deadline: "border-destructive/50 bg-destructive/15 text-foreground",
  routine: "border-border bg-surface text-muted-foreground",
  focus: "border-border/60 bg-foreground/5 text-muted-foreground",
};

export function CalendarBoard() {
  const t = useT();
  const lang = useLang();
  const locale = localeFor(lang);
  const timer = useTimer();

  const events = useStore((s) => s.events);
  const tasks = useStore((s) => s.tasks);
  const routines = useStore((s) => s.routines);
  const sessions = useStore((s) => s.sessions);

  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => iso(new Date()));
  const [creating, setCreating] = useState(false);
  const [showRoutine, setShowRoutine] = useState(true);
  const [showDeadlines, setShowDeadlines] = useState(true);
  const [showFocus, setShowFocus] = useState(true);

  const entriesFor = useMemo(() => {
    return (day: string): Entry[] => {
      const list: Entry[] = events
        .filter((e) => e.date === day)
        .map((e) => ({
          key: `e-${e.id}`,
          time: e.start,
          end: e.end,
          title: e.title,
          kind: "event" as const,
          taskId: e.taskId,
          eventId: e.id,
        }));

      if (showDeadlines) {
        for (const task of tasks) {
          if (!task.deadlineAt || task.done) continue;
          const d = new Date(task.deadlineAt);
          if (iso(d) !== day) continue;
          list.push({
            key: `d-${task.id}`,
            time: hhmm(task.deadlineAt),
            title: task.title,
            kind: "deadline",
            taskId: task.id,
          });
        }
      }

      if (showRoutine) {
        const routine = routines.find((r) => r.date === day);
        for (const a of routine?.activities ?? []) {
          list.push({ key: `r-${a.id}`, time: a.start, end: a.end, title: a.title, kind: "routine" });
        }
      }

      if (showFocus) {
        for (const s of sessions) {
          if (s.kind !== "focus") continue;
          if (iso(new Date(s.startedAt)) !== day) continue;
          list.push({
            key: `f-${s.id}`,
            time: hhmm(s.startedAt),
            end: hhmm(s.endedAt),
            title: s.taskTitle || t("focusSession"),
            kind: "focus",
          });
        }
      }

      return list.sort((a, b) => a.time.localeCompare(b.time));
    };
  }, [events, tasks, routines, sessions, showDeadlines, showRoutine, showFocus, t]);

  const monthDays = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i)),
    [cursor],
  );

  const step = (dir: number) => {
    if (view === "month") setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1));
    else if (view === "week") setCursor(addDays(cursor, dir * 7));
    else {
      const next = addDays(cursor, dir);
      setCursor(next);
      setSelected(iso(next));
    }
  };

  const heading =
    view === "day"
      ? cursor.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })
      : cursor.toLocaleDateString(locale, { month: "long", year: "numeric" });

  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) =>
        addDays(startOfWeek(new Date()), i).toLocaleDateString(locale, { weekday: "short" }),
      ),
    [locale],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => step(-1)} aria-label="previous">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <h2 className="min-w-48 font-display text-xl font-semibold capitalize">{heading}</h2>
          <Button variant="ghost" size="icon" onClick={() => step(1)} aria-label="next">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            className="text-xs uppercase tracking-widest"
            onClick={() => {
              setCursor(new Date());
              setSelected(iso(new Date()));
            }}
          >
            {t("calToday")}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-border bg-surface/70 p-0.5">
            {(["month", "week", "day"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={cn(
                  "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
                  view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(v === "month" ? "calMonth" : v === "week" ? "calWeek" : "calDay")}
              </button>
            ))}
          </div>
          <Button className="gap-2" onClick={() => setCreating(true)}>
            <CalendarPlus className="h-4 w-4" /> {t("calCreate")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[
          [t("calShowDeadlines"), showDeadlines, setShowDeadlines],
          [t("calShowRoutine"), showRoutine, setShowRoutine],
          [t("calShowFocus"), showFocus, setShowFocus],
        ].map(([label, value, set]) => (
          <label key={label as string} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={value as boolean}
              onChange={(e) => (set as (v: boolean) => void)(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--primary)]"
            />
            {label as string}
          </label>
        ))}
      </div>

      {view === "month" && (
        <div className="panel overflow-hidden p-2">
          <div className="grid grid-cols-7 gap-1 px-1 pb-2 text-center label-xs">
            {weekdayLabels.map((w) => (
              <div key={w}>{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((d) => {
              const key = iso(d);
              const list = entriesFor(key);
              const other = d.getMonth() !== cursor.getMonth();
              return (
                <button
                  key={key}
                  onClick={() => {
                    setSelected(key);
                    setCursor(d);
                    setView("day");
                  }}
                  className={cn(
                    "min-h-24 rounded-lg border border-transparent p-1.5 text-left transition-colors hover:border-border hover:bg-surface/60",
                    other && "opacity-40",
                    key === iso(new Date()) && "border-primary/60",
                  )}
                >
                  <div className="text-xs font-semibold tabular-nums">{d.getDate()}</div>
                  <div className="mt-1 space-y-1">
                    {list.slice(0, 3).map((e) => (
                      <div
                        key={e.key}
                        className={cn("truncate rounded border px-1 py-0.5 text-[10px]", KIND_STYLE[e.kind])}
                      >
                        {e.time} {e.title}
                      </div>
                    ))}
                    {list.length > 3 && (
                      <div className="text-[10px] text-muted-foreground">+{list.length - 3}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-2 md:grid-cols-7">
          {weekDays.map((d) => {
            const key = iso(d);
            return (
              <div key={key} className="panel min-h-40 p-3">
                <div className="label-xs">{d.toLocaleDateString(locale, { weekday: "short", day: "numeric" })}</div>
                <div className="mt-2 space-y-1">
                  {entriesFor(key).map((e) => (
                    <div key={e.key} className={cn("rounded border px-1.5 py-1 text-[11px]", KIND_STYLE[e.kind])}>
                      <span className="font-mono">{e.time}</span> {e.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === "day" && (
        <div className="panel p-5">
          <div className="space-y-2">
            {entriesFor(selected).length === 0 && (
              <p className="text-sm text-muted-foreground">{t("calEmpty")}</p>
            )}
            {entriesFor(selected).map((e) => (
              <div
                key={e.key}
                className={cn("flex items-center gap-3 rounded-lg border px-3 py-2 text-sm", KIND_STYLE[e.kind])}
              >
                <span className="font-mono text-xs tabular-nums">
                  {e.time}
                  {e.end ? `–${e.end}` : ""}
                </span>
                <span className="min-w-0 flex-1 truncate">{e.title}</span>
                {e.taskId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 gap-1 text-[11px]"
                    onClick={() => timer.startFocus({ taskId: e.taskId ?? null })}
                  >
                    <Play className="h-3 w-3" /> {t("calStartFocus")}
                  </Button>
                )}
                {e.eventId && (
                  <button
                    onClick={() => removeEvent(e.eventId!)}
                    aria-label={t("calDelete")}
                    className="text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {creating && (
        <EventDialog defaultDate={selected} onClose={() => setCreating(false)} />
      )}
    </div>
  );
}

function EventDialog({ defaultDate, onClose }: { defaultDate: string; onClose: () => void }) {
  const t = useT();
  const tasks = useStore((s) => s.tasks.filter((x) => !x.done));
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [start, setStart] = useState("09:00");
  const [duration, setDuration] = useState(60);
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [taskId, setTaskId] = useState("");

  const end = (() => {
    const [h = 0, m = 0] = start.split(":").map(Number);
    const total = h * 60 + m + duration;
    return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  })();

  function save(e: React.FormEvent) {
    e.preventDefault();
    const payload: Omit<CalendarEvent, "id" | "createdAt" | "updatedAt"> = {
      title: title.trim(),
      date,
      start,
      end,
      description: description.trim(),
      priority: priority === "" ? null : priority,
      taskId: taskId || null,
      routineLinked: false,
      notionPageId: null,
    };
    if (!payload.title) return;
    addEvent(payload);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur">
      <form className="panel pop-in w-full max-w-md space-y-4 p-6" onSubmit={save}>
        <h3 className="font-display text-lg font-semibold">{t("calNewEvent")}</h3>
        <div className="space-y-1.5">
          <Label htmlFor="ev-title">{t("calTitle")}</Label>
          <Input id="ev-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ev-date">{t("calDate")}</Label>
            <Input id="ev-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-start">{t("startTime")}</Label>
            <Input id="ev-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-dur">{t("calDuration")}</Label>
            <Input
              id="ev-dur"
              type="number"
              min={5}
              step={5}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value) || 30)}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ev-desc">{t("calDescription")}</Label>
          <Textarea id="ev-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ev-task">{t("calLinkTask")}</Label>
            <select
              id="ev-task"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value="">—</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-prio">Priority</Label>
            <select
              id="ev-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority | "")}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            >
              <option value="">—</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            ✕
          </Button>
          <Button type="submit">{t("calCreate")}</Button>
        </div>
      </form>
    </div>
  );
}
