import { useMemo, useState } from "react";
import { CalendarDays, Check, Copy, Mic, MicOff, Plus, Sparkles, Trash2 } from "lucide-react";
import { useSpeech } from "@/lib/use-speech";
import {
  addRoutineActivity,
  clearRoutine,
  copyRoutine,
  removeRoutineActivity,
  setRoutineReflection,
  toggleRoutineActivity,
  useStore,
} from "@/lib/store";
import { organizeRoutine } from "@/lib/routine.functions";
import type { Priority, RoutineCategory } from "@/lib/types";
import { useLang, useT } from "@/lib/i18n";
import { useTimer } from "@/lib/timer";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

const toKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const shift = (key: string, days: number) => {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toKey(dt);
};

const CATEGORIES: { id: RoutineCategory; en: string; pt: string }[] = [
  { id: "work", en: "Work", pt: "Trabalho" },
  { id: "study", en: "Study", pt: "Estudo" },
  { id: "health", en: "Health", pt: "Saúde" },
  { id: "personal", en: "Personal", pt: "Pessoal" },
  { id: "rest", en: "Rest", pt: "Descanso" },
  { id: "other", en: "Other", pt: "Outro" },
];

const PRIORITIES: { id: Priority; en: string; pt: string }[] = [
  { id: "low", en: "Low", pt: "Baixa" },
  { id: "medium", en: "Medium", pt: "Média" },
  { id: "high", en: "High", pt: "Alta" },
];

function minutesBetween(start: string, end: string | null) {
  if (!end) return null;
  const [sh = 0, sm = 0] = start.split(":").map(Number);
  const [eh = 0, em = 0] = end.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : null;
}

