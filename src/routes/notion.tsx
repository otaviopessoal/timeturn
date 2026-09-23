import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { BookOpen, Check, Loader2, RefreshCw, Unplug } from "lucide-react";
import {
  completeNotionConnection,
  disconnectNotion,
  listNotionSources,
  notionStatus,
  pullNotionTasks,
  pushNotionTask,
  startNotionConnect,
} from "@/lib/notion.functions";
import { addTask, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notion")({
  head: () => ({
    meta: [
      { title: "Notion sync — TIME TURN" },
      {
        name: "description",
        content:
          "Connect your own Notion workspace to TIME TURN and sync the databases you choose, both ways.",
      },
      { property: "og:title", content: "Notion sync — TIME TURN" },
      {
        property: "og:description",
        content: "Two-way sync between TIME TURN tasks and the Notion databases you pick.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotionPage,
});

function waitForOAuth(popup: Window) {
  return new Promise<string | null>((resolve, reject) => {
    let poll: number | undefined;
    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      if (poll !== undefined) window.clearInterval(poll);
    };
    const onMessage = (event: MessageEvent) => {
      const type = event.data?.type;
      if (
        event.origin !== window.location.origin ||
        event.source !== popup ||
        event.data?.connectorId !== "notion" ||
        (type !== "appUserConnectorOAuthComplete" && type !== "appUserConnectorOAuthFailed")
      )
        return;
      cleanup();
      if (type === "appUserConnectorOAuthComplete") {
        resolve(typeof event.data?.code === "string" ? event.data.code : null);
        return;
      }
      popup.close();
      reject(new Error("Notion authorization failed."));
    };
    window.addEventListener("message", onMessage);
    poll = window.setInterval(() => {
      if (!popup.closed) return;
      cleanup();
      reject(new Error("Window closed before finishing."));
    }, 500);
  });
}

const card = "rounded-2xl border border-border bg-card/70 backdrop-blur-xl p-5";

function NotionPage() {
  const t = useT();
  const qc = useQueryClient();
  const tasks = useStore((s) => s.tasks);

  const status = useServerFn(notionStatus);
  const sources = useServerFn(listNotionSources);
  const start = useServerFn(startNotionConnect);
  const complete = useServerFn(completeNotionConnection);
  const pull = useServerFn(pullNotionTasks);
  const push = useServerFn(pushNotionTask);
  const disconnect = useServerFn(disconnectNotion);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sourceId, setSourceId] = useState<string | null>(null);

  const statusQuery = useQuery({ queryKey: ["notion", "status"], queryFn: () => status({}) });
  const connected = statusQuery.data?.connected ?? false;
  const selected = sourceId ?? statusQuery.data?.sourceId ?? null;

  const sourcesQuery = useQuery({
    queryKey: ["notion", "sources"],
    queryFn: () => sources({}),
    enabled: connected,
  });

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const onConnect = () =>
    run("connect", async () => {
      const popup = window.open("", "time-turn-notion", "width=640,height=760");
      if (!popup) throw new Error("Popup blocked. Allow popups and try again.");
      let code: string | null;
      try {
        const { authorizationUrl } = await start({});
        const completion = waitForOAuth(popup);
        popup.location.href = authorizationUrl;
        code = await completion;
      } catch (e) {
        popup.close();
        throw e;
      }
      if (code) await complete({ data: { code } });
      await qc.invalidateQueries({ queryKey: ["notion"] });
      setNotice(t("notionConnected"));
    });

  const onPull = () =>
    run("pull", async () => {
      if (!selected) return;
      const { tasks: rows } = await pull({ data: { sourceId: selected } });
      let added = 0;
      for (const row of rows) {
        if (tasks.some((task) => task.title === row.title)) continue;
        addTask({
          title: row.title,
          priority: "medium",
          estimateMin: null,
          estimateValue: null,
          estimateUnit: "min",
          deadline: null,
          deadlineAt: row.due ? new Date(row.due).getTime() : null,
          goal: "",
          timeSpentMin: 0,
        });
        added += 1;
      }
      await qc.invalidateQueries({ queryKey: ["notion", "status"] });
      setNotice(`${added} → TIME TURN`);
    });

  const onPush = () =>
    run("push", async () => {
      if (!selected) return;
      const open = tasks.filter((task) => !task.done).slice(0, 25);
      for (const task of open) {
        await push({ data: { sourceId: selected, title: task.title, done: task.done } });
      }
      setNotice(`${open.length} → Notion`);
    });

  const onDisconnect = () =>
    run("disconnect", async () => {
      await disconnect({});
      setSourceId(null);
      await qc.invalidateQueries({ queryKey: ["notion"] });
    });

  return (
    <div className="mx-auto max-w-4xl space-y-6 fade-up">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight">{t("navNotion")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("notionSubtitle")}</p>
      </header>

      <section className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <BookOpen className="h-5 w-5 text-primary" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">
              {connected ? t("notionConnected") : t("notionNotConnected")}
            </div>
            {connected && statusQuery.data?.workspaceName && (
              <div className="text-xs text-muted-foreground">
                {t("notionWorkspace")}: {statusQuery.data.workspaceName}
              </div>
            )}
          </div>
          {connected ? (
            <button
              onClick={onDisconnect}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              <Unplug className="h-4 w-4" />
              {t("notionDisconnect")}
            </button>
          ) : (
            <button
              onClick={onConnect}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              {busy === "connect" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BookOpen className="h-4 w-4" />
              )}
              {t("notionConnect")}
            </button>
          )}
        </div>
      </section>

      {connected && (
        <section className={card}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium">{t("notionPick")}</h2>
              <p className="text-xs text-muted-foreground">{t("notionPickHint")}</p>
            </div>
            <button
              onClick={() => void sourcesQuery.refetch()}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs hover:bg-muted"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", sourcesQuery.isFetching && "animate-spin")} />
              {t("notionRefresh")}
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {(sourcesQuery.data?.sources ?? []).map((s) => (
              <button
                key={s.id}
                onClick={() => setSourceId(s.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                  selected === s.id
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-muted/60",
                )}
              >
                <span
                  className={cn(
                    "grid h-4 w-4 shrink-0 place-items-center rounded border",
                    selected === s.id ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {selected === s.id && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate">{s.title}</span>
              </button>
            ))}
            {sourcesQuery.data && sourcesQuery.data.sources.length === 0 && (
              <p className="text-xs text-muted-foreground">{t("notionPickHint")}</p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={onPull}
              disabled={!selected || busy !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy === "pull" && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("notionPull")}
            </button>
            <button
              onClick={onPush}
              disabled={!selected || busy !== null}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-50 hover:bg-muted"
            >
              {busy === "push" && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("notionPush")}
            </button>
          </div>
        </section>
      )}

      {notice && <p className="text-sm text-primary">{notice}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
