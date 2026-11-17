import { getUserAiKey } from "@/lib/user-ai-key";
import { useState } from "react";
import { Flame, Plus, Trash2 } from "lucide-react";
import { addHabit, removeHabit, toggleHabitDay, useStore } from "@/lib/store";
import { bestHabitStreak, dayKey, habitStreak, weekDays } from "@/lib/stats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { VoiceAiPanel } from "@/components/VoiceAiPanel";
import { organizeHabits } from "@/lib/ai.functions";
import { useLang } from "@/lib/i18n";

const ICONS = ["📚", "🏃", "💧", "🧘", "🌅", "💻", "🎯", "🚫"];

export function HabitTracker() {
  const habits = useStore((s) => s.habits);
  const days = weekDays();
  const todayKey = dayKey(new Date());

  const [name, setName] = useState("");
  const [icon, setIcon] = useState(ICONS[0]!);
  const [frequency, setFrequency] = useState(7);
  const [goal, setGoal] = useState("");
  const lang = useLang();
  const runAi = async (text: string) => {
    const { items } = await organizeHabits({ data: { apiKey: getUserAiKey(), text, lang } });
    for (const it of items)
      addHabit({ name: it.name, icon: it.icon || "🎯", frequency: Math.min(7, Math.max(1, Math.round(it.frequency))), goal: it.goal });
    return items.length;
  };

  const weekTotal = habits.length * 7;
  const weekDone = habits.reduce(
    (a, h) => a + days.filter((d) => h.log[dayKey(d)]).length,
    0,
  );
  const todayDone = habits.filter((h) => h.log[todayKey]).length;
  const currentStreak = habits.length ? Math.max(...habits.map(habitStreak)) : 0;
  const best = bestHabitStreak(habits);
  const weekPct = weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0;

  const cards = [
    { label: "Completed today", value: String(todayDone) },
    { label: "In progress", value: String(Math.max(0, habits.length - todayDone)) },
    { label: "Current streak", value: `${currentStreak} days` },
    { label: "Best streak", value: `${best} days` },
    { label: "Weekly progress", value: `${weekPct}%` },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="panel p-4">
            <p className="label-xs">{c.label}</p>
            <p className="mt-1.5 font-display text-2xl font-semibold">{c.value}</p>
          </div>
        ))}
      </div>

      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="label-xs">Weekly progress</p>
          <span className="text-sm text-muted-foreground">
            {weekDone} / {weekTotal} habit check-ins
          </span>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${weekPct}%` }} />
        </div>
      </section>

      <section className="panel overflow-x-auto p-5">
        {habits.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No habits yet. Add your first one below.
          </p>
        ) : (
          <table className="w-full min-w-[520px] border-collapse">
            <thead>
              <tr>
                <th className="label-xs pb-3 text-left">Habit</th>
                {days.map((d) => (
                  <th key={d.toISOString()} className="label-xs pb-3 text-center">
                    {d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3)}
                  </th>
                ))}
                <th className="label-xs pb-3 text-center">Streak</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {habits.map((h) => (
                <tr key={h.id} className="border-t border-border">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{h.icon}</span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{h.name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {h.frequency}x / week{h.goal ? ` · ${h.goal}` : ""}
                        </div>
                      </div>
                    </div>
                  </td>
                  {days.map((d) => {
                    const k = dayKey(d);
                    const done = !!h.log[k];
                    return (
                      <td key={k} className="py-3 text-center">
                        <button
                          onClick={() => toggleHabitDay(h.id, k)}
                          aria-label={`${h.name} ${k}`}
                          className={cn(
                            "h-7 w-7 rounded-md border text-xs transition-all active:scale-95",
                            done
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border hover:border-primary",
                            k === todayKey && !done && "ring-1 ring-primary/40",
                          )}
                        >
                          {done ? "✓" : ""}
                        </button>
                      </td>
                    );
                  })}
                  <td className="py-3 text-center text-sm">
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Flame className="h-3.5 w-3.5" />
                      {habitStreak(h)}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <Button size="icon" variant="ghost" aria-label="Delete habit" onClick={() => removeHabit(h.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <VoiceAiPanel
        title={lang === "pt" ? "Fale ou escreva seus hábitos — a IA organiza" : "Speak or type your habits — AI organizes them"}
        placeholder={lang === "pt" ? "Ex.: beber 2L de água todo dia, correr 3x por semana…" : "E.g. drink 2L of water daily, run 3x a week…"}
        run={runAi}
      />

      <form
        className="panel grid gap-3 p-5 sm:grid-cols-[auto_1fr_auto_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          addHabit({ name: name.trim(), icon, frequency, goal });
          setName("");
          setGoal("");
        }}
      >
        <select
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-2 text-lg"
          aria-label="Habit icon"
        >
          {ICONS.map((i) => (
            <option key={i} value={i}>
              {i}
            </option>
          ))}
        </select>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit (e.g. Read 5 pages)" />
        <Input
          type="number"
          min={1}
          max={7}
          value={frequency}
          onChange={(e) => setFrequency(Math.min(7, Math.max(1, Number(e.target.value) || 1)))}
          className="sm:w-24"
          aria-label="Times per week"
        />
        <Input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Goal (optional)" />
        <Button type="submit" className="gap-1.5">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>
    </div>
  );
}
