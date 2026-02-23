/**
 * Onboarding Repository Tests — Multi-step questionnaire persistence
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  userOnboarding: {
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    upsert: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findOnboardingByUserId,
  createOnboarding,
  findOrCreateOnboarding,
  updatePhoneOtp,
  markPhoneVerified,
  updateWhatsappConsent,
  updateMarketingFocus,
  updateBusinessType,
  updateBiggestPainPoint,
  updateMailboxCount,
  updateCurrentTools,
  updateTargetSectors,
  updateTeamSize,
  updateGoals,
  updateGeoData,
  updateExperienceDuration,
  updateExpectedReplyRates,
  updateReferralSources,
  updateMonthlyBudget,
  updatePhoneSettings,
  updateWhatsappSettings,
  markPhoneVerifiedSettings,
} from "./onboarding.repository";

describe("OnboardingRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findOnboardingByUserId", () => {
    it("should find onboarding record", async () => {
      mockPrisma.userOnboarding.findUnique.mockResolvedValue({
        id: "ob1",
        currentStep: "PHONE_VERIFICATION",
      });

      const result = await findOnboardingByUserId("user_1");

      expect(result?.currentStep).toBe("PHONE_VERIFICATION");
    });

    it("should return null when not started", async () => {
      mockPrisma.userOnboarding.findUnique.mockResolvedValue(null);

      const result = await findOnboardingByUserId("user_1");

      expect(result).toBeNull();
    });
  });

  describe("createOnboarding", () => {
    it("should create initial onboarding record", async () => {
      mockPrisma.userOnboarding.create.mockResolvedValue({
        id: "ob2",
        userId: "user_1",
        currentStep: "PHONE_VERIFICATION",
      });

      const result = await createOnboarding("user_1");

      expect(result.currentStep).toBe("PHONE_VERIFICATION");
    });
  });

  describe("findOrCreateOnboarding", () => {
    it("should return existing onboarding record", async () => {
      mockPrisma.userOnboarding.findUnique.mockResolvedValue({
        id: "ob1",
        userId: "user_1",
        currentStep: "WHATSAPP_CONSENT",
      });

      const result = await findOrCreateOnboarding("user_1");

      expect(result.id).toBe("ob1");
      expect(mockPrisma.userOnboarding.create).not.toHaveBeenCalled();
    });

    it("should create new record when none exists", async () => {
      mockPrisma.userOnboarding.findUnique.mockResolvedValue(null);
      mockPrisma.userOnboarding.create.mockResolvedValue({
        id: "ob2",
        userId: "user_1",
        currentStep: "PHONE_VERIFICATION",
      });

      const result = await findOrCreateOnboarding("user_1");

      expect(result.id).toBe("ob2");
      expect(mockPrisma.userOnboarding.create).toHaveBeenCalled();
    });
  });

  describe("updatePhoneOtp", () => {
    it("should save phone OTP data", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({
        id: "ob1",
        phone: "+1234567890",
      });

      const result = await updatePhoneOtp("user_1", {
        phone: "+1234567890",
        phoneOtp: "123456",
        phoneOtpExpiresAt: new Date(),
      });

      expect(result.phone).toBe("+1234567890");
    });
  });

  describe("markPhoneVerified", () => {
    it("should mark phone verified and advance step", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({
        id: "ob1",
        phoneVerified: true,
        currentStep: "WHATSAPP_CONSENT",
      });

      const result = await markPhoneVerified("user_1");

      expect(result.phoneVerified).toBe(true);
    });
  });

  describe("updateWhatsappConsent", () => {
    it("should save consent and advance", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({
        id: "ob1",
        whatsappConsent: true,
      });

      const result = await updateWhatsappConsent("user_1", true);

      expect(result.whatsappConsent).toBe(true);
    });
  });

  describe("updateMarketingFocus", () => {
    it("should save marketing focus", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({
        id: "ob1",
        marketingFocus: "B2B",
      });

      const result = await updateMarketingFocus("user_1", "B2B");

      expect(result.marketingFocus).toBe("B2B");
    });
  });

  describe("updateBusinessType", () => {
    it("should save business type", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateBusinessType("user_1", "AGENCY");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });
  });

  describe("updateBiggestPainPoint", () => {
    it("should save pain point with optional other text", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateBiggestPainPoint("user_1", "DELIVERABILITY", "custom text");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should default otherText to null when omitted (?? right branch)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateBiggestPainPoint("user_1", "DELIVERABILITY");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ otherBiggestPainPoint: null }),
        }),
      );
    });
  });

  describe("updateMailboxCount", () => {
    it("should save mailbox count range", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMailboxCount("user_1", "RANGE_50_100");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should handle 'other' value (isEnum = false)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMailboxCount("user_1", "other", "500+");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            mailboxCount: null,
            otherMailboxCount: "500+",
          }),
        }),
      );
    });
  });

  describe("updateCurrentTools", () => {
    it("should save tools array", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateCurrentTools("user_1", ["INSTANTLY", "SMARTLEAD"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should save otherText when provided (?? left branch)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateCurrentTools("user_1", ["OTHER"], "custom tool");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ otherCurrentTool: "custom tool" }),
        }),
      );
    });
  });

  describe("updateTargetSectors", () => {
    it("should save sectors array", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTargetSectors("user_1", ["SAAS", "FINTECH"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should save otherText when provided (?? left branch)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTargetSectors("user_1", ["OTHER"], "custom sector");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ otherTargetSector: "custom sector" }),
        }),
      );
    });
  });

  describe("updateTeamSize", () => {
    it("should save team size", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTeamSize("user_1", "SOLO");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should handle 'other' value (isEnum = false)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTeamSize("user_1", "other", "100+");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            teamSize: null,
            otherTeamSize: "100+",
          }),
        }),
      );
    });
  });

  describe("updateGoals", () => {
    it("should save goals and mark COMPLETED", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({
        id: "ob1",
        currentStep: "COMPLETED",
      });

      const result = await updateGoals("user_1", ["IMPROVE_DELIVERABILITY"]);

      expect(result.currentStep).toBe("COMPLETED");
    });

    it("should save goals with otherText and notes", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateGoals("user_1", ["OTHER"], "custom goal", "some notes");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            otherGoal: "custom goal",
            goalNotes: "some notes",
          }),
        }),
      );
    });
  });

  describe("updateGeoData", () => {
    it("should upsert geo data", async () => {
      mockPrisma.userOnboarding.upsert.mockResolvedValue({ id: "ob1" });

      await updateGeoData("user_1", { country: "US", city: "NYC", timezone: "America/New_York" });

      expect(mockPrisma.userOnboarding.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user_1" } }),
      );
    });
  });

  describe("updateExperienceDuration", () => {
    it("should save enum value", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExperienceDuration("user_1", "ONE_TO_THREE_YEARS");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should handle 'other' value (isEnum = false)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExperienceDuration("user_1", "other", "10+ years");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            experienceDuration: null,
            otherExperienceDuration: "10+ years",
          }),
        }),
      );
    });
  });

  describe("updateExpectedReplyRates", () => {
    it("should save reply rates", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExpectedReplyRates("user_1", ["5_10_PERCENT"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should save otherText when provided (?? left branch)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExpectedReplyRates("user_1", ["OTHER"], "custom rate");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ otherExpectedReplyRate: "custom rate" }),
        }),
      );
    });
  });

  describe("updateReferralSources", () => {
    it("should save referral sources", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateReferralSources("user_1", ["GOOGLE"], "friend");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            referralSources: ["GOOGLE"],
            otherReferralSource: "friend",
          }),
        }),
      );
    });

    it("should default otherText to null when omitted (?? right branch)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateReferralSources("user_1", ["GOOGLE"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ otherReferralSource: null }),
        }),
      );
    });
  });

  describe("updateMonthlyBudget", () => {
    it("should save enum budget", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMonthlyBudget("user_1", "RANGE_500_1000");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });

    it("should handle 'other' value (isEnum = false)", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMonthlyBudget("user_1", "other", "$5000+");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            monthlyBudget: null,
            otherMonthlyBudget: "$5000+",
          }),
        }),
      );
    });
  });

  describe("updatePhoneSettings", () => {
    it("should update phone settings without step change", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updatePhoneSettings("user_1", { phone: "+1234", phoneVerified: true });

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ phone: "+1234", phoneVerified: true }),
        }),
      );
    });
  });

  describe("updateWhatsappSettings", () => {
    it("should update whatsapp consent", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateWhatsappSettings("user_1", true);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ whatsappConsent: true }),
        }),
      );
    });
  });

  describe("markPhoneVerifiedSettings", () => {
    it("should mark phone verified without step change", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await markPhoneVerifiedSettings("user_1");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ phoneVerified: true, phoneOtp: null }),
        }),
      );
    });
  });
});
