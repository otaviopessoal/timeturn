import { createFileRoute } from "@tanstack/react-router";
import { SomedayManager } from "@/components/SomedayManager";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/someday")({
  head: () => ({
    meta: [
      { title: "Want to Do — TIME TURN" },
      {
        name: "description",
        content: "A no-date list of things you want to do or remember, with AI help.",
      },
      { property: "og:title", content: "Want to Do — TIME TURN" },
      {
        property: "og:description",
        content: "Jot it down now, no dates, no pressure — AI helps you organize it.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SomedayPage,
});

function SomedayPage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-6xl space-y-6 fade-up">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("navSomeday")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("somedaySubtitle")}</p>
      </header>
      <SomedayManager />
    </div>
  );
}
