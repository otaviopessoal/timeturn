import { createFileRoute } from "@tanstack/react-router";
import { HabitTracker } from "@/components/HabitTracker";

export const Route = createFileRoute("/habits")({
  head: () => ({
    meta: [
      { title: "Habits — TIME TURN" },
      {
        name: "description",
        content: "Track weekly habits, streaks and completion rate alongside your focus sessions.",
      },
      { property: "og:title", content: "Habits — TIME TURN" },
      { property: "og:description", content: "Weekly habit tracker with streaks and progress dashboard." },
    ],
  }),
  component: HabitsPage,
});

function HabitsPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Habits</h1>
        <p className="mt-1 text-sm text-muted-foreground">Small repeated actions build the pressure-proof version of you.</p>
      </header>
      <HabitTracker />
    </div>
  );
}
