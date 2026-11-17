import { getUserAiKey } from "@/lib/user-ai-key";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarClock, Hourglass, Plus } from "lucide-react";
import { addTask, useStore } from "@/lib/store";
import { TaskCard } from "@/components/TaskCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { EstimateUnit, Priority } from "@/lib/types";
import { VoiceAiPanel } from "@/components/VoiceAiPanel";
import { organizeTasks } from "@/lib/ai.functions";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — TIME TURN" },
      {
        name: "description",
        content:
          "Real work with real pressure: set a deadline, an estimated time, or both — then start a focus session on it.",
      },
      { property: "og:title", content: "Tasks — TIME TURN" },
      {
        property: "og:description",
        content: "Deadlines, estimated time and tracked focus minutes for the work that has to ship.",
      },
    ],
  }),
  component: TasksPage,
});

const TABS = ["Today", "Upcoming", "Completed"] as const;

const UNIT_MINUTES: Record<EstimateUnit, number> = { min: 1, hour: 60, day: 8 * 60 };

const emptyForm = {
  title: "",
  priority: "medium" as Priority,
  useEstimate: false,
  estimateValue: 25,
  estimateUnit: "min" as EstimateUnit,
  useDeadline: false,
  deadlineAt: "",
  goal: "",
};

function TasksPage() {
  const tasks = useStore((s) => s.tasks);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Today");
  const [form, setForm] = useState(emptyForm);
  const lang = useLang();
  const runAi = async (text: string) => {
    const d = new Date();
    const now = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const { items } = await organizeTasks({ data: { apiKey: getUserAiKey(), text, lang, now } });
    for (const it of [...items].reverse()) {
      const dl = it.deadline ? new Date(it.deadline).getTime() : null;
      const est = it.estimateMin && it.estimateMin > 0 ? Math.round(it.estimateMin) : null;
      addTask({
        title: it.title,
        priority: it.priority,
        estimateMin: est,
        estimateValue: est,
        estimateUnit: "min",
        deadline: null,
        deadlineAt: dl && !Number.isNaN(dl) ? dl : null,
        goal: it.goal,
        timeSpentMin: 0,
      });
    }
    return items.length;
  };

  const today = new Date();
  const isToday = (ts: number) => new Date(ts).toDateString() === today.toDateString();
  const dueToday = (ts: number | null) => ts != null && new Date(ts).toDateString() === today.toDateString();

  const list = tasks.filter((t) => {
    if (tab === "Completed") return t.done;
    if (t.done) return false;
    const todayish = isToday(t.createdAt) || dueToday(t.deadlineAt) || (t.deadlineAt ?? 0) < Date.now();
    return tab === "Today" ? todayish : !todayish;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Work that has to get done. Give it a deadline, an estimate, or just start the clock.
        </p>
      </header>

      <VoiceAiPanel
        title={lang === "pt" ? "Fale ou escreva suas tarefas — a IA organiza" : "Speak or type your tasks — AI organizes them"}
        placeholder={lang === "pt" ? "Ex.: entregar relatório até sexta 18h, estudar 1 hora de inglês…" : "E.g. ship the report by Friday 6pm, study English for 1 hour…"}
        run={runAi}
      />

      <form
        className="panel grid gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          const estimateValue = form.useEstimate ? Math.max(1, form.estimateValue) : null;
          const estimateMin = estimateValue != null ? estimateValue * UNIT_MINUTES[form.estimateUnit] : null;
          const deadlineAt =
            form.useDeadline && form.deadlineAt ? new Date(form.deadlineAt).getTime() : null;
          addTask({
            title: form.title.trim(),
            priority: form.priority,
            estimateMin,
            estimateValue,
            estimateUnit: form.estimateUnit,
            deadline: null,
            deadlineAt,
            goal: form.goal.trim(),
            timeSpentMin: 0,
          });
          setForm(emptyForm);
        }}
      >
        <Input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="What needs to be delivered?"
          className="h-11"
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label-xs">Priority</span>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}
              className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="block">
            <span className="label-xs">Goal (optional)</span>
            <Input
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder="Finish the cut"
              className="mt-1"
            />
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div
            className={cn(
              "rounded-xl border p-4 transition-colors",
              form.useDeadline ? "border-primary/60 bg-primary/5" : "border-border",
            )}
          >
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={form.useDeadline}
                onChange={(e) => setForm({ ...form, useDeadline: e.target.checked })}
                className="mt-1 accent-[var(--primary)]"
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <CalendarClock className="h-4 w-4" /> Deadline
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  When do I need to deliver this?
                </span>
              </span>
            </label>
            <Input
              type="datetime-local"
              disabled={!form.useDeadline}
              value={form.deadlineAt}
              onChange={(e) => setForm({ ...form, deadlineAt: e.target.value })}
              className="mt-3 disabled:opacity-50"
            />
          </div>

          <div
            className={cn(
              "rounded-xl border p-4 transition-colors",
              form.useEstimate ? "border-primary/60 bg-primary/5" : "border-border",
            )}
          >
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={form.useEstimate}
                onChange={(e) => setForm({ ...form, useEstimate: e.target.checked })}
                className="mt-1 accent-[var(--primary)]"
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <Hourglass className="h-4 w-4" /> Estimated time
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  How long do I think this will take?
                </span>
              </span>
            </label>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Input
                type="number"
                min={1}
                disabled={!form.useEstimate}
                value={form.estimateValue}
                onChange={(e) => setForm({ ...form, estimateValue: Number(e.target.value) || 1 })}
                className="disabled:opacity-50"
              />
              <select
                disabled={!form.useEstimate}
                value={form.estimateUnit}
                onChange={(e) => setForm({ ...form, estimateUnit: e.target.value as EstimateUnit })}
                className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm disabled:opacity-50"
              >
                <option value="min">minutes</option>
                <option value="hour">hours</option>
                <option value="day">days</option>
              </select>
            </div>
          </div>
        </div>

        <Button type="submit" className="gap-1.5 justify-self-start font-semibold">
          <Plus className="h-4 w-4" /> Add task
        </Button>
      </form>

      <div className="flex gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              tab === t
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {list.length === 0 ? (
          <p className="panel p-10 text-center text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          list.map((t) => <TaskCard key={t.id} task={t} />)
        )}
      </div>
    </div>
  );
}
