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
  });

  describe("updateMailboxCount", () => {
    it("should save mailbox count range", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMailboxCount("user_1", "RANGE_50_100");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });
  });

  describe("updateCurrentTools", () => {
    it("should save tools array", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateCurrentTools("user_1", ["INSTANTLY", "SMARTLEAD"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });
  });

  describe("updateTargetSectors", () => {
    it("should save sectors array", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTargetSectors("user_1", ["SAAS", "FINTECH"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
    });
  });

  describe("updateTeamSize", () => {
    it("should save team size", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateTeamSize("user_1", "SOLO");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalled();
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
  });
});
