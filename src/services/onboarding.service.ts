import type { ActionResult } from "@/types";
import type { MarketingFocus, BusinessType } from "@/prisma/enums";
import {
  findOnboardingByUserId,
  createOnboarding,
  updatePhoneOtp,
  markPhoneVerified,
  updateWhatsappConsent,
  updateGeoData,
  updateMarketingFocus,
  updateBusinessType,
  updateBiggestPainPoint,
  updateMailboxCount,
  updateCurrentTools,
  updateTargetSectors,
  updateTeamSize,
  updateExperienceDuration,
  updateExpectedReplyRates,
  updateReferralSources,
  updateMonthlyBudget,
  updateGoals,
  updatePhoneSettings,
  updateWhatsappSettings,
  markPhoneVerifiedSettings,
} from "@/repositories/onboarding.repository";
import { sendSms, generateOtp, getOtpExpiry } from "@/lib/twilio";
import type { GeoData } from "@/lib/ipinfo";
import { isPhoneVerificationEnabled, PHONE_VERIFICATION_DISABLED_MESSAGE } from "@/lib/phone-verification";

// ── Get / Create ────────────────────────────────────────────────

export async function getOrCreateOnboarding(
  userId: string,
): Promise<ActionResult<{ currentStep: string }>> {
  let record = await findOnboardingByUserId(userId);
  if (!record) {
    record = await createOnboarding(userId);
  }
  return { success: true, data: { currentStep: record.currentStep } };
}

// ── Phone Verification ─────────────────────────────────────────

export async function sendPhoneOtp(
  userId: string,
  phone: string,
): Promise<ActionResult> {
  if (!isPhoneVerificationEnabled()) {
    return { success: false, error: PHONE_VERIFICATION_DISABLED_MESSAGE };
  }
  const otp = generateOtp();
  const expiresAt = getOtpExpiry();

  await updatePhoneOtp(userId, { phone, phoneOtp: otp, phoneOtpExpiresAt: expiresAt });

  const smsResult = await sendSms(phone, `Your coldBirds verification code is: ${otp}`);
  if (!smsResult.success) {
    return { success: false, error: smsResult.error ?? "Failed to send OTP." };
  }

  return { success: true };
}

export async function verifyPhoneOtp(
  userId: string,
  phone: string,
  otp: string,
): Promise<ActionResult> {
  const record = await findOnboardingByUserId(userId);
  if (!record) {
    return { success: false, error: "Onboarding record not found." };
  }

  if (record.phone !== phone) {
    return { success: false, error: "Phone number mismatch." };
  }

  if (!record.phoneOtp || !record.phoneOtpExpiresAt) {
    return { success: false, error: "No OTP was sent. Please request a new code." };
  }

  if (new Date() > record.phoneOtpExpiresAt) {
    return { success: false, error: "OTP has expired. Please request a new code." };
  }

  if (record.phoneOtp !== otp) {
    return { success: false, error: "Invalid OTP. Please try again." };
  }

  await markPhoneVerified(userId);
  return { success: true };
}

// ── WhatsApp Consent ────────────────────────────────────────────

export async function saveWhatsappConsent(
  userId: string,
  consent: boolean,
): Promise<ActionResult> {
  await updateWhatsappConsent(userId, consent);
  return { success: true };
}

// ── Geo Data (background) ──────────────────────────────────────

export async function saveGeoData(
  userId: string,
  geo: GeoData,
): Promise<ActionResult> {
  await updateGeoData(userId, geo);
  return { success: true };
}

// ── Marketing Focus ─────────────────────────────────────────────

export async function saveMarketingFocus(
  userId: string,
  focus: string,
): Promise<ActionResult> {
  await updateMarketingFocus(userId, focus as MarketingFocus);
  return { success: true };
}

// ── Business Type ───────────────────────────────────────────────

export async function saveBusinessType(
  userId: string,
  type: string,
): Promise<ActionResult> {
  await updateBusinessType(userId, type as BusinessType);
  return { success: true };
}

// ── Biggest Pain Point ──────────────────────────────────────────

export async function saveBiggestPainPoint(
  userId: string,
  painPoint: string,
  otherText?: string,
): Promise<ActionResult> {
  await updateBiggestPainPoint(userId, painPoint, otherText);
  return { success: true };
}

// ── Mailbox Count ───────────────────────────────────────────────

export async function saveMailboxCount(
  userId: string,
  count: string,
  otherText?: string,
): Promise<ActionResult> {
  await updateMailboxCount(userId, count, otherText);
  return { success: true };
}

