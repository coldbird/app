"use client";

import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/components/ui/progress";
import { PhoneStep } from "@/components/onboarding/phone-step";
import { WhatsappConsentStep } from "@/components/onboarding/whatsapp-consent-step";
import { SingleSelectStep } from "@/components/onboarding/single-select-step";
import { MultiSelectStep } from "@/components/onboarding/multi-select-step";
import { GoalsStep } from "@/components/onboarding/goals-step";
import {
  saveMarketingFocusAction,
  saveBusinessTypeAction,
  saveBiggestPainPointAction,
  saveMailboxCountAction,
  saveCurrentToolsAction,
  saveTargetSectorsAction,
  saveTeamSizeAction,
  saveExperienceDurationAction,
  saveExpectedReplyRateAction,
  saveReferralSourceAction,
  saveMonthlyBudgetAction,
  saveGoalsAction,
} from "@/actions/onboarding.actions";
import {
  ONBOARDING_STEPS,
  STEP_CONFIGS,
  MARKETING_FOCUS_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  PAIN_POINT_OPTIONS,
  MAILBOX_COUNT_OPTIONS,
  CURRENT_TOOLS_OPTIONS,
  TARGET_SECTOR_OPTIONS,
  TEAM_SIZE_OPTIONS,
  EXPERIENCE_OPTIONS,
  REPLY_RATE_OPTIONS,
  REFERRAL_OPTIONS,
  BUDGET_OPTIONS,
  GOAL_OPTIONS,
  OTHER_PLACEHOLDERS,
} from "@/components/onboarding/onboarding-constants";
import type { OnboardingStepId } from "@/components/onboarding/onboarding-constants";

interface OnboardingModalProps {
  readonly initialStep: string;
  readonly detectedCountry?: string;
}

const TOTAL_STEPS = ONBOARDING_STEPS.length;

export function OnboardingModal({ initialStep, detectedCountry }: OnboardingModalProps) {
  const [currentStep, setCurrentStep] = useState<OnboardingStepId>(
    initialStep as OnboardingStepId,
  );
  const [isCompleted, setIsCompleted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const stepIndex = ONBOARDING_STEPS.indexOf(currentStep);
  const progress = ((stepIndex + 1) / TOTAL_STEPS) * 100;
  const config = STEP_CONFIGS[currentStep];



  const advance = useCallback(() => {
    const nextIndex = ONBOARDING_STEPS.indexOf(currentStep) + 1;
    if (nextIndex >= TOTAL_STEPS) {
      setIsCompleted(true);
      return;
    }
    setIsTransitioning(true);
    setTimeout(() => {
      setCurrentStep(ONBOARDING_STEPS[nextIndex]);
      setIsTransitioning(false);
    }, 200);
  }, [currentStep]);

  if (isCompleted) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4">
        <div className="rounded-xl border bg-card p-6 shadow-2xl">
          {/* Progress */}
          <div className="mb-6 space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Step {stepIndex + 1} of {TOTAL_STEPS}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Title */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold">{config.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{config.subtitle}</p>
          </div>

          {/* Step Content */}
          <div
            className={`transition-all duration-200 ${
              isTransitioning ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
            }`}
          >
            <StepContent step={currentStep} onAdvance={advance} detectedCountry={detectedCountry} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Step Router ────────────────────────────────────────────────────────────

interface StepContentProps {
  readonly step: OnboardingStepId;
  readonly onAdvance: () => void;
  readonly detectedCountry?: string;
}

function StepContent({ step, onAdvance, detectedCountry }: StepContentProps) {
  switch (step) {
    case "PHONE_VERIFICATION":
      return <PhoneStep onAdvance={onAdvance} detectedCountry={detectedCountry} />;

    case "WHATSAPP_CONSENT":
      return <WhatsappConsentStep onAdvance={onAdvance} />;

    case "MARKETING_FOCUS":
      return (
        <SingleSelectStep
          options={MARKETING_FOCUS_OPTIONS}
          onSave={(value) => saveMarketingFocusAction({ focus: value })}
          onAdvance={onAdvance}
        />
      );

    case "BUSINESS_TYPE":
      return (
        <SingleSelectStep
          options={BUSINESS_TYPE_OPTIONS}
          onSave={(value) => saveBusinessTypeAction({ type: value })}
          onAdvance={onAdvance}
        />
      );

    case "BIGGEST_PAIN_POINT":
      return (
        <SingleSelectStep
          options={PAIN_POINT_OPTIONS}
          onSave={(value, otherText) =>
            saveBiggestPainPointAction({ painPoint: value, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.BIGGEST_PAIN_POINT}
        />
      );

    case "MAILBOX_COUNT":
      return (
        <SingleSelectStep
          options={MAILBOX_COUNT_OPTIONS}
          onSave={(value, otherText) =>
            saveMailboxCountAction({ count: value, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.MAILBOX_COUNT}
        />
      );

    case "CURRENT_TOOLS":
      return (
        <MultiSelectStep
          options={CURRENT_TOOLS_OPTIONS}
          onSave={(values, otherText) =>
            saveCurrentToolsAction({ tools: values, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.CURRENT_TOOLS}
        />
      );

    case "TARGET_SECTOR":
      return (
        <MultiSelectStep
          options={TARGET_SECTOR_OPTIONS}
          onSave={(values, otherText) =>
            saveTargetSectorsAction({ sectors: values, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.TARGET_SECTOR}
        />
      );

    case "TEAM_SIZE":
      return (
        <SingleSelectStep
          options={TEAM_SIZE_OPTIONS}
          onSave={(value, otherText) =>
            saveTeamSizeAction({ size: value, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.TEAM_SIZE}
        />
      );

    case "EXPERIENCE_DURATION":
      return (
        <SingleSelectStep
          options={EXPERIENCE_OPTIONS}
          onSave={(value, otherText) =>
            saveExperienceDurationAction({ duration: value, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.EXPERIENCE_DURATION}
        />
      );

    case "EXPECTED_REPLY_RATE":
      return (
        <MultiSelectStep
          options={REPLY_RATE_OPTIONS}
          onSave={(values, otherText) =>
            saveExpectedReplyRateAction({ rates: values, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.EXPECTED_REPLY_RATE}
        />
      );

    case "REFERRAL_SOURCE":
      return (
        <MultiSelectStep
          options={REFERRAL_OPTIONS}
          onSave={(values, otherText) =>
            saveReferralSourceAction({ sources: values, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.REFERRAL_SOURCE}
        />
      );

    case "MONTHLY_BUDGET":
      return (
        <SingleSelectStep
          options={BUDGET_OPTIONS}
          onSave={(value, otherText) =>
            saveMonthlyBudgetAction({ budget: value, otherText })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.MONTHLY_BUDGET}
        />
      );

    case "GOALS":
      return (
        <GoalsStep
          options={GOAL_OPTIONS}
          onSave={(goals, otherText, notes) =>
            saveGoalsAction({ goals, otherText, notes })
          }
          onAdvance={onAdvance}
          otherPlaceholder={OTHER_PLACEHOLDERS.GOALS}
        />
      );

    default:
      return null;
  }
}
