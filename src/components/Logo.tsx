import logoIcon from "@/assets/logo-icon.png";
import { cn } from "@/lib/utils";

/** The round dark TIME TURN logo provided by the owner. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src={logoIcon}
      alt="TIME TURN logo"
      className={cn("h-9 w-9 rounded-full ring-1 ring-primary/40", className)}
    />
  );
}

export function Logo({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const lg = size === "lg";
  return (
    <div className={cn("flex items-center gap-2.5", lg && "flex-col gap-3", className)}>
      <LogoMark className={cn(lg && "h-20 w-20 shadow-[0_0_28px_-4px_var(--color-primary)]")} />
      <span className={cn("font-display font-bold tracking-[0.18em]", lg ? "text-2xl" : "text-lg")}>
        TIME <span className="text-primary">TURN</span>
      </span>
    </div>
  );
}
