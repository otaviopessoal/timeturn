import { useStore } from "@/lib/store";
import { fmtMinutes } from "@/lib/stats";
import { cn } from "@/lib/utils";

export function SessionHistory({ limit = 20 }: { limit?: number }) {
  const all = useStore((s) => s.sessions);
  const sessions = all.filter((x) => x.kind === "focus").slice(0, limit);

  return (
    <section className="panel p-5">
      <p className="label-xs">Focus session history</p>
      {sessions.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No sessions recorded yet. Start a timer and it will show up here.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <div className="w-16 shrink-0 text-xs text-muted-foreground">
                {new Date(s.startedAt).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}
                <div className="font-mono">
                  {new Date(s.startedAt).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm">{s.taskTitle}</div>
                <div className="text-xs text-muted-foreground">
                  planned {fmtMinutes(s.plannedMin)} · actual {fmtMinutes(s.actualMin)}
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider",
                  s.status === "completed" ? "border-success/50 text-success" : "border-warning/50 text-warning",
                )}
              >
                {s.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