export function RoutinePlanner() {
  const t = useT();
  const lang = useLang();
  const timer = useTimer();
  const today = toKey(new Date());
  const [date, setDate] = useState(today);
  const routines = useStore((s) => s.routines);
  const routine = useMemo(
    () => routines.find((r) => r.date === date) ?? { date, activities: [], reflection: "" },
    [routines, date],
  );

  const [title, setTitle] = useState("");
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("");
  const [category, setCategory] = useState<RoutineCategory>("work");
  const [priority, setPriority] = useState<Priority>("medium");
  const [note, setNote] = useState("");

  const done = routine.activities.filter((a) => a.done).length;
  const total = routine.activities.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const plannedMin = routine.activities.reduce((sum, a) => sum + (minutesBetween(a.start, a.end) ?? 0), 0);

  const label = (o: { en: string; pt: string }) => (lang === "pt" ? o.pt : o.en);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addRoutineActivity(date, {
      title: title.trim(),
      start,
      end: end || null,
      category,
      priority,
      note: note.trim(),
    });
    setTitle("");
    setNote("");
    setEnd("");
  };

  const [aiText, setAiText] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState(false);
  const [aiReplace, setAiReplace] = useState(false);
  const speech = useSpeech(lang, (txt) => setAiText((v) => (v ? `${v} ${txt}` : txt)));

  const runAi = async () => {
    if (!aiText.trim() || aiBusy) return;
    setAiBusy(true);
    setAiErr(false);
    try {
      const res = await organizeRoutine({ data: { text: aiText.trim(), lang, date } });
      if (!res.activities.length) {
        setAiErr(true);
        return;
      }
      if (aiReplace) clearRoutine(date);
      for (const a of res.activities) {
        addRoutineActivity(date, {
          title: a.title,
          start: a.start,
          end: a.end,
          category: a.category,
          priority: a.priority,
          note: a.note,
        });
      }
      setAiText("");
    } catch {
      setAiErr(true);
    } finally {
      setAiBusy(false);
    }
  };


  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <div className="panel p-5">
          <p className="label-xs">{t("routineDay")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant={date === today ? "default" : "secondary"} onClick={() => setDate(today)}>
              {t("today")}
            </Button>
            <Button
              size="sm"
              variant={date === shift(today, 1) ? "default" : "secondary"}
              onClick={() => setDate(shift(today, 1))}
            >
              {t("tomorrow")}
            </Button>
          </div>
          <Input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="mt-3 h-11"
          />
          <div className="mt-4 flex gap-2">
            <Button size="sm" variant="secondary" className="flex-1" onClick={() => copyRoutine(shift(date, -1), date)}>
              <Copy className="mr-2 h-3.5 w-3.5" />
              {t("copyYesterday")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => clearRoutine(date)} disabled={!total}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <form className="panel space-y-3 p-5" onSubmit={submit}>
          <p className="label-xs">{t("newActivity")}</p>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("activityName")} className="h-11" />
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-muted-foreground">
              {t("startTime")}
              <Input type="time" value={start} onChange={(e) => setStart(e.target.value)} className="mt-1 h-11" />
            </label>
            <label className="text-xs text-muted-foreground">
              {t("endTime")}
              <Input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className="mt-1 h-11" />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={cn(
                  "rounded-full border border-border px-3 py-1 text-xs transition-colors",
                  category === c.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label(c)}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {PRIORITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPriority(p.id)}
                className={cn(
                  "flex-1 rounded-lg border border-border px-2 py-1.5 text-xs transition-colors",
                  priority === p.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label(p)}
              </button>
            ))}
          </div>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("activityNote")}
            className="min-h-[70px]"
          />
          <Button type="submit" className="w-full" disabled={!title.trim()}>
            <Plus className="mr-2 h-4 w-4" />
            {t("addActivity")}
          </Button>
        </form>

        <div className="panel space-y-3 p-5">
          <p className="label-xs flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {t("aiTitle")}
          </p>
          <p className="text-xs text-muted-foreground">{t("aiHint")}</p>
          <div className="relative">
            <Textarea
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
              placeholder={t("aiPlaceholder")}
              className="min-h-[110px] pr-12"
            />
            {speech.supported && (
              <Button
                type="button"
                size="icon"
                variant={speech.listening ? "default" : "ghost"}
                onClick={speech.toggle}
                aria-label={lang === "pt" ? "Falar" : "Speak"}
                className={cn("absolute bottom-2 right-2 h-8 w-8", speech.listening && "animate-pulse")}
              >
                {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>
            )}
          </div>
          {speech.listening && (
            <p className="text-xs text-primary">{lang === "pt" ? "Ouvindo… fale sua rotina" : "Listening… describe your day"}</p>
          )}
          <button
            type="button"
            role="checkbox"
            aria-checked={aiReplace}
            onClick={() => setAiReplace((v) => !v)}
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded border border-border",
                aiReplace && "border-primary bg-primary text-primary-foreground",
              )}
            >
              {aiReplace && <Check className="h-3 w-3" />}
            </span>
            {t("aiReplace")}
          </button>
          {aiErr && <p className="text-xs text-destructive">{t("aiError")}</p>}
          <Button type="button" className="w-full" onClick={runAi} disabled={!aiText.trim() || aiBusy}>
            <Sparkles className="mr-2 h-4 w-4" />
            {aiBusy ? t("aiRunning") : t("aiRun")}
          </Button>
        </div>
      </div>


      <div className="space-y-4">
        <div className="panel p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="label-xs">{t("dayProgress")}</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">
                {done}/{total}
              </p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <div className="flex items-center justify-end gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                {date}
              </div>
              <div className="mt-1">
                {Math.floor(plannedMin / 60)}h {plannedMin % 60}m {t("planned")}
              </div>
            </div>
          </div>
          <Progress value={pct} className="mt-4 h-2" />
        </div>

        {total === 0 ? (
          <div className="panel p-10 text-center text-sm text-muted-foreground">{t("routineEmpty")}</div>
        ) : (
          <ul className="space-y-2">
            {routine.activities.map((a) => {
              const dur = minutesBetween(a.start, a.end);
              return (
                <li key={a.id} className={cn("panel flex items-start gap-3 p-4", a.done && "opacity-60")}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={a.done}
                    onClick={() => toggleRoutineActivity(date, a.id)}
                    aria-label={a.title}
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border transition-colors",
                      a.done && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {a.done && <Check className="h-3.5 w-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-primary">
                        {a.start}
                        {a.end ? `–${a.end}` : ""}
                      </span>
                      <span className={cn("font-medium", a.done && "line-through")}>{a.title}</span>
                      <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {label(CATEGORIES.find((c) => c.id === a.category) ?? CATEGORIES[5]!)}
                      </span>
                      {a.priority === "high" && (
                        <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] uppercase text-primary">
                          {label(PRIORITIES[2]!)}
                        </span>
                      )}
                    </div>
                    {a.note && <p className="mt-1 text-sm text-muted-foreground">{a.note}</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {dur && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => timer.startFocus({ focusMin: dur, presetId: "custom" })}
                      >
                        {dur}m
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={() => removeRoutineActivity(date, a.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="panel p-5">
          <p className="label-xs">{t("dayReflection")}</p>
          <Textarea
            value={routine.reflection}
            onChange={(e) => setRoutineReflection(date, e.target.value)}
            placeholder={t("reflectionHint")}
            className="mt-3 min-h-[90px]"
          />
        </div>
      </div>
    </div>
  );
}
