"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

interface UseServerActionOptions {
  /** Toast message on success (default: "Done.") */
  successMessage?: string;
  /** Toast message on error (default uses result.error) */
  errorMessage?: string;
  /** Callback after a successful action */
  onSuccess?: () => void;
  /** Whether to call router.refresh() on success (default: true) */
  refresh?: boolean;
  /** Navigate to this path on success instead of refreshing */
  redirectTo?: string;
}

/**
 * Hook that wraps a server action with transition, toast, and router refresh.
 *
 * Replaces the common pattern:
 * ```
 * startTransition(async () => {
 *   const result = await someAction(...);
 *   if (result.success) { toast.success(...); router.refresh(); }
 *   else { toast.error(result.error ?? "..."); }
 * });
 * ```
 */
export function useServerAction(options: UseServerActionOptions = {}) {
  const {
    successMessage = "Done.",
    errorMessage,
    onSuccess,
    refresh = true,
    redirectTo,
  } = options;

  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function execute<T>(action: () => Promise<ActionResult<T>>) {
    startTransition(async () => {
      const result = await action();
      if (result.success) {
        toast.success(successMessage);
        onSuccess?.();
        if (redirectTo) {
          router.push(redirectTo);
        } else if (refresh) {
          router.refresh();
        }
      } else {
        toast.error(errorMessage ?? result.error ?? "Something went wrong.");
      }
    });
  }

  return { execute, isPending } as const;
}
