// Bird icon — Lucide is allowed here since Tabler has no bird icon.
// This is the single source of truth for the app logo/branding.
import { Bird } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Icon + text size variant */
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
}

const SIZE_CONFIG = {
  sm: { icon: "size-5", text: "text-base" },
  md: { icon: "size-8", text: "text-xl" },
  lg: { icon: "size-10", text: "text-2xl" },
} as const;

export function Logo({ size = "md", className }: LogoProps) {
  const cfg = SIZE_CONFIG[size];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Bird className={cn(cfg.icon, "text-primary")} />
      <span className={cn(cfg.text, "font-bold tracking-tight")}>coldBirds</span>
    </div>
  );
}
