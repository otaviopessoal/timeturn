import { createFileRoute } from "@tanstack/react-router";
import { RoutinePlanner } from "@/components/RoutinePlanner";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/routine")({
  head: () => ({
    meta: [
      { title: "Routine — TIME TURN" },
      {
        name: "description",
        content: "Plan your day hour by hour: build a custom routine, track what you finished and reflect on it.",
      },
      { property: "og:title", content: "Routine — TIME TURN" },
      { property: "og:description", content: "A personal daily planner with time blocks, progress and reflection." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoutinePage,
});

function RoutinePage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("navRoutine")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("routineSubtitle")}</p>
      </header>
      <RoutinePlanner />
    </div>
  );
}
