import { createFileRoute } from "@tanstack/react-router";
import { NotesManager } from "@/components/NotesManager";

export const Route = createFileRoute("/notes")({
  head: () => ({
    meta: [
      { title: "Notes — TIME TURN" },
      { name: "description", content: "A fast, local notepad for ideas captured during your focus sessions." },
      { property: "og:title", content: "Notes — TIME TURN" },
      { property: "og:description", content: "Simple pinned, searchable notes that autosave on your device." },
    ],
  }),
  component: NotesPage,
});

function NotesPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">Notes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Capture it now, deal with it after the timer.</p>
      </header>
      <NotesManager />
    </div>
  );
}
