/**
 * Spam Test Service — CSV Export & Verdict tests
 *
 * New column order (verdict-first):
 *  0  Verdict
 *  1  Severity
 *  2  Verdict Reason
 *  3  Email
 *  4  Mailbox Status
 *  5  Domain
 *  6  Domain Age (Days)
 *  7  Health Score
 *  8  Avg Spam Test %
 *  9  Last Spam Test %
 * 10  2nd Last Spam Test %
 * 11  3rd Last Spam Test %
 * 12  4th Last Spam Test %
 * 13  Last Spam Test Date
 * 14  Inbox Rate (Warmup %)
 * 15  Spam Rate (Warmup %)
 * 16  Reply Rate (Warmup %)
 * 17  Customer Name
 * 18  Profile Name
 * 19  Provider
 * 20  Sequencer Name
 * 21  Warmup Status
 * 22  Total Warmup Emails
 * 23  To Spam
 * 24  Creation Date
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/spam-test.repository");

import { generateSpamTestExportCsv, computeVerdict } from "./spam-test.service";

const repo = require("@/repositories/spam-test.repository") as {
  findMailboxesForSpamTestExport: jest.Mock<any>;
};

/** Parse a CSV row respecting quoted fields */
function parseCsvRow(row: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (inQuotes) {
      if (ch === '"' && row[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cols.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current);
  return cols;
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

function makeMailbox(overrides: Record<string, unknown> = {}) {
  return {
    id: "mb-1",
    emailAddress: "john@acme.com",
    provider: "GSUITE",
    status: "ACTIVE",
    createdAt: new Date("2025-06-01"),
    domain: {
      name: "acme.com",
      createdAt: new Date("2025-01-01"),
      customer: { name: "Acme Corp" },
    },
    virtualProfile: { firstName: "John", lastName: "Doe" },
    sequencerMailboxes: [
      { warmupStatus: "WARMING", sequencer: { name: "Outreach-v1" } },
    ],
    dailySummaries: [
      { sent: 50, landedSpam: 5, landedInbox: 40, replied: 10, inboxRate: 0.80, spamRate: 0.10, healthScore: 0.75 },
      { sent: 30, landedSpam: 3, landedInbox: 25, replied: 5, inboxRate: 0.833, spamRate: 0.10, healthScore: 0.80 },
    ],
    spamTests: [
      { inboxRate: 0.90, scheduledAt: new Date("2025-06-10") },
      { inboxRate: 0.80, scheduledAt: new Date("2025-06-09") },
      { inboxRate: 0.70, scheduledAt: new Date("2025-06-08") },
    ],
    ...overrides,
  };
}

// ─── computeVerdict unit tests ───────────────────────────────────────────────

describe("computeVerdict", () => {
  it("should return NO_DATA when no tests completed", () => {
    const result = computeVerdict({
      avgSpamTestPct: null,
      testScoresPct: [],
      warmupInboxPct: 80,
      domainAgeDays: 45,
    });
    expect(result.verdict).toBe("NO_DATA");
    expect(result.severity).toBe(0);
  });

  it("should return NEW when domain age < 21 days", () => {
    const result = computeVerdict({
      avgSpamTestPct: 30,
      testScoresPct: [30],
      warmupInboxPct: 50,
      domainAgeDays: 14,
    });
    expect(result.verdict).toBe("NEW");
    expect(result.severity).toBe(0);
    expect(result.reason).toContain("14d");
  });

  it("should return RECREATE when avg < 25%, domain > 30d, warmup < 30%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 18,
      testScoresPct: [15, 20, 19],
      warmupInboxPct: 22,
      domainAgeDays: 45,
    });
    expect(result.verdict).toBe("RECREATE");
    expect(result.severity).toBe(1);
    expect(result.reason).toContain("burned");
  });

  it("should NOT recreate when warmup inbox is above 30%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 18,
      testScoresPct: [15, 20, 19],
      warmupInboxPct: 50,
      domainAgeDays: 45,
    });
    // Falls through to SUSPEND instead
    expect(result.verdict).toBe("SUSPEND");
    expect(result.severity).toBe(2);
  });

  it("should return SUSPEND when avg < 50%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 38,
      testScoresPct: [35, 40, 39],
      warmupInboxPct: 60,
      domainAgeDays: 45,
    });
    expect(result.verdict).toBe("SUSPEND");
    expect(result.severity).toBe(2);
  });

  it("should return CONFLICTING when spam test > 75% but warmup < 50%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 82,
      testScoresPct: [82],
      warmupInboxPct: 35,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("CONFLICTING");
    expect(result.severity).toBe(3);
    expect(result.reason).toContain("signals disagree");
  });

  it("should return DECLINING when last 3+ tests drop 5+ pts each", () => {
    // Newest first: 60, 70, 80 → chronological: 80→70→60 (each drops 10)
    const result = computeVerdict({
      avgSpamTestPct: 70,
      testScoresPct: [60, 70, 80],
      warmupInboxPct: 70,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("DECLINING");
    expect(result.severity).toBe(3);
    expect(result.reason).toContain("→");
  });

  it("should return PAUSE when avg 50-70%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 62,
      testScoresPct: [62, 63, 61],
      warmupInboxPct: 70,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("PAUSE");
    expect(result.severity).toBe(4);
  });

  it("should return RECOVERING when avg < 70% but trend is up", () => {
    // Newest first: 68, 60, 50 → chronological: 50→60→68 (each up 8+)
    const result = computeVerdict({
      avgSpamTestPct: 59,
      testScoresPct: [68, 60, 50],
      warmupInboxPct: 70,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("RECOVERING");
    expect(result.severity).toBe(5);
    expect(result.reason).toContain("improving");
  });

  it("should return REDUCE when avg 70-80%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 74,
      testScoresPct: [74, 75, 73],
      warmupInboxPct: 80,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("REDUCE");
    expect(result.severity).toBe(5);
  });

  it("should return RECOVERING for 70-80% range with upward trend", () => {
    // Newest first: 78, 72, 65 → chronological: 65→72→78 (up 7, 6)
    const result = computeVerdict({
      avgSpamTestPct: 72,
      testScoresPct: [78, 72, 65],
      warmupInboxPct: 80,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("RECOVERING");
    expect(result.severity).toBe(5);
  });

  it("should return HEALTHY when avg > 80%", () => {
    const result = computeVerdict({
      avgSpamTestPct: 88,
      testScoresPct: [88, 90, 85],
      warmupInboxPct: 92,
      domainAgeDays: 60,
    });
    expect(result.verdict).toBe("HEALTHY");
    expect(result.severity).toBe(6);
    expect(result.reason).toContain("all clear");
  });
});

// ─── CSV Export integration tests ────────────────────────────────────────────

describe("generateSpamTestExportCsv", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should include Verdict, Severity, Verdict Reason as first 3 columns", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const lines = result.data!.split("\n");

    expect(lines[0]).toMatch(/^Verdict,Severity,Verdict Reason,Email/);
    const cols = parseCsvRow(lines[1]);
    // Default fixture: avg 80%, warmup 80% — chronological trend 70→80→90 (increasing)
    expect(["HEALTHY", "DECLINING", "REDUCE", "RECOVERING"]).toContain(cols[0]);
    expect(Number(cols[1])).toBeGreaterThanOrEqual(0);
  });

  it("should multiply rates by 100 to show real percentages", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = parseCsvRow(result.data!.split("\n")[1]);

    expect(cols[14]).toBe("80.0"); // Inbox Rate
    expect(cols[15]).toBe("10.0"); // Spam Rate
    expect(cols[7]).toBe("75.0"); // Health Score
  });

  it("should compute correct warmup totals", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = parseCsvRow(result.data!.split("\n")[1]);

    expect(cols[22]).toBe("80"); // Total Warmup
    expect(cols[23]).toBe("8"); // To Spam
    expect(cols[16]).toBe("18.8"); // Reply Rate
  });

  it("should sort by severity ascending (most critical first)", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        emailAddress: "healthy@acme.com",
        spamTests: [{ inboxRate: 0.90, scheduledAt: new Date("2025-06-10") }],
      }),
      makeMailbox({
        emailAddress: "bad@acme.com",
        dailySummaries: [
          { sent: 50, landedSpam: 5, landedInbox: 10, replied: 2, inboxRate: 0.20, spamRate: 0.80, healthScore: 0.2 },
        ],
        spamTests: [
          { inboxRate: 0.15, scheduledAt: new Date("2025-06-10") },
          { inboxRate: 0.20, scheduledAt: new Date("2025-06-09") },
          { inboxRate: 0.19, scheduledAt: new Date("2025-06-08") },
        ],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    const lines = result.data!.split("\n").slice(1);

    // bad@acme.com (SUSPEND, severity 2) should come before healthy (HEALTHY, severity 6)
    expect(lines[0]).toContain("bad@acme.com");
    expect(lines[1]).toContain("healthy@acme.com");
  });

  it("should handle empty mailboxes", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([]);

    const result = await generateSpamTestExportCsv("user-1");
    expect(result.success).toBe(true);
    expect(result.data!.split("\n")).toHaveLength(1);
  });

  it("should handle mailbox with no data (NO_DATA verdict)", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        dailySummaries: [],
        spamTests: [],
        virtualProfile: null,
        sequencerMailboxes: [],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = parseCsvRow(result.data!.split("\n")[1]);

    expect(cols[0]).toBe("NO_DATA");
    expect(cols[1]).toBe("0");
  });

  it("should escape CSV fields with commas in verdict reason", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        domain: { name: "acme.com", createdAt: new Date("2025-01-01"), customer: { name: "Acme, Inc." } },
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    expect(result.data).toContain('"Acme, Inc."');
  });

  it("should dedupe warmup statuses across sequencers", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        sequencerMailboxes: [
          { warmupStatus: "WARMING", sequencer: { name: "Outreach v1" } },
          { warmupStatus: "WARMING", sequencer: { name: "Follow-up" } },
        ],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    expect(result.data).toContain('"Outreach v1, Follow-up"');
    const lines = result.data!.split("\n");
    expect(lines[1]).not.toContain("WARMING, WARMING");
  });
});
