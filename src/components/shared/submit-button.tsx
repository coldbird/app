import { Button } from "@/components/ui/button";
import { IconLoader2 } from "@tabler/icons-react";
import type { ReactNode } from "react";

interface SubmitButtonProps {
  /** Show loading spinner */
  isPending: boolean;
  /** Button text */
  children: ReactNode;
  /** Loading text (default: "Working...") */
  loadingText?: string;
  /** Whether the button is disabled beyond isPending */
  disabled?: boolean;
  /** Button variant (default: "default") */
  variant?: "default" | "outline" | "destructive" | "ghost" | "link" | "secondary";
  /** Full width (default: false) */
  fullWidth?: boolean;
}

/**
 * Reusable submit button with consistent loading spinner.
 * Replaces 8+ duplicated submit button patterns.
 */
export function SubmitButton({
  isPending,
  children,
  loadingText,
  disabled = false,
  variant = "default",
  fullWidth = false,
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      variant={variant}
      className={fullWidth ? "w-full" : undefined}
      disabled={isPending || disabled}
    >
      {isPending && <IconLoader2 className="mr-2 size-4 animate-spin" />}
      {isPending && loadingText ? loadingText : children}
    </Button>
  );
}
