import { heatmapData, trendData } from "@/lib/stats";
import type { Session } from "@/lib/types";
import { cn } from "@/lib/utils";

export function FocusCalendar({ sessions }: { sessions: Session[] }) {
  const cells = heatmapData(sessions);
  const level = (m: number) => (m === 0 ? 0 : m < 25 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4);
  const classes = [
    "bg-muted",
    "bg-primary/25",
    "bg-primary/50",
    "bg-primary/75",
    "bg-primary",
  ];

  return (
    <section className="panel p-5">
      <p className="label-xs">Focus calendar</p>
      <div className="mt-4 overflow-x-auto">
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {cells.map((c) => (
            <div
              key={c.key}
              title={`${c.key} · ${c.minutes} min`}
              className={cn("h-3.5 w-3.5 rounded-[3px]", classes[level(c.minutes)])}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        Less
        {classes.map((c) => (
          <span key={c} className={cn("h-3 w-3 rounded-[3px]", c)} />
        ))}
        More
      </div>
    </section>
  );
}

export function FocusChart({ sessions, days = 7 }: { sessions: Session[]; days?: number }) {
  const data = trendData(sessions, days);
  const max = Math.max(60, ...data.map((d) => d.minutes));

  return (
    <section className="panel p-5">
      <p className="label-xs">Focus trend</p>
      <div className="mt-6 flex h-44 items-end gap-2">
        {data.map((d, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <span className="text-[10px] tabular-nums text-muted-foreground">
              {d.minutes > 0 ? `${d.minutes}m` : ""}
            </span>
            <div
              className="w-full rounded-t-md bg-primary/80 transition-all"
              style={{ height: `${Math.max(2, (d.minutes / max) * 100)}%` }}
            />
            <span className="truncate text-[10px] text-muted-foreground">{d.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
