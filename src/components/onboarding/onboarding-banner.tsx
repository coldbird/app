"use client";

import { IconRocket, IconArrowRight, IconCircleCheck } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { ONBOARDING_STEPS, STEP_CONFIGS } from "@/components/onboarding/onboarding-constants";
import type { OnboardingStepId } from "@/components/onboarding/onboarding-constants";

interface OnboardingBannerProps {
  readonly currentStep: string;
  readonly onContinue: () => void;
}

export function OnboardingBanner({ currentStep, onContinue }: OnboardingBannerProps) {
  const stepIndex = ONBOARDING_STEPS.indexOf(currentStep as OnboardingStepId);
  const totalSteps = ONBOARDING_STEPS.length;
  const completedSteps = Math.max(0, stepIndex);
  const progress = Math.round((completedSteps / totalSteps) * 100);
  const stepConfig = STEP_CONFIGS[currentStep as OnboardingStepId];

  return (
    <div className="mx-4 mt-4 lg:mx-6">
      <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <IconRocket className="size-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">
                Complete your setup
              </h3>
              <p className="text-xs text-muted-foreground">
                {progress}% done — next up: {stepConfig?.title ?? "Continue"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Progress dots */}
            <div className="hidden items-center gap-1 sm:flex">
              {ONBOARDING_STEPS.map((step, i) => (
                <div
                  key={step}
                  className={`size-1.5 rounded-full transition-colors ${
                    i < completedSteps
                      ? "bg-primary"
                      : i === completedSteps
                        ? "bg-primary/60 ring-2 ring-primary/20"
                        : "bg-muted-foreground/20"
                  }`}
                />
              ))}
            </div>

            <Button size="sm" onClick={onContinue} className="gap-1.5">
              Continue
              <IconArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-primary/10">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
