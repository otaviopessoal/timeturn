import { useState } from "react";
import { Zap } from "lucide-react";
import { PRESETS, useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function QuickStart() {
  const allTasks = useStore((s) => s.tasks);
  const tasks = allTasks.filter((t) => !t.done);
  const timer = useTimer();
  const [open, setOpen] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [presetId, setPresetId] = useState("standard");

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[1]!;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-9 gap-2 font-semibold">
          <Zap className="h-4 w-4" />
          <span className="hidden sm:inline">Quick Start</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display tracking-tight">Quick Start</DialogTitle>
          <DialogDescription>Pick a task, pick a mode, and the clock starts.</DialogDescription>
        </DialogHeader>

        <div>
          <p className="label-xs">Task</p>
          <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setTaskId(null)}
              className={cn(
                "w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                taskId === null ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
              )}
            >
              No specific task
            </button>
            {tasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTaskId(t.id)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  taskId === t.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                <span className="block truncate">{t.title}</span>
                <span className="text-xs text-muted-foreground">{t.estimateMin ? `${t.estimateMin} min · ` : ""}{t.priority}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="label-xs">Mode</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PRESETS.filter((p) => p.id !== "custom").map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetId(p.id)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-left transition-colors",
                  presetId === p.id ? "border-primary bg-primary/10" : "border-border hover:bg-accent",
                )}
              >
                <span className="block text-sm font-medium">{p.label}</span>
                <span className="text-xs text-muted-foreground">
                  {p.focus} / {p.break} min
                </span>
              </button>
            ))}
          </div>
        </div>

        <Button
          className="h-11 w-full text-base font-semibold"
          onClick={() => {
            timer.configure({ breakMin: preset.break, totalSessions: preset.sessions });
            timer.startFocus({ focusMin: preset.focus, taskId, presetId: preset.id });
            setOpen(false);
          }}
        >
          Start {preset.focus} minutes
        </Button>
      </DialogContent>
    </Dialog>
  );
}