// ── Current Tools ───────────────────────────────────────────────

export async function saveCurrentTools(
  userId: string,
  tools: string[],
  otherText?: string,
): Promise<ActionResult> {
  await updateCurrentTools(userId, tools, otherText);
  return { success: true };
}

// ── Target Sectors ──────────────────────────────────────────────

export async function saveTargetSectors(
  userId: string,
  sectors: string[],
  otherText?: string,
): Promise<ActionResult> {
  await updateTargetSectors(userId, sectors, otherText);
  return { success: true };
}

// ── Team Size ───────────────────────────────────────────────────

export async function saveTeamSize(
  userId: string,
  size: string,
  otherText?: string,
): Promise<ActionResult> {
  await updateTeamSize(userId, size, otherText);
  return { success: true };
}

// ── Experience Duration ─────────────────────────────────────────

export async function saveExperienceDuration(
  userId: string,
  duration: string,
  otherText?: string,
): Promise<ActionResult> {
  await updateExperienceDuration(userId, duration, otherText);
  return { success: true };
}

// ── Expected Reply Rate ─────────────────────────────────────────

export async function saveExpectedReplyRates(
  userId: string,
  rates: string[],
  otherText?: string,
): Promise<ActionResult> {
  await updateExpectedReplyRates(userId, rates, otherText);
  return { success: true };
}

// ── Referral Source ─────────────────────────────────────────────

export async function saveReferralSources(
  userId: string,
  sources: string[],
  otherText?: string,
): Promise<ActionResult> {
  await updateReferralSources(userId, sources, otherText);
  return { success: true };
}

// ── Monthly Budget ──────────────────────────────────────────────

export async function saveMonthlyBudget(
  userId: string,
  budget: string,
  otherText?: string,
): Promise<ActionResult> {
  await updateMonthlyBudget(userId, budget, otherText);
  return { success: true };
}

// ── Goals ────────────────────────────────────────────────────────

export async function saveGoals(
  userId: string,
  goals: string[],
  otherText?: string,
  notes?: string,
): Promise<ActionResult> {
  await updateGoals(userId, goals, otherText, notes);
  return { success: true };
}

// ── Settings (phone & WhatsApp changes from account page) ───────

export async function changePhone(
  userId: string,
  phone: string,
): Promise<ActionResult> {
  if (!isPhoneVerificationEnabled()) {
    return { success: false, error: PHONE_VERIFICATION_DISABLED_MESSAGE };
  }
  const otp = generateOtp();
  const expiresAt = getOtpExpiry();

  // Reset phone verification and set new phone + OTP
  await updatePhoneSettings(userId, { phone, phoneVerified: false });
  await updatePhoneOtp(userId, { phone, phoneOtp: otp, phoneOtpExpiresAt: expiresAt });

  const smsResult = await sendSms(phone, `Your coldBirds verification code is: ${otp}`);
  if (!smsResult.success) {
    return { success: false, error: smsResult.error ?? "Failed to send OTP." };
  }

  return { success: true };
}

export async function verifyPhoneChange(
  userId: string,
  phone: string,
  otp: string,
): Promise<ActionResult> {
  const record = await findOnboardingByUserId(userId);
  if (!record) {
    return { success: false, error: "Onboarding record not found." };
  }

  if (record.phone !== phone) {
    return { success: false, error: "Phone number mismatch." };
  }

  if (!record.phoneOtp || !record.phoneOtpExpiresAt) {
    return { success: false, error: "No OTP was sent. Please request a new code." };
  }

  if (new Date() > record.phoneOtpExpiresAt) {
    return { success: false, error: "OTP has expired. Please request a new code." };
  }

  if (record.phoneOtp !== otp) {
    return { success: false, error: "Invalid OTP. Please try again." };
  }

  await markPhoneVerifiedSettings(userId);
  return { success: true };
}

export async function changeWhatsappPreference(
  userId: string,
  consent: boolean,
): Promise<ActionResult> {
  await updateWhatsappSettings(userId, consent);
  return { success: true };
}

export async function getPhoneAndWhatsappSettings(
  userId: string,
): Promise<ActionResult<{ phone: string | null; phoneVerified: boolean; whatsappConsent: boolean }>> {
  const record = await findOnboardingByUserId(userId);
  if (!record) {
    return { success: false, error: "Settings not found." };
  }

  return {
    success: true,
    data: {
      phone: record.phone,
      phoneVerified: record.phoneVerified,
      whatsappConsent: record.whatsappConsent,
    },
  };
}
