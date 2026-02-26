"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { BirdErrorScene } from "@/components/shared/bird-error-scene";

/**
 * Route-segment error boundary — catches runtime errors inside layouts/pages.
 * Reports to Sentry, then shows the bird-themed error scene.
 *
 * Next.js passes `error` and `reset` — we wire reset into the "Try Again" button.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return <BirdErrorScene sceneKey="500" onRetry={reset} />;
}
