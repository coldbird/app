"use server";

import { withAuth, withAuthValidation } from "@/actions/helpers";
import {
  phoneSubmitSchema,
  otpVerifySchema,
  whatsappConsentSchema,
  marketingFocusSchema,
  businessTypeSchema,
  biggestPainPointSchema,
  mailboxCountSchema,
  currentToolsSchema,
  targetSectorsSchema,
  teamSizeSchema,
  experienceDurationSchema,
  expectedReplyRateSchema,
  referralSourceSchema,
  monthlyBudgetSchema,
  goalsSchema,
  geoDataSchema,
} from "@/lib/validators/onboarding";
import {
  getOrCreateOnboarding,
  sendPhoneOtp,
  verifyPhoneOtp,
  saveWhatsappConsent,
  saveGeoData,
  saveMarketingFocus,
  saveBusinessType,
  saveBiggestPainPoint,
  saveMailboxCount,
  saveCurrentTools,
  saveTargetSectors,
  saveTeamSize,
  saveExperienceDuration,
  saveExpectedReplyRates,
  saveReferralSources,
  saveMonthlyBudget,
  saveGoals,
  changePhone,
  verifyPhoneChange,
  changeWhatsappPreference,
  getPhoneAndWhatsappSettings,
} from "@/services/onboarding.service";

// ── Status ──────────────────────────────────────────────────────

export async function getOnboardingStatusAction() {
  return withAuth((userId) => getOrCreateOnboarding(userId));
}

// ── Phone ───────────────────────────────────────────────────────

export async function sendPhoneOtpAction(rawData: unknown) {
  return withAuthValidation(phoneSubmitSchema, rawData, (data, userId) =>
    sendPhoneOtp(userId, data.phone),
  );
}

export async function verifyPhoneOtpAction(rawData: unknown) {
  return withAuthValidation(otpVerifySchema, rawData, (data, userId) =>
    verifyPhoneOtp(userId, data.phone, data.otp),
  );
}

// ── WhatsApp ────────────────────────────────────────────────────

export async function saveWhatsappConsentAction(rawData: unknown) {
  return withAuthValidation(whatsappConsentSchema, rawData, (data, userId) =>
    saveWhatsappConsent(userId, data.consent),
  );
}

// ── Marketing Focus ─────────────────────────────────────────────

export async function saveMarketingFocusAction(rawData: unknown) {
  return withAuthValidation(marketingFocusSchema, rawData, (data, userId) =>
    saveMarketingFocus(userId, data.focus),
  );
}

// ── Business Type ───────────────────────────────────────────────

export async function saveBusinessTypeAction(rawData: unknown) {
  return withAuthValidation(businessTypeSchema, rawData, (data, userId) =>
    saveBusinessType(userId, data.type),
  );
}

// ── Biggest Pain Point ──────────────────────────────────────────

export async function saveBiggestPainPointAction(rawData: unknown) {
  return withAuthValidation(biggestPainPointSchema, rawData, (data, userId) =>
    saveBiggestPainPoint(userId, data.painPoint, data.otherText),
  );
}

// ── Mailbox Count ───────────────────────────────────────────────

export async function saveMailboxCountAction(rawData: unknown) {
  return withAuthValidation(mailboxCountSchema, rawData, (data, userId) =>
    saveMailboxCount(userId, data.count, data.otherText),
  );
}

// ── Current Tools ───────────────────────────────────────────────

export async function saveCurrentToolsAction(rawData: unknown) {
  return withAuthValidation(currentToolsSchema, rawData, (data, userId) =>
    saveCurrentTools(userId, data.tools, data.otherText),
  );
}

// ── Target Sectors ──────────────────────────────────────────────

export async function saveTargetSectorsAction(rawData: unknown) {
  return withAuthValidation(targetSectorsSchema, rawData, (data, userId) =>
    saveTargetSectors(userId, data.sectors, data.otherText),
  );
}

// ── Team Size ───────────────────────────────────────────────────

export async function saveTeamSizeAction(rawData: unknown) {
  return withAuthValidation(teamSizeSchema, rawData, (data, userId) =>
    saveTeamSize(userId, data.size, data.otherText),
  );
}

// ── Experience Duration ─────────────────────────────────────────

export async function saveExperienceDurationAction(rawData: unknown) {
  return withAuthValidation(experienceDurationSchema, rawData, (data, userId) =>
    saveExperienceDuration(userId, data.duration, data.otherText),
  );
}

// ── Expected Reply Rate ─────────────────────────────────────────

export async function saveExpectedReplyRateAction(rawData: unknown) {
  return withAuthValidation(expectedReplyRateSchema, rawData, (data, userId) =>
    saveExpectedReplyRates(userId, data.rates, data.otherText),
  );
}

// ── Referral Source ─────────────────────────────────────────────

export async function saveReferralSourceAction(rawData: unknown) {
  return withAuthValidation(referralSourceSchema, rawData, (data, userId) =>
    saveReferralSources(userId, data.sources, data.otherText),
  );
}

// ── Monthly Budget ──────────────────────────────────────────────

export async function saveMonthlyBudgetAction(rawData: unknown) {
  return withAuthValidation(monthlyBudgetSchema, rawData, (data, userId) =>
    saveMonthlyBudget(userId, data.budget, data.otherText),
  );
}

// ── Goals ────────────────────────────────────────────────────────

export async function saveGoalsAction(rawData: unknown) {
  return withAuthValidation(goalsSchema, rawData, (data, userId) =>
    saveGoals(userId, data.goals, data.otherText, data.notes),
  );
}

// ── Geo Data ────────────────────────────────────────────────────

export async function saveGeoDataAction(rawData: unknown) {
  return withAuthValidation(geoDataSchema, rawData, (data, userId) =>
    saveGeoData(userId, data),
  );
}

// ── Settings (Account page) ─────────────────────────────────────

export async function getPhoneSettingsAction() {
  return withAuth((userId) => getPhoneAndWhatsappSettings(userId));
}

export async function changePhoneAction(rawData: unknown) {
  return withAuthValidation(phoneSubmitSchema, rawData, (data, userId) =>
    changePhone(userId, data.phone),
  );
}

export async function verifyPhoneChangeAction(rawData: unknown) {
  return withAuthValidation(otpVerifySchema, rawData, (data, userId) =>
    verifyPhoneChange(userId, data.phone, data.otp),
  );
}

export async function changeWhatsappPreferenceAction(rawData: unknown) {
  return withAuthValidation(whatsappConsentSchema, rawData, (data, userId) =>
    changeWhatsappPreference(userId, data.consent),
  );
}
