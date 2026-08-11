import { useEffect, useMemo, useState } from "react";
import { Minimize2, Pause, Play, RotateCcw, Square } from "lucide-react";
import { PRESETS, setScratch, setTimer, useStore } from "@/lib/store";
import { formatMs, useTimer } from "@/lib/timer";
import { useFocusMode } from "@/lib/focus-mode";
import { quoteAt } from "@/lib/quotes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const INTENSITIES = [
  { id: "normal", label: "Normal", hint: "Calm pressure" },
  { id: "focus", label: "Focus", hint: "Timer front and center" },
  { id: "hard", label: "Hard", hint: "Constant time awareness" },
] as const;

function Ring({ progress, urgent }: { progress: number; urgent: boolean }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--border)" strokeWidth="1.5" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={urgent ? "var(--destructive)" : "var(--primary)"}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
        style={{ transition: "stroke-dashoffset 0.3s linear" }}
      />
    </svg>
  );
}

/** Renders the clock with a soft per-digit transition when a character changes. */
function Digits({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline", className)}>
      {value.split("").map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          className={cn("digit-in inline-block", ch === ":" ? "w-[0.42em] text-center opacity-60" : "w-[0.62em] text-center")}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}


export function TimerPanel() {
  const timer = useTimer();
  const state = useStore((s) => s.timer);
  const allTasks = useStore((s) => s.tasks);
  const tasks = allTasks.filter((t) => !t.done);
  const scratch = useStore((s) => s.scratch);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [custom, setCustom] = useState({ focus: 45, break: 10, sessions: 4 });

  useEffect(() => {
    const i = setInterval(() => setQuoteIndex((n) => n + 1), 20000);
    return () => clearInterval(i);
  }, []);

  const task = useStore((s) => s.tasks.find((t) => t.id === s.timer.taskId) ?? null);
  const urgent = timer.remainingMs < 60_000 && timer.remainingMs > 0 && timer.running;
  const nearEnd = timer.remainingMs <= timer.durationMs * 0.15;

  const deadlineInfo = useMemo(() => {
    if (!task?.deadline) return null;
    const [h, m] = task.deadline.split(":").map(Number);
    const d = new Date();
    d.setHours(h ?? 0, m ?? 0, 0, 0);
    let ms = d.getTime() - Date.now();
    if (ms < -12 * 3600_000) ms += 86400000;
    return { ms, label: task.deadline };
  }, [task?.deadline, timer.remainingMs]);

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 -top-10 h-72 glow" />

      <div className="relative mx-auto max-w-3xl text-center">
        <p className="label-xs">
          {state.kind === "focus" ? "Focus session" : "Break"} · {state.sessionIndex}/{state.totalSessions}
        </p>
        <p className="mt-3 text-lg text-muted-foreground sm:text-xl">{quoteAt(quoteIndex)}</p>

        <div className="relative mx-auto mt-8 aspect-square w-full max-w-[22rem] sm:max-w-[26rem]">
          <Ring progress={timer.progress} urgent={urgent} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div
              className={cn(
                "font-mono font-semibold tabular-nums leading-none",
                "text-[clamp(3.2rem,17vw,6.5rem)]",
                urgent && "text-destructive urgent-pulse",
                state.intensity === "hard" && !urgent && "tracking-tight",
              )}
            >
              {formatMs(timer.remainingMs)}
            </div>
            {task && <div className="mt-4 max-w-[70%] truncate text-sm text-muted-foreground">{task.title}</div>}
            {nearEnd && timer.running && (
              <div className="mt-2 text-xs font-semibold uppercase tracking-widest text-warning">
                Final stretch
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {timer.running ? (
            <Button size="lg" className="h-12 min-w-32 gap-2 text-base font-semibold" onClick={timer.pause}>
              <Pause className="h-5 w-5" /> Pause
            </Button>
          ) : (
            <Button size="lg" className="h-12 min-w-32 gap-2 text-base font-semibold" onClick={timer.start}>
              <Play className="h-5 w-5" /> Start
            </Button>
          )}
          <Button size="lg" variant="secondary" className="h-12 gap-2" onClick={timer.reset}>
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
          {timer.running && (
            <Button size="lg" variant="ghost" className="h-12 gap-2" onClick={timer.stopAndLog}>
              <Square className="h-4 w-4" /> Stop
            </Button>
          )}
        </div>
      </div>

      <div className="mx-auto mt-10 grid max-w-5xl gap-4 lg:grid-cols-3">
        <section className="panel p-5 lg:col-span-2">
          <p className="label-xs">Focus mode</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  if (p.id === "custom") {
                    timer.configure({
                      presetId: "custom",
                      focusMin: custom.focus,
                      breakMin: custom.break,
                      totalSessions: custom.sessions,
                    });
                  } else {
                    timer.configure({
                      presetId: p.id,
                      focusMin: p.focus,
                      breakMin: p.break,
                      totalSessions: p.sessions,
                    });
                  }
                }}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-left transition-colors",
                  state.presetId === p.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                <span className="block text-sm font-medium">{p.label}</span>
                <span className="text-xs text-muted-foreground">
                  {p.id === "custom" ? `${custom.focus} / ${custom.break} min` : `${p.focus} / ${p.break} min`}
                </span>
              </button>
            ))}
          </div>

          {state.presetId === "custom" && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {(["focus", "break", "sessions"] as const).map((k) => (
                <label key={k} className="block">
                  <span className="label-xs">{k}</span>
                  <Input
                    type="number"
                    min={1}
                    value={custom[k]}
                    onChange={(e) => {
                      const v = Math.max(1, Number(e.target.value) || 1);
                      const next = { ...custom, [k]: v };
                      setCustom(next);
                      timer.configure({
                        presetId: "custom",
                        focusMin: next.focus,
                        breakMin: next.break,
                        totalSessions: next.sessions,
                      });
                    }}
                    className="mt-1"
                  />
                </label>
              ))}
            </div>
          )}

          <p className="label-xs mt-6">Pressure level</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {INTENSITIES.map((i) => (
              <button
                key={i.id}
                onClick={() => setTimer({ intensity: i.id })}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  state.intensity === i.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                <span className="block text-sm font-medium">{i.label}</span>
                <span className="text-[11px] text-muted-foreground">{i.hint}</span>
              </button>
            ))}
          </div>

          <p className="label-xs mt-6">Working on</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              onClick={() => setTimer({ taskId: null })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs transition-colors",
                !state.taskId ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
              )}
            >
              No task
            </button>
            {tasks.slice(0, 8).map((t) => (
              <button
                key={t.id}
                onClick={() => setTimer({ taskId: t.id })}
                className={cn(
                  "max-w-52 truncate rounded-full border px-3 py-1.5 text-xs transition-colors",
                  state.taskId === t.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                {t.title}
              </button>
            ))}
            {tasks.length === 0 && (
              <span className="text-xs text-muted-foreground">
                No open tasks yet — create one in Tasks to link your sessions.
              </span>
            )}
          </div>
        </section>

        <div className="space-y-4">
          {task && (
            <section className="panel p-5">
              <p className="label-xs">Pressure</p>
              <p className="mt-2 font-display text-lg font-semibold">
                YOU HAVE {task.estimateMin} MINUTES.
              </p>
              {task.goal && <p className="mt-1 text-sm text-muted-foreground">Goal: {task.goal}</p>}
              {deadlineInfo && (
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="label-xs">Time remaining</span>
                    <span
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        deadlineInfo.ms < 15 * 60000 && "text-destructive",
                      )}
                    >
                      {deadlineInfo.ms > 0 ? formatMs(deadlineInfo.ms) : "OVERDUE"}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        deadlineInfo.ms < 15 * 60000 ? "bg-destructive" : "bg-primary",
                      )}
                      style={{
                        width: `${Math.max(0, Math.min(100, (deadlineInfo.ms / (task.estimateMin * 60000)) * 100))}%`,
                      }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-muted-foreground">Deadline {deadlineInfo.label}</p>
                </div>
              )}
            </section>
          )}

          <section className="panel p-5">
            <p className="label-xs">Quick note</p>
            <textarea
              value={scratch}
              onChange={(e) => setScratch(e.target.value)}
              placeholder="Dump a thought without leaving the timer…"
              className="mt-2 h-40 w-full resize-none rounded-lg border border-border bg-background/60 p-3 text-sm outline-none focus:border-primary"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">Saved automatically on this device.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
