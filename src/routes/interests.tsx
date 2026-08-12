import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Play, Plus, Sparkles, Trash2 } from "lucide-react";
import { addInterest, removeInterest, useStore } from "@/lib/store";
import { INTEREST_CATEGORIES, fmtTotal, interestStats } from "@/lib/interests";
import { useTimer } from "@/lib/timer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { InterestCategory, Priority } from "@/lib/types";

export const Route = createFileRoute("/interests")({
  head: () => ({
    meta: [
      { title: "Interests — TIME TURN" },
      {
        name: "description",
        content:
          "Save what you actually want to learn, watch or practice, and turn idle time into a focused session on it.",
      },
      { property: "og:title", content: "Interests — TIME TURN" },
      {
        property: "og:description",
        content: "Your own list of things to learn and practice — one click turns them into a focus session.",
      },
    ],
  }),
  component: InterestsPage,
});

const CATEGORY_TONE: Record<InterestCategory, string> = {
  Learn: "border-primary/40 text-primary",
  Watch: "border-warning/40 text-warning",
  Practice: "border-success/40 text-success",
  Study: "border-border text-foreground/70",
  Personal: "border-border text-muted-foreground",
};

function InterestsPage() {
  const interests = useStore((s) => s.interests);
  const sessions = useStore((s) => s.sessions);
  const timer = useTimer();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<"All" | InterestCategory>("All");
  const [form, setForm] = useState({
    name: "",
    category: "Learn" as InterestCategory,
    description: "",
    defaultMin: 25,
    priority: "medium" as Priority,
  });

  const list = useMemo(
    () => (filter === "All" ? interests : interests.filter((i) => i.category === filter)),
    [interests, filter],
  );

  const startInterest = (id: string, minutes: number) => {
    timer.startFocus({ focusMin: minutes, interestId: id, taskId: null });
    navigate({ to: "/" });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Interests</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Things you want to learn, watch, study or practice. Not tasks, not habits — a better place to put
            the time you would otherwise scroll away.
          </p>
        </div>
        <Button className="gap-1.5 font-semibold" onClick={() => setOpen((v) => !v)}>
          <Plus className="h-4 w-4" /> Add interest
        </Button>
      </header>

      {open && (
        <form
          className="panel pop-in grid gap-3 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return;
            addInterest({
              name: form.name.trim(),
              category: form.category,
              description: form.description.trim(),
              defaultMin: Math.max(1, form.defaultMin),
              priority: form.priority,
            });
            setForm({ name: "", category: "Learn", description: "", defaultMin: 25, priority: "medium" });
            setOpen(false);
          }}
        >
          <Input
            autoFocus
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="What do you want to get into? e.g. After Effects"
            className="h-11"
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="label-xs">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as InterestCategory })}
                className="mt-1 h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
              >
                {INTEREST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label-xs">Session length (min)</span>
              <Input
                type="number"
                min={1}
                value={form.defaultMin}
                onChange={(e) => setForm({ ...form, defaultMin: Number(e.target.value) || 1 })}
                className="mt-1"
              />
            </label>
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
          </div>
          <Input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Description (optional)"
          />
          <Button type="submit" className="justify-self-start font-semibold">
            Save interest
          </Button>
        </form>
      )}

      {interests.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(["All", ...INTEREST_CATEGORIES] as const).map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-sm transition-colors",
                filter === c
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <div className="panel p-12 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-3 font-display text-lg font-semibold tracking-tight">Nothing here yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Add the things you keep saying you want to do. When you have no task running, TIME TURN will offer
            one of them instead of letting the time disappear.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i) => {
            const stats = interestStats(sessions, i.id);
            return (
              <article key={i.id} className="panel pop-in flex flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-base font-bold uppercase tracking-wide">{i.name}</h2>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${i.name}`}
                    onClick={() => removeInterest(i.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <span
                  className={cn(
                    "w-fit rounded-full border px-2 py-0.5 text-[11px] uppercase tracking-wide",
                    CATEGORY_TONE[i.category],
                  )}
                >
                  {i.category}
                </span>
                {i.description && <p className="text-sm text-muted-foreground">{i.description}</p>}
                <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="label-xs">Length</dt>
                    <dd className="mt-0.5 font-mono tabular-nums">{i.defaultMin} min</dd>
                  </div>
                  <div>
                    <dt className="label-xs">Sessions</dt>
                    <dd className="mt-0.5 font-mono tabular-nums">{stats.sessions}</dd>
                  </div>
                  <div>
                    <dt className="label-xs">Total</dt>
                    <dd className="mt-0.5 font-mono tabular-nums">{fmtTotal(stats.totalMin)}</dd>
                  </div>
                </dl>
                <Button className="gap-1.5 font-semibold" onClick={() => startInterest(i.id, i.defaultMin)}>
                  <Play className="h-4 w-4" /> Start session
                </Button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
