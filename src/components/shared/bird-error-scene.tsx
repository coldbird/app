"use client";

import { Button } from "@/components/ui/button";
import { IconHome, IconRefresh } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Bird SVG — a cute, confused cold-bird                             */
/* ------------------------------------------------------------------ */
function ColdBird({ className, flip }: { readonly className?: string; readonly flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-16 drop-shadow-md", flip && "scale-x-[-1]", className)}
      aria-hidden="true"
    >
      {/* body */}
      <ellipse cx="40" cy="48" rx="22" ry="20" className="fill-primary/80" />
      {/* belly */}
      <ellipse cx="40" cy="54" rx="14" ry="13" className="fill-primary-foreground/90" />
      {/* head */}
      <circle cx="40" cy="26" r="14" className="fill-primary/80" />
      {/* left eye */}
      <circle cx="34" cy="24" r="3" className="fill-primary-foreground" />
      <circle cx="35" cy="23" r="1.2" className="fill-foreground" />
      {/* right eye */}
      <circle cx="46" cy="24" r="3" className="fill-primary-foreground" />
      <circle cx="47" cy="23" r="1.2" className="fill-foreground" />
      {/* beak */}
      <polygon points="38,30 42,30 40,36" className="fill-amber-400" />
      {/* left wing */}
      <ellipse cx="18" cy="46" rx="8" ry="14" className="fill-primary/60" transform="rotate(-10 18 46)" />
      {/* right wing */}
      <ellipse cx="62" cy="46" rx="8" ry="14" className="fill-primary/60" transform="rotate(10 62 46)" />
      {/* feet */}
      <line x1="32" y1="66" x2="28" y2="76" strokeWidth="2" className="stroke-amber-400" strokeLinecap="round" />
      <line x1="48" y1="66" x2="52" y2="76" strokeWidth="2" className="stroke-amber-400" strokeLinecap="round" />
      {/* scarf (cold bird!) */}
      <path d="M26 32 Q40 40 54 32" strokeWidth="3" className="stroke-destructive" fill="none" strokeLinecap="round" />
      <path d="M54 32 Q58 38 56 44" strokeWidth="3" className="stroke-destructive" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating cloud                                                     */
/* ------------------------------------------------------------------ */
function Cloud({ className }: { readonly className?: string }) {
  return (
    <svg
      viewBox="0 0 120 50"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-muted-foreground/20 dark:text-muted-foreground/10", className)}
      aria-hidden="true"
    >
      <ellipse cx="60" cy="32" rx="50" ry="16" fill="currentColor" />
      <ellipse cx="36" cy="22" rx="24" ry="18" fill="currentColor" />
      <ellipse cx="76" cy="20" rx="28" ry="20" fill="currentColor" />
      <ellipse cx="56" cy="14" rx="20" ry="14" fill="currentColor" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Error page content config                                          */
/* ------------------------------------------------------------------ */
export interface ErrorSceneConfig {
  readonly statusCode: number | string;
  readonly title: string;
  readonly description: string;
  readonly birdQuote: string;
  /** Number of confused birds to show (1–5). Default 3. */
  readonly birdCount?: number;
}

export const ERROR_SCENES: Record<string, ErrorSceneConfig> = {
  "404": {
    statusCode: 404,
    title: "Nest Not Found",
    description: "Our birds flew everywhere but couldn't find this page. It might have migrated south.",
    birdQuote: "\"We checked every branch… twice.\"",
    birdCount: 4,
  },
  "422": {
    statusCode: 422,
    title: "Unprocessable Birdseed",
    description: "We received your request but it made zero sense to our birds. Even the smart one is confused.",
    birdQuote: "\"That's not how seeds work.\"",
    birdCount: 3,
  },
  "500": {
    statusCode: 500,
    title: "Internal Bird Malfunction",
    description: "Something broke inside the nest. Our engineering birds are panicking (professionally).",
    birdQuote: "\"WHO TOUCHED THE SERVER?!\"",
    birdCount: 5,
  },
  "403": {
    statusCode: 403,
    title: "Forbidden Birdhouse",
    description: "You don't have a key to this birdhouse. These birds take security very seriously.",
    birdQuote: "\"No worm for you.\"",
    birdCount: 2,
  },
  "400": {
    statusCode: 400,
    title: "Bad Bird Request",
    description: "Your request confused the flock. They're all staring at each other awkwardly.",
    birdQuote: "\"Did you just chirp in morse code?\"",
    birdCount: 3,
  },
  "429": {
    statusCode: 429,
    title: "Too Many Chirps",
    description: "Slow down! You're chirping faster than our birds can listen. Take a worm break.",
    birdQuote: "\"One chirp at a time, please!\"",
    birdCount: 3,
  },
  unknown: {
    statusCode: "???",
    title: "Something Went Squawk",
    description: "An unknown error ruffled our feathers. Even the wise owl has no clue.",
    birdQuote: "\"This wasn't in the migration plan.\"",
    birdCount: 3,
  },
};

/* ------------------------------------------------------------------ */
/*  Main scene component                                               */
/* ------------------------------------------------------------------ */
interface BirdErrorSceneProps {
  /** Which error to display. Falls back to "unknown" if not in ERROR_SCENES. */
  readonly sceneKey?: string;
  /** Override the whole config directly */
  readonly config?: ErrorSceneConfig;
  /** Called on "Try Again". If omitted the button calls router.refresh(). */
  readonly onRetry?: () => void;
  /** Hide the home button (useful inside global-error where router may not work) */
  readonly hideHome?: boolean;
}

export function BirdErrorScene({
  sceneKey = "unknown",
  config: configOverride,
  onRetry,
  hideHome = false,
}: BirdErrorSceneProps) {
  const router = useRouter();
  const scene = configOverride ?? ERROR_SCENES[sceneKey] ?? ERROR_SCENES.unknown;
  const birdCount = scene.birdCount ?? 3;

  /* Bird positions — stagger across the row */
  const birdPositions = Array.from({ length: birdCount }, (_, i) => ({
    id: i,
    flip: i % 2 === 1,
    delay: `${i * 0.15}s`,
    yOffset: i % 2 === 0 ? "translate-y-0" : "-translate-y-2",
  }));

  function handleRetry() {
    if (onRetry) {
      onRetry();
    } else {
      router.refresh();
    }
  }

  function handleGoHome() {
    router.push("/dashboard");
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4">
      {/* Floating clouds */}
      <Cloud className="absolute top-[8%] left-[5%] w-32 animate-[float_6s_ease-in-out_infinite] opacity-60 sm:w-40" />
      <Cloud className="absolute top-[15%] right-[10%] w-24 animate-[float_8s_ease-in-out_infinite_1s] opacity-40 sm:w-36" />
      <Cloud className="absolute bottom-[20%] left-[15%] w-28 animate-[float_7s_ease-in-out_infinite_2s] opacity-30 sm:w-32" />
      <Cloud className="absolute top-[40%] right-[5%] w-20 animate-[float_9s_ease-in-out_infinite_0.5s] opacity-25 hidden sm:block" />

      {/* Status code — giant watermark */}
      <div
        className="pointer-events-none absolute inset-0 flex select-none items-center justify-center"
        aria-hidden="true"
      >
        <span className="text-[12rem] font-black tracking-tighter text-muted-foreground/[0.06] sm:text-[16rem] md:text-[20rem]">
          {scene.statusCode}
        </span>
      </div>

      {/* Content */}
      <div className="relative z-10 flex max-w-lg flex-col items-center text-center">
        {/* Birds row */}
        <div className="mb-8 flex items-end gap-2 sm:gap-4">
          {birdPositions.map((b) => (
            <div
              key={b.id}
              className={cn(
                "animate-[bounce_2s_ease-in-out_infinite]",
                b.yOffset,
              )}
              style={{ animationDelay: b.delay }}
            >
              <ColdBird flip={b.flip} />
            </div>
          ))}
        </div>

        {/* Title */}
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {scene.title}
        </h1>

        {/* Description */}
        <p className="mb-3 max-w-md text-base text-muted-foreground">
          {scene.description}
        </p>

        {/* Bird quote */}
        <p className="mb-8 text-sm italic text-muted-foreground/70">
          — The Birds 🐦 {scene.birdQuote}
        </p>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" size="lg" onClick={handleRetry}>
            <IconRefresh className="mr-2 size-4" />
            Try Again
          </Button>
          {!hideHome && (
            <Button size="lg" onClick={handleGoHome}>
              <IconHome className="mr-2 size-4" />
              Back to Nest
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
