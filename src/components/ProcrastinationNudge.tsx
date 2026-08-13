import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Compass, Play } from "lucide-react";
import { getState, useStore } from "@/lib/store";
import { suggestInterest } from "@/lib/interests";
import { useTimer } from "@/lib/timer";
import { Button } from "@/components/ui/button";

/**
 * Suggests something the user themselves said they wanted to do, whenever the
 * timer is idle and no task is being worked on. Suggests — never blocks.
 */
export function ProcrastinationNudge() {
  const timer = useTimer();
  const interests = useStore((s) => s.interests);
  const tasks = useStore((s) => s.tasks);
  const sessions = useStore((s) => s.sessions);
  const taskId = useStore((s) => s.timer.taskId);
  const navigate = useNavigate();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState(false);

  const openTasks = tasks.filter((t) => !t.done);
  const idle = !timer.running && !taskId;

  const suggestion = useMemo(
    () => (idle ? suggestInterest(getState(), skipped) : null),
    // sessions/interests changes should re-evaluate the pick
    [idle, skipped, interests, sessions],
  );

  if (dismissed || !idle || !suggestion) return null;

  return (
    <section className="panel pop-in relative overflow-hidden p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
      <p className="label-xs flex items-center gap-1.5 text-warning">
        <Compass className="h-3.5 w-3.5" />
        {openTasks.length ? "Use your time" : "You're not working on anything"}
      </p>
      <h2 className="mt-3 font-display text-xl font-bold tracking-tight">
        Instead of scrolling, {suggestion.category.toLowerCase()}:{" "}
        <span className="text-primary">{suggestion.name}</span>
      </h2>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        {suggestion.description
          ? suggestion.description
          : `You put ${suggestion.name} on your interests list. Want to give it ${suggestion.defaultMin} focused minutes?`}
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          className="gap-1.5 font-semibold"
          onClick={() =>
            timer.startFocus({ focusMin: suggestion.defaultMin, interestId: suggestion.id, taskId: null })
          }
        >
          <Play className="h-4 w-4" /> Start {suggestion.defaultMin} min session
        </Button>
        <Button variant="secondary" onClick={() => setSkipped((s) => [...s, suggestion.id])}>
          Not now
        </Button>
        {openTasks.length > 0 && (
          <Button variant="ghost" onClick={() => navigate({ to: "/tasks" })}>
            Return to task
          </Button>
        )}
        <Button variant="ghost" className="text-muted-foreground" onClick={() => setDismissed(true)}>
          Hide
        </Button>
      </div>
    </section>
  );
}
