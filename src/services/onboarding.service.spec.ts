/**
 * Onboarding Service Tests — User Flow Step B: User Onboarding (14-step questionnaire)
 *
 * Breaking Point Analysis:
 * - onboarding.repository: all 20+ update functions
 * - lib/twilio: sendSms, generateOtp, getOtpExpiry
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/onboarding.repository");
jest.mock("@/lib/twilio");
jest.mock("@/lib/phone-verification", () => ({
  isPhoneVerificationEnabled: jest.fn(() => true),
  PHONE_VERIFICATION_DISABLED_MESSAGE: "Phone verification is not available yet.",
}));

import { isPhoneVerificationEnabled } from "@/lib/phone-verification";
import {
  getOrCreateOnboarding,
  sendPhoneOtp,
  verifyPhoneOtp,
  saveWhatsappConsent,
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
  getPhoneAndWhatsappSettings,
  saveGeoData,
  verifyPhoneChange,
  changeWhatsappPreference,
} from "./onboarding.service";

const onboardingRepo = require("@/repositories/onboarding.repository") as {
  findOnboardingByUserId: jest.Mock<any>;
  createOnboarding: jest.Mock<any>;
  updatePhoneOtp: jest.Mock<any>;
  markPhoneVerified: jest.Mock<any>;
  updateWhatsappConsent: jest.Mock<any>;
  updateMarketingFocus: jest.Mock<any>;
  updateBusinessType: jest.Mock<any>;
  updateBiggestPainPoint: jest.Mock<any>;
  updateMailboxCount: jest.Mock<any>;
  updateCurrentTools: jest.Mock<any>;
  updateTargetSectors: jest.Mock<any>;
  updateTeamSize: jest.Mock<any>;
  updateExperienceDuration: jest.Mock<any>;
  updateExpectedReplyRates: jest.Mock<any>;
  updateReferralSources: jest.Mock<any>;
  updateMonthlyBudget: jest.Mock<any>;
  updateGoals: jest.Mock<any>;
  updatePhoneSettings: jest.Mock<any>;
  markPhoneVerifiedSettings: jest.Mock<any>;
  updateGeoData: jest.Mock<any>;
  updateWhatsappSettings: jest.Mock<any>;
};

const twilio = require("@/lib/twilio") as {
  sendSms: jest.Mock<any>;
  generateOtp: jest.Mock<any>;
  getOtpExpiry: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("OnboardingService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (isPhoneVerificationEnabled as jest.Mock<any>).mockReturnValue(true);
    twilio.generateOtp.mockReturnValue("123456");
    twilio.getOtpExpiry.mockReturnValue(new Date("2026-02-19T01:00:00Z"));
  });

  // ─── Get or Create Onboarding ──────────────────────────────────────────────

  describe("getOrCreateOnboarding", () => {
    it("should return existing onboarding status", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        currentStep: "MARKETING_FOCUS",
      });

      const result = await getOrCreateOnboarding(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data?.currentStep).toBe("MARKETING_FOCUS");
    });

    it("should create onboarding if none exists", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue(null);
      onboardingRepo.createOnboarding.mockResolvedValue({
        currentStep: "PHONE_VERIFICATION",
      });

      const result = await getOrCreateOnboarding(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data?.currentStep).toBe("PHONE_VERIFICATION");
      expect(onboardingRepo.createOnboarding).toHaveBeenCalledWith(USER_ID);
    });
  });

  // ─── Phone OTP ─────────────────────────────────────────────────────────────

  describe("when phone verification is disabled", () => {
    beforeEach(() => {
      (isPhoneVerificationEnabled as jest.Mock<any>).mockReturnValue(false);
    });

    it("should not send an OTP from sendPhoneOtp", async () => {
      const result = await sendPhoneOtp(USER_ID, "+1234567890");

      expect(result).toEqual({ success: false, error: "Phone verification is not available yet." });
      expect(onboardingRepo.updatePhoneOtp).not.toHaveBeenCalled();
      expect(twilio.sendSms).not.toHaveBeenCalled();
    });

    it("should not send an OTP from changePhone", async () => {
      const result = await changePhone(USER_ID, "+1999999999");

      expect(result).toEqual({ success: false, error: "Phone verification is not available yet." });
      expect(onboardingRepo.updatePhoneSettings).not.toHaveBeenCalled();
      expect(twilio.sendSms).not.toHaveBeenCalled();
    });
  });

  describe("sendPhoneOtp", () => {
    it("should generate OTP and send via SMS", async () => {
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: true });

      const result = await sendPhoneOtp(USER_ID, "+1234567890");

      expect(result.success).toBe(true);
      expect(onboardingRepo.updatePhoneOtp).toHaveBeenCalledWith(USER_ID, {
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: expect.any(Date),
      });
      expect(twilio.sendSms).toHaveBeenCalledWith(
        "+1234567890",
        expect.stringContaining("123456"),
      );
    });

    it("should fail if SMS sending fails", async () => {
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: false, error: "Twilio error" });

      const result = await sendPhoneOtp(USER_ID, "+1234567890");

      expect(result.success).toBe(false);
    });

    it("should use fallback error message when SMS error is undefined", async () => {
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: false });

      const result = await sendPhoneOtp(USER_ID, "+1234567890");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to send OTP.");
    });
  });

  describe("verifyPhoneOtp", () => {
    it("should verify correct OTP", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });
      onboardingRepo.markPhoneVerified.mockResolvedValue(undefined);

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "123456");

      expect(result.success).toBe(true);
      expect(onboardingRepo.markPhoneVerified).toHaveBeenCalledWith(USER_ID);
    });

    it("should fail with wrong OTP", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "000000");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid OTP");
    });

    it("should fail with expired OTP", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-01-01"),
      });

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail with phone number mismatch", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1111111111",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const result = await verifyPhoneOtp(USER_ID, "+9999999999", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("mismatch");
    });

    it("should fail when no OTP was sent", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneOtp: null,
        phoneOtpExpiresAt: null,
      });

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No OTP");
    });

    it("should fail when phoneOtp exists but phoneOtpExpiresAt is null", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: null,
      });

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No OTP");
    });

    it("should fail when onboarding record not found", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue(null);

      const result = await verifyPhoneOtp(USER_ID, "+1234567890", "123456");

      expect(result.success).toBe(false);
    });
  });

  // ─── Onboarding Steps ──────────────────────────────────────────────────────

  describe("saveWhatsappConsent", () => {
    it("should save consent preference", async () => {
      onboardingRepo.updateWhatsappConsent.mockResolvedValue(undefined);

      const result = await saveWhatsappConsent(USER_ID, true);

      expect(result.success).toBe(true);
      expect(onboardingRepo.updateWhatsappConsent).toHaveBeenCalledWith(USER_ID, true);
    });
  });

  describe("saveMarketingFocus", () => {
    it("should save B2B marketing focus", async () => {
      onboardingRepo.updateMarketingFocus.mockResolvedValue(undefined);

      const result = await saveMarketingFocus(USER_ID, "B2B");

      expect(result.success).toBe(true);
    });

    it("should save B2C marketing focus", async () => {
      onboardingRepo.updateMarketingFocus.mockResolvedValue(undefined);

      const result = await saveMarketingFocus(USER_ID, "B2C");

      expect(result.success).toBe(true);
    });

    it("should save BOTH marketing focus", async () => {
      onboardingRepo.updateMarketingFocus.mockResolvedValue(undefined);

      const result = await saveMarketingFocus(USER_ID, "BOTH");

      expect(result.success).toBe(true);
    });
  });

  describe("saveBusinessType", () => {
    it("should save business type", async () => {
      onboardingRepo.updateBusinessType.mockResolvedValue(undefined);

      const result = await saveBusinessType(USER_ID, "AGENCY");

      expect(result.success).toBe(true);
    });
  });

  describe("saveBiggestPainPoint", () => {
    it("should save pain point", async () => {
      onboardingRepo.updateBiggestPainPoint.mockResolvedValue(undefined);

      const result = await saveBiggestPainPoint(USER_ID, "DELIVERABILITY");

      expect(result.success).toBe(true);
    });

    it("should save pain point with other text", async () => {
      onboardingRepo.updateBiggestPainPoint.mockResolvedValue(undefined);

      const result = await saveBiggestPainPoint(USER_ID, "OTHER", "Custom pain point");

      expect(result.success).toBe(true);
    });
  });

  describe("saveMailboxCount", () => {
    it("should save mailbox count range", async () => {
      onboardingRepo.updateMailboxCount.mockResolvedValue(undefined);

      const result = await saveMailboxCount(USER_ID, "RANGE_50_100");

      expect(result.success).toBe(true);
    });
  });

  describe("saveCurrentTools", () => {
    it("should save multiple tool selections", async () => {
      onboardingRepo.updateCurrentTools.mockResolvedValue(undefined);

      const result = await saveCurrentTools(USER_ID, ["INSTANTLY", "SMARTLEAD"]);

      expect(result.success).toBe(true);
    });
  });

  describe("saveTargetSectors", () => {
    it("should save target sectors", async () => {
      onboardingRepo.updateTargetSectors.mockResolvedValue(undefined);

      const result = await saveTargetSectors(USER_ID, ["SAAS", "ECOMMERCE"]);

      expect(result.success).toBe(true);
    });
  });

  describe("saveTeamSize", () => {
    it("should save team size", async () => {
      onboardingRepo.updateTeamSize.mockResolvedValue(undefined);

      const result = await saveTeamSize(USER_ID, "SOLO");

      expect(result.success).toBe(true);
    });
  });

  describe("saveExperienceDuration", () => {
    it("should save experience duration", async () => {
      onboardingRepo.updateExperienceDuration.mockResolvedValue(undefined);

      const result = await saveExperienceDuration(USER_ID, "ONE_TO_THREE_YEARS");

      expect(result.success).toBe(true);
    });
  });

  describe("saveExpectedReplyRates", () => {
    it("should save expected reply rates", async () => {
      onboardingRepo.updateExpectedReplyRates.mockResolvedValue(undefined);

      const result = await saveExpectedReplyRates(USER_ID, ["1_TO_3_PERCENT"]);

      expect(result.success).toBe(true);
    });
  });

  describe("saveReferralSources", () => {
    it("should save referral sources", async () => {
      onboardingRepo.updateReferralSources.mockResolvedValue(undefined);

      const result = await saveReferralSources(USER_ID, ["GOOGLE", "TWITTER"]);

      expect(result.success).toBe(true);
    });
  });

  describe("saveMonthlyBudget", () => {
    it("should save monthly budget", async () => {
      onboardingRepo.updateMonthlyBudget.mockResolvedValue(undefined);

      const result = await saveMonthlyBudget(USER_ID, "USD_100_500");

      expect(result.success).toBe(true);
    });
  });

  describe("saveGoals", () => {
    it("should save goals with notes", async () => {
      onboardingRepo.updateGoals.mockResolvedValue(undefined);

      const result = await saveGoals(
        USER_ID,
        ["IMPROVE_DELIVERABILITY", "SCALE_OUTREACH"],
        undefined,
        "Want to reach 100 emails/day",
      );

      expect(result.success).toBe(true);
    });

    it("should save goals with other text", async () => {
      onboardingRepo.updateGoals.mockResolvedValue(undefined);

      const result = await saveGoals(USER_ID, ["OTHER"], "Custom goal");

      expect(result.success).toBe(true);
    });
  });

  // ── Settings functions ──────────────────────────────────────────

  describe("changePhone", () => {
    it("should send OTP and return success", async () => {
      onboardingRepo.updatePhoneSettings.mockResolvedValue(undefined);
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: true });

      const result = await changePhone(USER_ID, "+1999999999");

      expect(result.success).toBe(true);
      expect(onboardingRepo.updatePhoneSettings).toHaveBeenCalledWith(USER_ID, {
        phone: "+1999999999",
        phoneVerified: false,
      });
    });

    it("should return fallback error when SMS fails without error message", async () => {
      onboardingRepo.updatePhoneSettings.mockResolvedValue(undefined);
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: false });

      const result = await changePhone(USER_ID, "+1999999999");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to send OTP.");
    });

    it("should return provider error when SMS fails with error message (L256 ?? left branch)", async () => {
      onboardingRepo.updatePhoneSettings.mockResolvedValue(undefined);
      onboardingRepo.updatePhoneOtp.mockResolvedValue(undefined);
      twilio.sendSms.mockResolvedValue({ success: false, error: "Twilio rate limit exceeded" });

      const result = await changePhone(USER_ID, "+1999999999");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Twilio rate limit exceeded");
    });
  });

  describe("getPhoneAndWhatsappSettings", () => {
    it("should return phone settings when record exists", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneVerified: true,
        whatsappConsent: false,
      });

      const result = await getPhoneAndWhatsappSettings(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data?.phone).toBe("+1234567890");
    });

    it("should return error when record not found", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue(null);

      const result = await getPhoneAndWhatsappSettings(USER_ID);

      expect(result.success).toBe(false);
    });
  });

  // ─── saveGeoData ──────────────────────────────────────────────────────────

  describe("saveGeoData", () => {
    it("should save geographic data from IP lookup", async () => {
      onboardingRepo.updateGeoData.mockResolvedValue(undefined);

      const geoData = {
        ip: "1.2.3.4",
        city: "Mumbai",
        state: "Maharashtra",
        country: "IN",
        timezone: "Asia/Kolkata",
      };
      const result = await saveGeoData(USER_ID, geoData);

      expect(result.success).toBe(true);
      expect(onboardingRepo.updateGeoData).toHaveBeenCalledWith(USER_ID, geoData);
    });
  });

  // ─── verifyPhoneChange ────────────────────────────────────────────────────

  describe("verifyPhoneChange", () => {
    it("should verify OTP and mark phone as verified", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });
      onboardingRepo.markPhoneVerifiedSettings.mockResolvedValue(undefined);

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "123456");

      expect(result.success).toBe(true);
      expect(onboardingRepo.markPhoneVerifiedSettings).toHaveBeenCalledWith(USER_ID);
    });

    it("should fail when record not found", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue(null);

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "123456");
      expect(result.success).toBe(false);
    });

    it("should fail on phone mismatch", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1111111111",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "123456");
      expect(result.success).toBe(false);
      expect(result.error).toContain("mismatch");
    });

    it("should fail on expired OTP", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-01-01"),
      });

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "123456");
      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail on wrong OTP", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "000000");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid OTP");
    });

    it("should fail when no OTP was sent", async () => {
      onboardingRepo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: null,
        phoneOtpExpiresAt: null,
      });

      const result = await verifyPhoneChange(USER_ID, "+9876543210", "123456");
      expect(result.success).toBe(false);
      expect(result.error).toContain("No OTP");
    });
  });

  // ─── changeWhatsappPreference ─────────────────────────────────────────────

  describe("changeWhatsappPreference", () => {
    it("should update whatsapp preference", async () => {
      onboardingRepo.updateWhatsappSettings.mockResolvedValue(undefined);

      const result = await changeWhatsappPreference(USER_ID, true);

      expect(result.success).toBe(true);
      expect(onboardingRepo.updateWhatsappSettings).toHaveBeenCalledWith(USER_ID, true);
    });

    it("should allow opting out", async () => {
      onboardingRepo.updateWhatsappSettings.mockResolvedValue(undefined);

      const result = await changeWhatsappPreference(USER_ID, false);

      expect(result.success).toBe(true);
      expect(onboardingRepo.updateWhatsappSettings).toHaveBeenCalledWith(USER_ID, false);
    });
  });
});
