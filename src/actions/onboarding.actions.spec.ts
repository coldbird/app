/**
 * Onboarding Actions Tests — 14-step questionnaire flow
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/onboarding.service");

import {
  getOnboardingStatusAction,
  sendPhoneOtpAction,
  verifyPhoneOtpAction,
  saveWhatsappConsentAction,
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
  saveGeoDataAction,
  getPhoneSettingsAction,
  changePhoneAction,
  verifyPhoneChangeAction,
  changeWhatsappPreferenceAction,
} from "./onboarding.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const onboardingService = require("@/services/onboarding.service") as {
  getOrCreateOnboarding: jest.Mock<any>;
  sendPhoneOtp: jest.Mock<any>;
  verifyPhoneOtp: jest.Mock<any>;
  saveWhatsappConsent: jest.Mock<any>;
  saveMarketingFocus: jest.Mock<any>;
  saveBusinessType: jest.Mock<any>;
  saveBiggestPainPoint: jest.Mock<any>;
  saveMailboxCount: jest.Mock<any>;
  saveCurrentTools: jest.Mock<any>;
  saveTargetSectors: jest.Mock<any>;
  saveTeamSize: jest.Mock<any>;
  saveExperienceDuration: jest.Mock<any>;
  saveExpectedReplyRates: jest.Mock<any>;
  saveReferralSources: jest.Mock<any>;
  saveMonthlyBudget: jest.Mock<any>;
  saveGoals: jest.Mock<any>;
  saveGeoData: jest.Mock<any>;
  getPhoneAndWhatsappSettings: jest.Mock<any>;
  changePhone: jest.Mock<any>;
  verifyPhoneChange: jest.Mock<any>;
  changeWhatsappPreference: jest.Mock<any>;
};

describe("OnboardingActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("getOnboardingStatusAction", () => {
    it("should return onboarding status when authenticated", async () => {
      onboardingService.getOrCreateOnboarding.mockResolvedValue({
        success: true,
        data: { currentStep: "PHONE_VERIFICATION" },
      });

      const result = await getOnboardingStatusAction();

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await getOnboardingStatusAction();

      expect(result.success).toBe(false);
    });
  });

  describe("sendPhoneOtpAction", () => {
    it("should send OTP with valid phone", async () => {
      onboardingService.sendPhoneOtp.mockResolvedValue({ success: true });

      const result = await sendPhoneOtpAction({ phone: "+1234567890" });

      expect(result.success).toBe(true);
    });

    it("should fail validation with invalid phone", async () => {
      const result = await sendPhoneOtpAction({ phone: "not-a-phone" });

      expect(result.success).toBe(false);
    });
  });

  describe("verifyPhoneOtpAction", () => {
    it("should verify correct OTP", async () => {
      onboardingService.verifyPhoneOtp.mockResolvedValue({ success: true });

      const result = await verifyPhoneOtpAction({
        phone: "+1234567890",
        otp: "123456",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("saveWhatsappConsentAction", () => {
    it("should save consent", async () => {
      onboardingService.saveWhatsappConsent.mockResolvedValue({ success: true });

      const result = await saveWhatsappConsentAction({ consent: true });

      expect(result.success).toBe(true);
    });
  });

  describe("saveMarketingFocusAction", () => {
    it("should save marketing focus", async () => {
      onboardingService.saveMarketingFocus.mockResolvedValue({ success: true });

      const result = await saveMarketingFocusAction({ focus: "B2B" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveBusinessTypeAction", () => {
    it("should save business type", async () => {
      onboardingService.saveBusinessType.mockResolvedValue({ success: true });

      const result = await saveBusinessTypeAction({ type: "AGENCY" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveBiggestPainPointAction", () => {
    it("should save pain point", async () => {
      onboardingService.saveBiggestPainPoint.mockResolvedValue({ success: true });

      const result = await saveBiggestPainPointAction({ painPoint: "DELIVERABILITY" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveMailboxCountAction", () => {
    it("should save mailbox count", async () => {
      onboardingService.saveMailboxCount.mockResolvedValue({ success: true });

      const result = await saveMailboxCountAction({ count: "RANGE_50_100" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveCurrentToolsAction", () => {
    it("should save tools selection", async () => {
      onboardingService.saveCurrentTools.mockResolvedValue({ success: true });

      const result = await saveCurrentToolsAction({ tools: ["INSTANTLY"] });

      expect(result.success).toBe(true);
    });
  });

  describe("saveTargetSectorsAction", () => {
    it("should save target sectors", async () => {
      onboardingService.saveTargetSectors.mockResolvedValue({ success: true });

      const result = await saveTargetSectorsAction({ sectors: ["SAAS"] });

      expect(result.success).toBe(true);
    });
  });

  describe("saveTeamSizeAction", () => {
    it("should save team size", async () => {
      onboardingService.saveTeamSize.mockResolvedValue({ success: true });

      const result = await saveTeamSizeAction({ size: "SOLO" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveExperienceDurationAction", () => {
    it("should save experience duration", async () => {
      onboardingService.saveExperienceDuration.mockResolvedValue({ success: true });

      const result = await saveExperienceDurationAction({ duration: "ONE_TO_THREE_YEARS" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveExpectedReplyRateAction", () => {
    it("should save expected reply rates", async () => {
      onboardingService.saveExpectedReplyRates.mockResolvedValue({ success: true });

      const result = await saveExpectedReplyRateAction({ rates: ["1_TO_3_PERCENT"] });

      expect(result.success).toBe(true);
    });
  });

  describe("saveReferralSourceAction", () => {
    it("should save referral sources", async () => {
      onboardingService.saveReferralSources.mockResolvedValue({ success: true });

      const result = await saveReferralSourceAction({ sources: ["GOOGLE"] });

      expect(result.success).toBe(true);
    });
  });

  describe("saveMonthlyBudgetAction", () => {
    it("should save monthly budget", async () => {
      onboardingService.saveMonthlyBudget.mockResolvedValue({ success: true });

      const result = await saveMonthlyBudgetAction({ budget: "USD_100_500" });

      expect(result.success).toBe(true);
    });
  });

  describe("saveGoalsAction", () => {
    it("should save goals", async () => {
      onboardingService.saveGoals.mockResolvedValue({ success: true });

      const result = await saveGoalsAction({
        goals: ["IMPROVE_DELIVERABILITY"],
      });

      expect(result.success).toBe(true);
    });
  });

  // ─── Small onboarding actions (settings) ─────────────────────────────────

  describe("saveGeoDataAction", () => {
    it("should delegate to saveGeoData", async () => {
      onboardingService.saveGeoData.mockResolvedValue({ success: true });
      const result = await saveGeoDataAction({
        country: "US",
        region: "CA",
        city: "SF",
        timezone: "America/Los_Angeles",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("getPhoneSettingsAction", () => {
    it("should delegate to getPhoneAndWhatsappSettings", async () => {
      onboardingService.getPhoneAndWhatsappSettings.mockResolvedValue({
        success: true,
        data: { phone: "+1234567890", whatsappConsent: false },
      });
      const result = await getPhoneSettingsAction();
      expect(result.success).toBe(true);
    });
  });

  describe("changePhoneAction", () => {
    it("should delegate to changePhone", async () => {
      onboardingService.changePhone.mockResolvedValue({ success: true });
      const result = await changePhoneAction({ phone: "+1234567890" });
      expect(result.success).toBe(true);
    });
  });

  describe("verifyPhoneChangeAction", () => {
    it("should delegate to verifyPhoneChange", async () => {
      onboardingService.verifyPhoneChange.mockResolvedValue({ success: true });
      const result = await verifyPhoneChangeAction({
        phone: "+1234567890",
        otp: "123456",
      });
      expect(result.success).toBe(true);
    });
  });

  describe("changeWhatsappPreferenceAction", () => {
    it("should delegate to changeWhatsappPreference", async () => {
      onboardingService.changeWhatsappPreference.mockResolvedValue({ success: true });
      const result = await changeWhatsappPreferenceAction({ consent: true });
      expect(result.success).toBe(true);
    });
  });
});
