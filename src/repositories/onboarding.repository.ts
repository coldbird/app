import { prisma } from "@/lib/db";
import type { OnboardingStep, MarketingFocus, BusinessType, MailboxCountRange, TeamSize, ExperienceDuration, MonthlyBudget } from "@/prisma/enums";

// ── Queries ─────────────────────────────────────────────────────

export async function findOnboardingByUserId(userId: string) {
  return prisma.userOnboarding.findUnique({ where: { userId } });
}

export async function createOnboarding(userId: string) {
  return prisma.userOnboarding.create({ data: { userId } });
}

export async function findOrCreateOnboarding(userId: string) {
  const existing = await prisma.userOnboarding.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.userOnboarding.create({ data: { userId } });
}

// ── Step Updates ────────────────────────────────────────────────

export async function updatePhoneOtp(
  userId: string,
  data: { phone: string; phoneOtp: string; phoneOtpExpiresAt: Date },
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      phone: data.phone,
      phoneOtp: data.phoneOtp,
      phoneOtpExpiresAt: data.phoneOtpExpiresAt,
    },
  });
}

export async function markPhoneVerified(userId: string) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      phoneVerified: true,
      phoneOtp: null,
      phoneOtpExpiresAt: null,
      currentStep: "WHATSAPP_CONSENT" as OnboardingStep,
    },
  });
}

export async function updateWhatsappConsent(userId: string, consent: boolean) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      whatsappConsent: consent,
      currentStep: "MARKETING_FOCUS" as OnboardingStep,
    },
  });
}

export async function updateGeoData(
  userId: string,
  geo: { country?: string; state?: string; city?: string; timezone?: string; ip?: string },
) {
  return prisma.userOnboarding.upsert({
    where: { userId },
    update: geo,
    create: { userId, ...geo },
  });
}

export async function updateMarketingFocus(userId: string, focus: MarketingFocus) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      marketingFocus: focus,
      currentStep: "BUSINESS_TYPE" as OnboardingStep,
    },
  });
}

export async function updateBusinessType(userId: string, type: BusinessType) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      businessType: type,
      currentStep: "BIGGEST_PAIN_POINT" as OnboardingStep,
    },
  });
}

export async function updateBiggestPainPoint(
  userId: string,
  painPoint: string,
  otherText?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      biggestPainPoint: painPoint,
      otherBiggestPainPoint: otherText ?? null,
      currentStep: "MAILBOX_COUNT" as OnboardingStep,
    },
  });
}

export async function updateMailboxCount(
  userId: string,
  count: string,
  otherText?: string,
) {
  const isEnum = count !== "other";
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      mailboxCount: isEnum ? (count as MailboxCountRange) : null,
      otherMailboxCount: otherText ?? null,
      currentStep: "CURRENT_TOOLS" as OnboardingStep,
    },
  });
}

export async function updateCurrentTools(
  userId: string,
  tools: string[],
  otherText?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      currentTools: tools,
      otherCurrentTool: otherText ?? null,
      currentStep: "TARGET_SECTOR" as OnboardingStep,
    },
  });
}

export async function updateTargetSectors(
  userId: string,
  sectors: string[],
  otherText?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      targetSectors: sectors,
      otherTargetSector: otherText ?? null,
      currentStep: "TEAM_SIZE" as OnboardingStep,
    },
  });
}

export async function updateTeamSize(
  userId: string,
  size: string,
  otherText?: string,
) {
  const isEnum = size !== "other";
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      teamSize: isEnum ? (size as TeamSize) : null,
      otherTeamSize: otherText ?? null,
      currentStep: "EXPERIENCE_DURATION" as OnboardingStep,
    },
  });
}

export async function updateExperienceDuration(
  userId: string,
  duration: string,
  otherText?: string,
) {
  const isEnum = duration !== "other";
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      experienceDuration: isEnum ? (duration as ExperienceDuration) : null,
      otherExperienceDuration: otherText ?? null,
      currentStep: "EXPECTED_REPLY_RATE" as OnboardingStep,
    },
  });
}

export async function updateExpectedReplyRates(
  userId: string,
  rates: string[],
  otherText?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      expectedReplyRates: rates,
      otherExpectedReplyRate: otherText ?? null,
      currentStep: "REFERRAL_SOURCE" as OnboardingStep,
    },
  });
}

export async function updateReferralSources(
  userId: string,
  sources: string[],
  otherText?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      referralSources: sources,
      otherReferralSource: otherText ?? null,
      currentStep: "MONTHLY_BUDGET" as OnboardingStep,
    },
  });
}

export async function updateMonthlyBudget(
  userId: string,
  budget: string,
  otherText?: string,
) {
  const isEnum = budget !== "other";
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      monthlyBudget: isEnum ? (budget as MonthlyBudget) : null,
      otherMonthlyBudget: otherText ?? null,
      currentStep: "GOALS" as OnboardingStep,
    },
  });
}

export async function updateGoals(
  userId: string,
  goals: string[],
  otherText?: string,
  notes?: string,
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      goals,
      otherGoal: otherText ?? null,
      goalNotes: notes ?? null,
      currentStep: "COMPLETED" as OnboardingStep,
      completedAt: new Date(),
    },
  });
}

// ── Settings Updates (no step change) ───────────────────────────

export async function updatePhoneSettings(
  userId: string,
  data: { phone: string; phoneVerified: boolean },
) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      phone: data.phone,
      phoneVerified: data.phoneVerified,
      phoneOtp: null,
      phoneOtpExpiresAt: null,
    },
  });
}

export async function updateWhatsappSettings(userId: string, consent: boolean) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: { whatsappConsent: consent },
  });
}

export async function markPhoneVerifiedSettings(userId: string) {
  return prisma.userOnboarding.update({
    where: { userId },
    data: {
      phoneVerified: true,
      phoneOtp: null,
      phoneOtpExpiresAt: null,
    },
  });
}
