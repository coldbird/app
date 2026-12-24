"use client";

import { useState, useEffect } from "react";
import { errorFallback } from "@/lib/utils";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import { OnboardingBanner } from "@/components/onboarding/onboarding-banner";
import { saveGeoDataAction } from "@/actions/onboarding.actions";
import { ONBOARDING_STEPS, type OnboardingStepId } from "@/components/onboarding/onboarding-constants";

const PHONE_STEPS: readonly string[] = ["PHONE_VERIFICATION", "WHATSAPP_CONSENT"];

interface OnboardingWrapperProps {
  readonly onboardingStep: string | null;
  /** True for brand-new signups — auto-opens the modal immediately. */
  readonly isNewUser?: boolean;
  /** When false, the phone and WhatsApp steps are skipped. */
  readonly phoneVerificationEnabled?: boolean;
}

export function OnboardingWrapper({
  onboardingStep,
  isNewUser,
  phoneVerificationEnabled = true,
}: OnboardingWrapperProps) {
  const [isModalOpen, setIsModalOpen] = useState(!!isNewUser);
  const [detectedCountry, setDetectedCountry] = useState<string | undefined>();

  // Fire geo detection from the browser on mount (gets user's real public IP)
  useEffect(() => {
    if (!onboardingStep || onboardingStep === "COMPLETED") return;

    const ipToken = process.env.NEXT_PUBLIC_IPINFO_TOKEN;
    fetch("https://ipinfo.io/json?token=" + errorFallback(ipToken, ""))
      .then((res) => res.json())
      .then((data: Record<string, string>) => {
        if (data.country) setDetectedCountry(data.country);
        return saveGeoDataAction({
          country: errorFallback(data.country, ""),
          state: errorFallback(data.region, ""),
          city: errorFallback(data.city, ""),
          timezone: errorFallback(data.timezone, ""),
          ip: errorFallback(data.ip, ""),
        });
      })
      .catch(() => {
        /* silent — geo is best-effort */
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!onboardingStep || onboardingStep === "COMPLETED") {
    return null;
  }

  const steps: readonly OnboardingStepId[] = phoneVerificationEnabled
    ? ONBOARDING_STEPS
    : ONBOARDING_STEPS.filter((step) => !PHONE_STEPS.includes(step));
  const currentStep =
    !phoneVerificationEnabled && PHONE_STEPS.includes(onboardingStep) ? steps[0] : onboardingStep;

  return (
    <>
      {!isModalOpen && (
        <OnboardingBanner
          currentStep={currentStep}
          steps={steps}
          onContinue={() => setIsModalOpen(true)}
        />
      )}
      {isModalOpen && (
        <OnboardingModal initialStep={currentStep} steps={steps} detectedCountry={detectedCountry} />
      )}
    </>
  );
}
