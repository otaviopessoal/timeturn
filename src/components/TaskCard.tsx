import { Clock, Flag, Play, Trash2 } from "lucide-react";
import type { Task } from "@/lib/types";
import { removeTask, toggleTask } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PRIORITY_STYLES: Record<Task["priority"], string> = {
  high: "border-destructive/50 text-destructive",
  medium: "border-warning/50 text-warning",
  low: "border-border text-muted-foreground",
};

export function TaskCard({ task }: { task: Task }) {
  const timer = useTimer();

  return (
    <article
      className={cn(
        "panel flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center",
        task.done && "opacity-60",
      )}
    >
      <button
        onClick={() => toggleTask(task.id)}
        aria-label={task.done ? "Mark as not done" : "Mark as done"}
        className={cn(
          "grid h-6 w-6 shrink-0 place-items-center rounded-md border transition-colors",
          task.done ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary",
        )}
      >
        {task.done && "✓"}
      </button>

      <div className="min-w-0 flex-1">
        <h3 className={cn("truncate font-medium", task.done && "line-through")}>{task.title}</h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className={cn("rounded-full border px-2 py-0.5 uppercase", PRIORITY_STYLES[task.priority])}>
            <Flag className="mr-1 inline h-3 w-3" />
            {task.priority}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {task.estimateMin} min
          </span>
          {task.deadline && <span>Deadline {task.deadline}</span>}
          {task.goal && <span className="truncate">Goal: {task.goal}</span>}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {!task.done && (
          <Button
            size="sm"
            className="gap-1.5 font-semibold"
            onClick={() => timer.startFocus({ focusMin: task.estimateMin, taskId: task.id })}
          >
            <Play className="h-3.5 w-3.5" /> Start Focus
          </Button>
        )}
        <Button size="icon" variant="ghost" aria-label="Delete task" onClick={() => removeTask(task.id)}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}
