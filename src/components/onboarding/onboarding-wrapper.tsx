"use client";

import { useState, useEffect } from "react";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import { OnboardingBanner } from "@/components/onboarding/onboarding-banner";
import { saveGeoDataAction } from "@/actions/onboarding.actions";

interface OnboardingWrapperProps {
  readonly onboardingStep: string | null;
  /** True for brand-new signups — auto-opens the modal immediately. */
  readonly isNewUser?: boolean;
}

export function OnboardingWrapper({ onboardingStep, isNewUser }: OnboardingWrapperProps) {
  const [isModalOpen, setIsModalOpen] = useState(!!isNewUser);
  const [detectedCountry, setDetectedCountry] = useState<string | undefined>();

  // Fire geo detection from the browser on mount (gets user's real public IP)
  useEffect(() => {
    if (!onboardingStep || onboardingStep === "COMPLETED") return;

    fetch("https://ipinfo.io/json?token=" + (process.env.NEXT_PUBLIC_IPINFO_TOKEN ?? ""))
      .then((res) => res.json())
      .then((data: Record<string, string>) => {
        if (data.country) setDetectedCountry(data.country);
        return saveGeoDataAction({
          country: data.country ?? "",
          state: data.region ?? "",
          city: data.city ?? "",
          timezone: data.timezone ?? "",
          ip: data.ip ?? "",
        });
      })
      .catch(() => {
        /* silent — geo is best-effort */
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!onboardingStep || onboardingStep === "COMPLETED") {
    return null;
  }

  return (
    <>
      {!isModalOpen && (
        <OnboardingBanner
          currentStep={onboardingStep}
          onContinue={() => setIsModalOpen(true)}
        />
      )}
      {isModalOpen && <OnboardingModal initialStep={onboardingStep} detectedCountry={detectedCountry} />}
    </>
  );
}
