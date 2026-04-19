// Single source of truth for the app logo/branding.
// Square icon: /public/logo-icon.png
// Rectangle (icon + text): /public/logo-coldbirds.png
import { cn } from "@/lib/utils";
import Image from "next/image";

interface LogoProps {
  /** sm → square icon only; md/lg → full rectangle logo */
  readonly size?: "sm" | "md" | "lg";
  readonly className?: string;
}

const SIZE_CONFIG = {
  sm: { width: 160, height: 40, className: "h-14 w-auto" },
  md: { width: 160, height: 40, className: "h-8 w-auto" },
  lg: { width: 200, height: 50, className: "h-20 w-auto" },
} as const;

export function Logo({ size = "md", className }: LogoProps) {
  const cfg = SIZE_CONFIG[size];
  const src = "/logo-coldbirds.png";

  return (
    <Image
      src={src}
      width={cfg.width}
      height={cfg.height}
      alt="coldBirds"
      className={cn(cfg.className, className)}
      priority
    />
  );
}
