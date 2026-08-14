import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown, Play } from "lucide-react";
import { TimerPanel } from "@/components/TimerPanel";
import { SoundPlayer } from "@/components/SoundPlayer";
import { SessionHistory } from "@/components/SessionHistory";
import { ProcrastinationNudge } from "@/components/ProcrastinationNudge";
import { useStore } from "@/lib/store";
import { useTimer } from "@/lib/timer";
import { useFocusMode } from "@/lib/focus-mode";
import { useLang, useT, localeFor } from "@/lib/i18n";
import { quoteAt } from "@/lib/quotes";
import { cn } from "@/lib/utils";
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

function useGreeting(name: string) {
  const t = useT();
  const h = new Date().getHours();
  const part = h < 12 ? t("goodMorning") : h < 18 ? t("goodAfternoon") : t("goodEvening");
  return `${part}, ${name}.`;
}

function CompletionOverlay() {
  const timer = useTimer();
  const t = useT();
  useEffect(() => {
    if (!timer.justFinished) return;
    const id = setTimeout(() => timer.dismissFinished(), 8000);
    return () => clearTimeout(id);
  }, [timer]);

  if (!timer.justFinished) return null;
  const focus = timer.justFinished.kind === "focus";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-6 backdrop-blur">
      <div className="panel pop-in max-w-sm p-8 text-center">
        <p className="label-xs">{focus ? t("wellDone") : t("breakOver")}</p>
        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
          {focus ? t("focusComplete") : t("breakComplete")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {focus ? t("focusCompleteBody") : t("breakCompleteBody")}
        </p>
        <Button className="mt-6 w-full" onClick={timer.dismissFinished}>
          {t("continueLabel")}
        </Button>
      </div>
    </div>
  );
}

/** Big ambient clock shown before any session begins. */
function ClockHero({ onOpenWorkspace }: { onOpenWorkspace: () => void }) {
  const timer = useTimer();
  const t = useT();
  const lang = useLang();
  const hour12 = useStore((s) => s.settings.hour12);
  const userName = useStore((s) => s.userName);
  const greeting = useGreeting(userName ?? "there");
  const [now, setNow] = useState(() => new Date());
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000);
    const q = setInterval(() => setQuoteIndex((n) => n + 1), 20000);
    return () => {
      clearInterval(i);
      clearInterval(q);
    };
  }, []);

  const locale = localeFor(lang);

  return (
    <section className="clock-enter flex min-h-[calc(100vh-11rem)] flex-col items-center justify-center text-center">
      <p className="label-xs text-foreground/60">{greeting}</p>
      <div className="mt-4 font-mono text-[clamp(4rem,17vw,10rem)] font-semibold leading-none tabular-nums tracking-tight drop-shadow-[0_8px_40px_rgba(0,0,0,0.55)]">
        {now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12 })}
      </div>
      <div className="mt-4 text-lg text-foreground/70 sm:text-xl">
        {now.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" })}
      </div>
      <p className="mt-8 max-w-md text-sm text-muted-foreground">{quoteAt(quoteIndex)}</p>

      <div className="mt-10 flex flex-col items-center gap-3">
        <Button
          size="lg"
          className="h-14 min-w-56 gap-2 text-base font-semibold tracking-wide"
          onClick={timer.start}
        >
          <Play className="h-5 w-5" /> {t("startFocus").toUpperCase()}
        </Button>
        <button
          onClick={onOpenWorkspace}
          className="flex items-center gap-1 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("openWorkspace")} <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}

function FocusPage() {
  const timer = useTimer();
  const t = useT();
  const { immersive } = useFocusMode();
  const [workspace, setWorkspace] = useState(false);

  const engaged = timer.running || timer.remainingMs !== timer.durationMs;
  const clockMode = !engaged && !workspace;

  useEffect(() => {
    if (engaged) setWorkspace(false);
  }, [engaged]);

  if (clockMode) {
    return (
      <div className="mx-auto max-w-6xl">
        <ClockHero onOpenWorkspace={() => setWorkspace(true)} />
        <CompletionOverlay />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 fade-up">
      <div
        className={cn(
          "text-center transition-all duration-700 ease-out",
          immersive && "pointer-events-none max-h-0 -translate-y-2 overflow-hidden opacity-0",
        )}
      >
        <h1 className="font-display text-3xl font-bold tracking-[0.2em]">TIME TURN</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("tagline")}</p>
      </div>

      <TimerPanel />

      <div
        className={cn(
          "transition-all duration-700 ease-out",
          immersive && "pointer-events-none max-h-0 -translate-y-3 overflow-hidden opacity-0",
        )}
      >
        <ProcrastinationNudge />
      </div>

      <div
        className={cn(
          "grid gap-4 transition-all duration-700 ease-out lg:grid-cols-2",
          immersive
            ? "pointer-events-none max-h-0 -translate-y-3 overflow-hidden opacity-0"
            : "max-h-[200rem] opacity-100",
        )}
      >
        <SoundPlayer />
        <SessionHistory limit={6} />
      </div>

      {!engaged && (
        <div className="flex justify-center">
          <Button variant="ghost" className="text-xs uppercase tracking-[0.2em]" onClick={() => setWorkspace(false)}>
            {t("backToClock")}
          </Button>
        </div>
      )}

      <CompletionOverlay />
    </div>
  );
}
