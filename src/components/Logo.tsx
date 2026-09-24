import { cn } from "@/lib/utils";

/** Round TIME TURN mark, tinted with the site's accent color. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-9 w-9", className)} aria-hidden="true">
      <circle cx="24" cy="24" r="23" className="fill-card stroke-primary/40" strokeWidth="1.5" />
      <path
        d="M34 17a12 12 0 1 0 2 9"
        fill="none"
        className="stroke-primary"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M36.5 10.5 35 18.5l-7.5-2.5z" className="fill-primary" />
      <path d="M24 16.5V24l5 3" fill="none" className="stroke-foreground" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const lg = size === "lg";
  return (
    <div className={cn("flex items-center gap-2.5", lg && "flex-col gap-3", className)}>
      <LogoMark className={cn(lg && "h-16 w-16 drop-shadow-[0_0_18px_var(--color-primary)]")} />
      <span className={cn("font-display font-bold tracking-[0.18em]", lg ? "text-2xl" : "text-lg")}>
        TIME <span className="text-primary">TURN</span>
      </span>
    </div>
  );
}
