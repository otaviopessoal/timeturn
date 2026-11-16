import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { isLocalMode, leaveLocalMode } from "@/lib/local-mode";
import { updateSettings, useStore } from "@/lib/store";
import { useTimer, formatMs } from "@/lib/timer";
import { useLang, useT, localeFor } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { QuickStart } from "./QuickStart";

function LanguageSwitch() {
  const lang = useLang();
  return (
    <div className="flex items-center rounded-full border border-border bg-surface/70 p-0.5 backdrop-blur">
      {(["en", "pt"] as const).map((l) => (
        <button
          key={l}
          onClick={() => updateSettings({ language: l })}
          aria-pressed={lang === l}
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors",
            lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l === "en" ? "EN" : "PT"}
        </button>
      ))}
    </div>
  );
}


export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(i);
  }, [intervalMs]);
  return now;
}

export function formatClock(d: Date, hour12: boolean) {
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12 });
}

export function HeaderBar() {
  const settings = useStore((s) => s.settings);
  const userName = useStore((s) => s.userName);
  const now = useNow();
  const timer = useTimer();
  const t = useT();
  const locale = localeFor(useLang());
  const [local, setLocal] = useState(false);
  useEffect(() => setLocal(isLocalMode()), []);

  const initials = (userName ?? "?").trim().slice(0, 1).toUpperCase();

  async function exit() {
    if (isLocalMode()) {
      leaveLocalMode();
      return;
    }
    try {
      await supabase.auth.signOut();
    } catch {
      /* backend unreachable — still leave the account screen */
    }
    window.location.reload();
  }

  return (
    <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background/55 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <div className="min-w-0">
          <div className="font-mono text-xl font-semibold tabular-nums sm:text-2xl">
            {formatClock(now, settings.hour12)}
          </div>
          {settings.showDate && (
            <div className="truncate text-xs text-muted-foreground">
              {now.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" })}
            </div>
          )}
        </div>
        {timer.running && (
          <div className="hidden items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 sm:flex">
            <span className="h-2 w-2 rounded-full bg-primary urgent-pulse" />
            <span className="font-mono text-sm tabular-nums">{formatMs(timer.remainingMs)}</span>
            <span className="label-xs">{timer.kind === "focus" ? t("focusSession") : t("breakLabel")}</span>
          </div>
        )}
      </div>
      <div className="flex items-center gap-3">
        <LanguageSwitch />
        <QuickStart />
        <div className="hidden text-right sm:block">
          <div className="text-sm font-medium leading-tight">{userName}</div>
          <div className="text-[11px] text-muted-foreground">{local ? t("modeLocal") : t("modeAccount")}</div>
        </div>
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground">
          {initials}
        </div>
        <button
          type="button"
          onClick={exit}
          title={t("signOut")}
          aria-label={t("signOut")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>

  );
}
