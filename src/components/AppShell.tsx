import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  Compass,
  Lightbulb,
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
import { isLocalMode, setLocalMode } from "@/lib/local-mode";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { HeaderBar } from "./HeaderBar";
import { AmbientBackground } from "./AmbientBackground";
import { AuthScreen, PasswordResetScreen } from "./AuthScreen";
import { Logo } from "@/components/Logo";
import { ReminderEngine } from "./ReminderEngine";


export const NAV = [
  { to: "/", label: "Focus", key: "navFocus", icon: Timer },
  { to: "/tasks", label: "Tasks", key: "navTasks", icon: CheckSquare },
  { to: "/calendar", label: "Calendar", key: "navCalendar", icon: CalendarDays },
  { to: "/routine", label: "Routine", key: "navRoutine", icon: CalendarClock },
  { to: "/habits", label: "Habits", key: "navHabits", icon: Repeat },
  { to: "/interests", label: "Interests", key: "navInterests", icon: Compass },
  { to: "/notes", label: "Notes", key: "navNotes", icon: StickyNote },
  { to: "/someday", label: "Want to Do", key: "navSomeday", icon: Lightbulb },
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

/** Requires a signed-in account, then loads that account's private workspace. */
function AccountGate({ children }: { children: ReactNode }) {
  const { session, loading, recovery, clearRecovery } = useAuth();
  const t = useT();
  const [ready, setReady] = useState(false);
  const [local, setLocal] = useState(false);
  const [workspaceUser, setWorkspaceUser] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
    setLocal(isLocalMode());
    setReady(true);
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) {
      setWorkspaceUser(null);
      return;
    }
    let stop: (() => void) | undefined;
    let cancelled = false;
    const fallbackName =
      (session?.user.user_metadata?.["display_name"] as string | undefined) ??
      (session?.user.user_metadata?.["full_name"] as string | undefined) ??
      session?.user.email?.split("@")[0] ??
      "there";
    void loadUserWorkspace(userId, fallbackName).then(() => {
      if (cancelled) return;
      stop = startCloudSync(userId);
      setWorkspaceUser(userId);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [userId, session]);

  if (!ready || loading) return null;
  if (local) return <>{children}</>;
  if (recovery) return <PasswordResetScreen onDone={clearRecovery} />;
  if (!session)
    return (
      <AuthScreen
        onLocalMode={() => {
          setLocalMode(true);
          window.location.reload();
        }}
      />
    );
  if (workspaceUser !== userId) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">
        {t("syncing")}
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
        <Logo />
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
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t sm:grid-cols-10 border-border bg-sidebar/80 backdrop-blur-xl lg:hidden">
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
      <ReminderEngine />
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
      <AuthProvider>
      <AccountGate>
        <FocusModeProvider>
          <ShellBody>{children}</ShellBody>
        </FocusModeProvider>
      </AccountGate>
      </AuthProvider>
    </TimerProvider>
  );
}
