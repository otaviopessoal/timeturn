import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  Compass,
  Repeat,
  Settings as SettingsIcon,
  StickyNote,
  Timer,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ACCENTS, clearLocalWorkspace, hydrate, useStore } from "@/lib/store";
import { TimerProvider } from "@/lib/timer";
import { FocusModeProvider, useFocusMode } from "@/lib/focus-mode";
import { AuthProvider, useAuth } from "@/lib/auth";
import { loadUserWorkspace, startCloudSync } from "@/lib/cloud";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { HeaderBar } from "./HeaderBar";
import { AmbientBackground } from "./AmbientBackground";
import { AuthScreen, PasswordResetScreen } from "./AuthScreen";


export const NAV = [
  { to: "/", label: "Focus", key: "navFocus", icon: Timer },
  { to: "/tasks", label: "Tasks", key: "navTasks", icon: CheckSquare },
  { to: "/calendar", label: "Calendar", key: "navCalendar", icon: CalendarDays },
  { to: "/routine", label: "Routine", key: "navRoutine", icon: CalendarClock },
  { to: "/habits", label: "Habits", key: "navHabits", icon: Repeat },
  { to: "/interests", label: "Interests", key: "navInterests", icon: Compass },
  { to: "/notes", label: "Notes", key: "navNotes", icon: StickyNote },
  { to: "/notion", label: "Notion", key: "navNotion", icon: BookOpen },
  { to: "/statistics", label: "Statistics", key: "navStatistics", icon: BarChart3 },
  { to: "/settings", label: "Settings", key: "navSettings", icon: SettingsIcon },
] as const;


function ThemeSync() {
  const settings = useStore((s) => s.settings);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", settings.theme === "dark");
    root.classList.toggle("light", settings.theme === "light");
    const acc = ACCENTS.find((a) => a.id === settings.accent) ?? ACCENTS[0]!;
    const [h = "38", c = "0.16"] = acc.value.split(" ");
    root.style.setProperty("--acc-h", h);
    root.style.setProperty("--acc-c", c);
  }, [settings.theme, settings.accent]);
  return null;
}

function NameGate({ children }: { children: ReactNode }) {
  const userName = useStore((s) => s.userName);
  const t = useT();
  const [ready, setReady] = useState(false);
  const [value, setValue] = useState("");

  useEffect(() => {
    hydrate();
    setReady(true);
  }, []);

  if (!ready) return null;

  if (!userName) {
    return (
      <div className="relative flex min-h-screen items-center justify-center px-6">
        <div className="pointer-events-none absolute inset-0 glow" />
        <form
          className="panel pop-in relative w-full max-w-md p-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) setName(value.trim());
          }}
        >
          <p className="label-xs">Time Turn</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("yourName")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("nameHint")}</p>
          <Input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t("namePlaceholder")}
            className="mt-6 h-12 text-base"
          />
          <Button type="submit" className="mt-4 h-12 w-full text-base font-semibold" disabled={!value.trim()}>
            {t("enterApp")}
          </Button>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}


function SideNav() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const t = useT();
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar/70 backdrop-blur-xl px-3 py-6 lg:flex">
      <div className="px-3">
        <div className="font-display text-lg font-bold tracking-[0.18em]">TIME TURN</div>
        <div className="mt-1 text-xs text-muted-foreground">{t("forProcrastinators")}</div>
      </div>
      <nav className="mt-8 flex flex-col gap-1">
        {NAV.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.key)}</span>
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto px-3 text-[11px] leading-relaxed text-muted-foreground">
        {t("timeIsPressure")}
        <br />
        {t("localFirst")}
      </div>
    </aside>
  );
}

function BottomNav() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const t = useT();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t sm:grid-cols-8 border-border bg-sidebar/80 backdrop-blur-xl lg:hidden">
      {NAV.map((item) => {
        const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <item.icon className="h-5 w-5" />
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}


function ShellBody({ children }: { children: ReactNode }) {
  const { immersive } = useFocusMode();
  const dim = "transition-all duration-700 ease-out";
  return (
    <div className="flex min-h-screen w-full">
      <AmbientBackground />
      <div className={cn(dim, immersive && "opacity-30 hover:opacity-100")}>
        <SideNav />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn(dim, immersive && "opacity-25 hover:opacity-100")}>
          <HeaderBar />
        </div>
        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:pb-10">{children}</main>
      </div>
      <div className={cn(dim, immersive && "opacity-30 hover:opacity-100")}>
        <BottomNav />
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TimerProvider>
      <ThemeSync />
      <NameGate>
        <FocusModeProvider>
          <ShellBody>{children}</ShellBody>
        </FocusModeProvider>
      </NameGate>
    </TimerProvider>
  );
}
