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
  });
});
