/**
 * Health Settings Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  healthSettings: {
    findUnique: jest.fn<any>(),
    upsert: jest.fn<any>(),
    findMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findHealthSettingsByUserId,
  upsertHealthSettings,
  findAllHealthSettings,
} from "./health-settings.repository";

describe("HealthSettingsRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findHealthSettingsByUserId", () => {
    it("should find settings for user", async () => {
      mockPrisma.healthSettings.findUnique.mockResolvedValue({
        userId: "u1",
        autoSuspend: false,
      });

      const result = await findHealthSettingsByUserId("u1");

      expect(result?.autoSuspend).toBe(false);
    });

    it("should return null when not configured", async () => {
      mockPrisma.healthSettings.findUnique.mockResolvedValue(null);

      const result = await findHealthSettingsByUserId("u1");

      expect(result).toBeNull();
    });
  });

  describe("upsertHealthSettings", () => {
    it("should create or update settings", async () => {
      mockPrisma.healthSettings.upsert.mockResolvedValue({
        userId: "u1",
        autoSuspend: true,
        inboxRateThreshold: 0.85,
      });

      const result = await upsertHealthSettings("u1", {
        autoSuspend: true,
        inboxRateThreshold: 0.85,
        domainDegradationRatio: 0.75,
      });

      expect(result.autoSuspend).toBe(true);
    });
  });

  describe("findAllHealthSettings", () => {
    it("should return all users settings for cron", async () => {
      mockPrisma.healthSettings.findMany.mockResolvedValue([
        { userId: "u1" },
        { userId: "u2" },
      ]);

      const result = await findAllHealthSettings();

      expect(result).toHaveLength(2);
    });
  });
});
