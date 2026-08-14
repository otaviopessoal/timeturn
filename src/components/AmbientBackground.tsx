import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { backgroundById } from "@/lib/backgrounds";
import { useFocusMode } from "@/lib/focus-mode";
import { useTimer } from "@/lib/timer";
import { cn } from "@/lib/utils";

/**
 * Fixed ambient scene behind the whole app. It shifts subtly between
 * clock mode, focus and break so the transition feels like changing rooms.
 */
export function AmbientBackground() {
  const id = useStore((s) => s.settings.background ?? "mountains");
  const option = backgroundById(id);
  const { immersive } = useFocusMode();
  const timer = useTimer();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const onBreak = timer.running && timer.kind === "break";

  if (!option.src) {
    return <div className="pointer-events-none fixed inset-0 -z-10 bg-background" />;
  }

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <img
        src={option.src}
        alt=""
        aria-hidden="true"
        width={1920}
        height={1200}
        className={cn(
          "h-full w-full object-cover transition-all duration-[1400ms] ease-out will-change-transform",
          mounted ? "opacity-100" : "opacity-0",
          immersive
            ? "scale-[1.06] opacity-[0.38] blur-[2px] saturate-[0.8]"
            : onBreak
              ? "scale-[1.02] opacity-[0.62] saturate-[1.05]"
              : "scale-100 opacity-[0.65]",
        )}
      />
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-[1400ms]",
          "bg-[radial-gradient(120%_80%_at_50%_0%,transparent_0%,color-mix(in_oklab,var(--background)_55%,transparent)_45%,var(--background)_100%)]",
          immersive ? "opacity-100" : "opacity-80",
        )}
      />
      <div className="absolute inset-0 bg-background/20" />
    </div>
  );
}
