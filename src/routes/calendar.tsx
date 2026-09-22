import { createFileRoute } from "@tanstack/react-router";
import { CalendarBoard } from "@/components/CalendarBoard";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Calendar — TIME TURN" },
      {
        name: "description",
        content:
          "Plan appointments, see task deadlines, routine blocks and finished focus sessions on one calendar.",
      },
      { property: "og:title", content: "Calendar — TIME TURN" },
      {
        property: "og:description",
        content: "Appointments, deadlines, routine and focus history in a single clean calendar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-6xl space-y-6 fade-up">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("navCalendar")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("calSubtitle")}</p>
      </header>
      <CalendarBoard />
    </div>
  );
}
