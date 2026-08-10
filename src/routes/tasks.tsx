import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { addTask, useStore } from "@/lib/store";
import { TaskCard } from "@/components/TaskCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Priority } from "@/lib/types";

export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks — TIME TURN" },
      {
        name: "description",
        content: "Create tasks with estimates, deadlines and priority, then start a focus timer straight from them.",
      },
      { property: "og:title", content: "Tasks — TIME TURN" },
      { property: "og:description", content: "Tasks with estimates, deadlines and one-click focus sessions." },
    ],
  }),
  component: TasksPage,
});

const TABS = ["Today", "Upcoming", "Completed"] as const;

function TasksPage() {
  const tasks = useStore((s) => s.tasks);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Today");
  const [form, setForm] = useState({
    title: "",
    priority: "medium" as Priority,
    estimateMin: 25,
    deadline: "",
    goal: "",
  });

  const today = new Date();
  const isToday = (ts: number) => new Date(ts).toDateString() === today.toDateString();

  const list = tasks.filter((t) =>
    tab === "Completed" ? t.done : tab === "Today" ? !t.done && (isToday(t.createdAt) || !!t.deadline) : !t.done && !t.deadline && !isToday(t.createdAt),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Tasks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Define the work, define the time. Then let the clock do the pushing.
        </p>
      </header>

      <form
        className="panel grid gap-3 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          addTask({
            title: form.title.trim(),
            priority: form.priority,
            estimateMin: Math.max(1, form.estimateMin),
            deadline: form.deadline || null,
            goal: form.goal.trim(),
          });
          setForm({ title: "", priority: "medium", estimateMin: 25, deadline: "", goal: "" });
        }}
      >
        <Input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="What are you working on?"
          className="h-11"
        />
        <div className="grid gap-3 sm:grid-cols-4">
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
            <span className="label-xs">Estimate (min)</span>
            <Input
              type="number"
              min={1}
              value={form.estimateMin}
              onChange={(e) => setForm({ ...form, estimateMin: Number(e.target.value) || 1 })}
              className="mt-1"
            />
          </label>
          <label className="block">
            <span className="label-xs">Deadline</span>
            <Input
              type="time"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="mt-1"
            />
          </label>
          <label className="block">
            <span className="label-xs">Goal</span>
            <Input
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              placeholder="Finish the cut"
              className="mt-1"
            />
          </label>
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
              tab === t ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {list.length === 0 ? (
          <p className="panel p-10 text-center text-sm text-muted-foreground">
            Nothing here yet.
          </p>
        ) : (
          list.map((t) => <TaskCard key={t.id} task={t} />)
        )}
      </div>
    </div>
  );
}
