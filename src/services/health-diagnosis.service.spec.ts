/**
 * Health Diagnosis Service Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockFindDegraded = jest.fn<any>();

jest.mock("@/repositories/health-diagnosis.repository", () => ({
  findDegradedMailboxesForDiagnosis: mockFindDegraded,
}));

jest.mock("@/lib/diagnosis-rules", () => ({
  DIAGNOSIS_RULES: [
    {
      id: "high-spam",
      severity: "critical" as const,
      title: "High spam rate",
      description: "Spam rate is above threshold",
      recommendation: "Check domain reputation",
      evaluate: (ctx: any) => ctx.spamRate !== null && ctx.spamRate > 0.1,
    },
    {
      id: "low-volume",
      severity: "warning" as const,
      title: "Low volume",
      description: "Not enough emails sent",
      recommendation: "Increase sending volume",
      evaluate: (ctx: any) => ctx.sent < 10,
    },
  ],
}));

import { diagnoseDegradedMailboxes } from "./health-diagnosis.service";

describe("diagnoseDegradedMailboxes", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should return empty array when no degraded mailboxes", async () => {
    mockFindDegraded.mockResolvedValue([]);
    const result = await diagnoseDegradedMailboxes("user-1");
    expect(result).toEqual([]);
  });

  it("should evaluate rules against mailbox data", async () => {
    mockFindDegraded.mockResolvedValue([
      {
        id: "mb-1",
        emailAddress: "test@example.com",
        domain: { name: "example.com" },
        healthScore: 0.6,
        degradedAt: new Date("2026-03-10"),
        warmupStartedAt: new Date("2026-02-01"),
        latestSnapshot: {
          inboxRate: 0.7,
          spamRate: 0.3,
          sent: 100,
          warmupScore: 70,
          dailyLimit: 30,
          accountStatus: "active",
        },
      },
    ]);

    const result = await diagnoseDegradedMailboxes("user-1");
    expect(result).toHaveLength(1);
    expect(result[0].mailboxId).toBe("mb-1");
    expect(result[0].emailAddress).toBe("test@example.com");
    // High spam rate rule should trigger (0.3 > 0.1)
    expect(result[0].diagnoses.some(d => d.ruleId === "high-spam")).toBe(true);
  });

  it("should not trigger rules when conditions are not met", async () => {
    mockFindDegraded.mockResolvedValue([
      {
        id: "mb-2",
        emailAddress: "healthy@example.com",
        domain: { name: "example.com" },
        healthScore: 0.95,
        degradedAt: null,
        warmupStartedAt: null,
        latestSnapshot: {
          inboxRate: 0.95,
          spamRate: 0.05,
          sent: 100,
          warmupScore: null,
          dailyLimit: null,
          accountStatus: null,
        },
      },
    ]);

    const result = await diagnoseDegradedMailboxes("user-1");
    expect(result[0].diagnoses.some(d => d.ruleId === "high-spam")).toBe(false);
    expect(result[0].diagnoses.some(d => d.ruleId === "low-volume")).toBe(false);
  });

  it("should handle mailbox with no snapshot", async () => {
    mockFindDegraded.mockResolvedValue([
      {
        id: "mb-3",
        emailAddress: "no-data@example.com",
        domain: { name: "example.com" },
        healthScore: null,
        degradedAt: null,
        warmupStartedAt: null,
        latestSnapshot: null,
      },
    ]);

    const result = await diagnoseDegradedMailboxes("user-1");
    expect(result).toHaveLength(1);
    // Low volume rule should trigger (sent=0 < 10)
    expect(result[0].diagnoses.some(d => d.ruleId === "low-volume")).toBe(true);
  });
});
