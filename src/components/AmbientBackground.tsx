import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { backgroundById, SHUFFLE_SRCS } from "@/lib/backgrounds";
import { useFocusMode } from "@/lib/focus-mode";
import { useTimer } from "@/lib/timer";
import { cn } from "@/lib/utils";

const ROTATE_MS = 45000;

/**
 * Fixed ambient scene behind the whole app. Crossfades between photos,
 * drifts slowly and reacts to the pointer with a very subtle parallax.
 */
export function AmbientBackground() {
  const id = useStore((s) => s.settings.background ?? "shuffle");
  const option = backgroundById(id);
  const { immersive } = useFocusMode();
  const timer = useTimer();
  const [mounted, setMounted] = useState(false);
  const [index, setIndex] = useState(0);
  const layerRef = useRef<HTMLDivElement>(null);

  const shuffle = id === "shuffle";
  const sources = shuffle ? SHUFFLE_SRCS : option.src ? [option.src] : [];

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    setIndex(0);
    if (!shuffle) return;
    const t = setInterval(() => setIndex((n) => (n + 1) % SHUFFLE_SRCS.length), ROTATE_MS);
    return () => clearInterval(t);
  }, [shuffle]);

  // Subtle pointer parallax (disabled for reduced-motion users).
  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 2;
      const y = (e.clientY / window.innerHeight - 0.5) * 2;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `translate3d(${(-x * 14).toFixed(2)}px, ${(-y * 10).toFixed(2)}px, 0)`;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (sources.length === 0) {
    return <div className="pointer-events-none fixed inset-0 -z-10 bg-background" />;
  }

  const onBreak = timer.running && timer.kind === "break";

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div
        ref={layerRef}
        className="absolute -inset-8 transition-transform duration-[900ms] ease-out will-change-transform"
      >
        {sources.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            width={1920}
            height={1200}
            className={cn(
              "ambient-drift absolute inset-0 h-full w-full object-cover transition-all duration-[2200ms] ease-out",
              mounted && i === index ? "" : "opacity-0",
              i === index &&
                (immersive
                  ? "opacity-[0.38] blur-[2px] saturate-[0.8]"
                  : onBreak
                    ? "opacity-[0.62] saturate-[1.05]"
                    : "opacity-[0.65]"),
            )}
          />
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-background/45 via-background/20 to-background/80" />
      <div className="absolute inset-0 bg-background/20" />
    </div>
  );
}
