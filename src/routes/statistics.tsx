import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FocusCalendar, FocusChart } from "@/components/FocusCharts";
import { SessionHistory } from "@/components/SessionHistory";
import { useAppState } from "@/lib/store";
import { RANGES, fmtMinutes, focusMinutes, focusScore, focusStreak, insights, sessionsInRange } from "@/lib/stats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/statistics")({
  head: () => ({
    meta: [
      { title: "Focus Statistics — TIME TURN" },
      {
        name: "description",
        content: "Refine your workflow with insights about your productivity patterns, streaks and focus score.",
      },
      { property: "og:title", content: "Focus Statistics — TIME TURN" },
      { property: "og:description", content: "Focus time, streaks, heatmap calendar and real productivity insights." },
    ],
  }),
  component: StatisticsPage,
});

function StatisticsPage() {
  const state = useAppState();
  const [rangeId, setRangeId] = useState<string>("week");
  const range = RANGES.find((r) => r.id === rangeId) ?? RANGES[1]!;
  const scoped = sessionsInRange(state.sessions, range.days);
  const focus = scoped.filter((s) => s.kind === "focus");
  const completed = focus.filter((s) => s.status === "completed").length;
  const outside = focus.filter((s) => s.actualMin < s.plannedMin * 0.9).length;
  const tasksDone = state.tasks.filter(
    (t) => t.done && (range.days > 3650 || (t.completedAt ?? 0) >= Date.now() - range.days * 86400000),
  ).length;
  const { score, parts } = focusScore(state);
  const tips = insights(state);

  const cards = [
    { label: "Current streak", value: `${focusStreak(state.sessions)} days` },
    { label: "Focus time", value: fmtMinutes(focusMinutes(focus)) },
    { label: "Focus score", value: `${score}%` },
    { label: "Tasks completed", value: String(tasksDone) },
    { label: "Sessions completed", value: String(completed) },
    { label: "Sessions outside target", value: String(outside) },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Focus Statistics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Refine your workflow with insights about your productivity patterns.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <button
            key={r.id}
            onClick={() => setRangeId(r.id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              rangeId === r.id ? "border-primary bg-primary/10" : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="panel p-4">
            <p className="label-xs">{c.label}</p>
            <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <FocusChart sessions={state.sessions} days={range.days <= 7 ? 7 : 14} />
        <FocusCalendar sessions={state.sessions} />
      </div>

      <section className="panel p-5">
        <p className="label-xs">Focus score: {score}</p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${score}%` }} />
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {parts.length === 0 && (
            <li className="text-sm text-muted-foreground">
              Complete your first focus session to unlock your score.
            </li>
          )}
          {parts.map((p) => (
            <li key={p.label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">{p.label}</span>
              <span className="tabular-nums">{p.value}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel p-5">
        <p className="label-xs">Productivity insights</p>
        {tips.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Insights appear once you have recorded focus sessions — nothing is invented.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {tips.map((t) => (
              <li key={t} className="flex gap-2 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {t}
              </li>
            ))}
          </ul>
        )}
      </section>

      <SessionHistory limit={30} />
    </div>
  );
}
