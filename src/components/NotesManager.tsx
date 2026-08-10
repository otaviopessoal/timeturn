import { useMemo, useState } from "react";
import { Pin, Plus, Search, Trash2 } from "lucide-react";
import { addNote, removeNote, updateNote, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function NotesManager() {
  const notes = useStore((s) => s.notes);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  }, [notes, query]);

  const activeId = selected && notes.some((n) => n.id === selected) ? selected : filtered[0]?.id ?? null;
  const active = notes.find((n) => n.id === activeId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <div className="panel flex max-h-[70vh] flex-col p-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes"
              className="pl-9"
            />
          </div>
          <Button size="icon" aria-label="New note" onClick={() => setSelected(addNote())}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No notes yet.</p>
          )}
          {filtered.map((n) => (
            <button
              key={n.id}
              onClick={() => setSelected(n.id)}
              className={cn(
                "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                n.id === activeId ? "border-primary bg-primary/10" : "border-transparent hover:bg-accent",
              )}
            >
              <div className="flex items-center gap-2">
                {n.pinned && <Pin className="h-3 w-3 shrink-0 text-primary" />}
                <span className="truncate text-sm font-medium">{n.title || "Untitled note"}</span>
              </div>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {n.body.slice(0, 60) || "Empty"}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="panel flex min-h-[50vh] flex-col p-5">
        {active ? (
          <>
            <div className="flex items-center gap-2">
              <Input
                value={active.title}
                onChange={(e) => updateNote(active.id, { title: e.target.value })}
                className="border-0 bg-transparent px-0 font-display text-lg font-semibold shadow-none focus-visible:ring-0"
              />
              <Button
                size="icon"
                variant={active.pinned ? "default" : "ghost"}
                aria-label="Pin note"
                onClick={() => updateNote(active.id, { pinned: !active.pinned })}
              >
                <Pin className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Delete note" onClick={() => removeNote(active.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <textarea
              value={active.body}
              onChange={(e) => updateNote(active.id, { body: e.target.value })}
              placeholder="Write freely…"
              className="mt-3 min-h-[45vh] flex-1 resize-none rounded-lg border border-border bg-background/60 p-4 text-sm leading-relaxed outline-none focus:border-primary"
            />
            <p className="mt-2 text-[11px] text-muted-foreground">
              Autosaved · {new Date(active.updatedAt).toLocaleString()}
            </p>
          </>
        ) : (
          <div className="m-auto text-center text-sm text-muted-foreground">
            Select a note or create a new one.
          </div>
        )}
      </div>
    </div>
  );
}
