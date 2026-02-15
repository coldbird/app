"use client";

import { OnboardingModal } from "@/components/onboarding/onboarding-modal";

interface OnboardingWrapperProps {
  readonly onboardingStep: string | null;
}

export function OnboardingWrapper({ onboardingStep }: OnboardingWrapperProps) {
  if (!onboardingStep || onboardingStep === "COMPLETED") {
    return null;
  }

  return <OnboardingModal initialStep={onboardingStep} />;
}
