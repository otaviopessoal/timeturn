import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { TimerPanel } from "@/components/TimerPanel";
import { SoundPlayer } from "@/components/SoundPlayer";
import { SessionHistory } from "@/components/SessionHistory";
import { useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TIME TURN — Focus Timer for Procrastinators" },
      {
        name: "description",
        content:
          "Turn tasks into timed focus sessions. Don't wait for pressure — create it with TIME TURN's timer, deadlines and stats.",
      },
      { property: "og:title", content: "TIME TURN — Focus Timer for Procrastinators" },
      {
        property: "og:description",
        content: "Turn tasks into timed focus sessions with real pressure, streaks and insights.",
      },
    ],
  }),
  component: FocusPage,
});

function greeting(name: string) {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${name}.`;
}

function CompletionOverlay() {
  const timer = useTimer();
  useEffect(() => {
    if (!timer.justFinished) return;
    const t = setTimeout(() => timer.dismissFinished(), 8000);
    return () => clearTimeout(t);
  }, [timer]);

  if (!timer.justFinished) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-6 backdrop-blur">
      <div className="panel pop-in max-w-sm p-8 text-center">
        <p className="label-xs">{timer.justFinished.kind === "focus" ? "Well done" : "Break over"}</p>
        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
          {timer.justFinished.kind === "focus" ? "FOCUS SESSION COMPLETE" : "BREAK COMPLETE"}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {timer.justFinished.kind === "focus"
            ? "Logged to your statistics. Take the break, then go again."
            : "Back to work — the clock is running."}
        </p>
        <Button className="mt-6 w-full" onClick={timer.dismissFinished}>
          Continue
        </Button>
      </div>
    </div>
  );
}

function FocusPage() {
  const userName = useStore((s) => s.userName);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-[0.2em]">TIME TURN</h1>
        <p className="mt-1 text-sm text-muted-foreground">{greeting(userName ?? "there")}</p>
      </div>

      <TimerPanel />

      <div className="grid gap-4 lg:grid-cols-2">
        <SoundPlayer />
        <SessionHistory limit={6} />
      </div>

      <CompletionOverlay />
    </div>
  );
}
