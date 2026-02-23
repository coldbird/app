/**
 * Health Diagnosis Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import { findDegradedMailboxesForDiagnosis } from "./health-diagnosis.repository";

describe("HealthDiagnosisRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findDegradedMailboxesForDiagnosis", () => {
    it("should return degraded mailboxes with snapshot data", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        {
          id: "mb1",
          isDegraded: true,
          healthScore: 0.3,
          emailAddress: "bad@example.com",
          degradedAt: new Date(),
          domain: { name: "example.com" },
          sequencerMailboxes: [],
          healthSnapshots: [],
        },
      ]);

      const result = await findDegradedMailboxesForDiagnosis("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].healthScore).toBe(0.3);
      expect(result[0].domain).toEqual({ name: "example.com" });
    });

    it("should return empty array when no degraded mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      const result = await findDegradedMailboxesForDiagnosis("user_1");

      expect(result).toEqual([]);
    });

    it("should map warmupStartedAt from sequencer when present", async () => {
      const warmupDate = new Date("2026-02-01");
      mockPrisma.mailbox.findMany.mockResolvedValue([
        {
          id: "mb1",
          emailAddress: "test@example.com",
          healthScore: 0.4,
          degradedAt: new Date(),
          domain: { name: "example.com" },
          sequencerMailboxes: [{ warmupStartedAt: warmupDate }],
          healthSnapshots: [{ inboxRate: 0.5, spamRate: 0.3, sent: 50, warmupScore: 80, dailyLimit: 20, accountStatus: "active" }],
        },
      ]);

      const result = await findDegradedMailboxesForDiagnosis("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].warmupStartedAt).toEqual(warmupDate);
      expect(result[0].latestSnapshot).toEqual(
        expect.objectContaining({ inboxRate: 0.5 }),
      );
    });
  });
});
