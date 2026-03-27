/**
 * Spam Test Service — CSV Export tests
 * Tests: generateSpamTestExportCsv
 *
 * Column order (decision-first):
 *  0  Email
 *  1  Mailbox Status
 *  2  Domain
 *  3  Domain Age (Days)
 *  4  Health Score
 *  5  Avg Spam Test %
 *  6  Last Spam Test %
 *  7  2nd Last Spam Test %
 *  8  3rd Last Spam Test %
 *  9  4th Last Spam Test %
 * 10  Last Spam Test Date
 * 11  Inbox Rate (Warmup %)
 * 12  Spam Rate (Warmup %)
 * 13  Reply Rate (Warmup %)
 * 14  Customer Name
 * 15  Profile Name
 * 16  Provider
 * 17  Sequencer Name
 * 18  Warmup Status
 * 19  Total Warmup Emails
 * 20  To Spam
 * 21  Creation Date
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/spam-test.repository");

import { generateSpamTestExportCsv } from "./spam-test.service";

const repo = require("@/repositories/spam-test.repository") as {
  findMailboxesForSpamTestExport: jest.Mock<any>;
};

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

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("generateSpamTestExportCsv", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return CSV with decision-first header and one data row", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");

    expect(result.success).toBe(true);
    const lines = result.data!.split("\n");
    expect(lines).toHaveLength(2);

    // Decision columns come first in header
    expect(lines[0]).toMatch(/^Email,Mailbox Status,Domain,Domain Age/);
    expect(lines[0]).toContain("Health Score");
    expect(lines[0]).toContain("Spam Rate (Warmup %)");
    expect(lines[0]).toContain("Warmup Status");

    const cols = lines[1].split(",");
    expect(cols[0]).toBe("john@acme.com"); // Email first
    expect(cols[1]).toBe("ACTIVE"); // Mailbox Status
    expect(cols[2]).toBe("acme.com"); // Domain
    expect(cols[14]).toBe("Acme Corp"); // Customer Name (later)
    expect(cols[15]).toBe("John Doe"); // Profile Name (later)
    expect(cols[16]).toBe("GSUITE"); // Provider
    expect(cols[21]).toBe("2025-06-01"); // Creation Date last
  });

  it("should multiply rates by 100 to show real percentages", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = result.data!.split("\n")[1].split(",");

    // Inbox Rate: 0.80 * 100 = 80.0
    expect(cols[11]).toBe("80.0");
    // Spam Rate: 0.10 * 100 = 10.0
    expect(cols[12]).toBe("10.0");
    // Health Score: 0.75 * 100 = 75.0
    expect(cols[4]).toBe("75.0");
    // Avg Spam Test: (0.90+0.80+0.70)/3 * 100 = 80.0
    expect(cols[5]).toBe("80.0");
    // Individual spam test scores * 100
    expect(cols[6]).toBe("90.0"); // Last
    expect(cols[7]).toBe("80.0"); // 2nd Last
    expect(cols[8]).toBe("70.0"); // 3rd Last
    expect(cols[9]).toBe(""); // 4th Last (only 3 tests)
  });

  it("should compute correct warmup totals and reply rate", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = result.data!.split("\n")[1].split(",");

    expect(cols[19]).toBe("80"); // Total Warmup Emails (50 + 30)
    expect(cols[20]).toBe("8"); // To Spam (5 + 3)
    expect(cols[13]).toBe("18.8"); // Reply Rate ((10+5)/(50+30) * 100)
  });

  it("should include domain age, warmup status, and last test date", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([makeMailbox()]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = result.data!.split("\n")[1].split(",");

    // Domain Age: days between 2025-01-01 and today
    expect(Number(cols[3])).toBeGreaterThan(0);
    // Warmup Status
    expect(cols[18]).toBe("WARMING");
    // Last Spam Test Date
    expect(cols[10]).toBe("2025-06-10");
  });

  it("should handle empty mailboxes", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([]);

    const result = await generateSpamTestExportCsv("user-1");

    expect(result.success).toBe(true);
    const lines = result.data!.split("\n");
    expect(lines).toHaveLength(1); // header only
  });

  it("should handle mailbox with no summaries, no tests, no profile", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        dailySummaries: [],
        spamTests: [],
        virtualProfile: null,
        sequencerMailboxes: [],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    const cols = result.data!.split("\n")[1].split(",");

    expect(cols[15]).toBe(""); // No profile
    expect(cols[17]).toBe(""); // No sequencer
    expect(cols[18]).toBe(""); // No warmup status
    expect(cols[19]).toBe("0"); // No sent
    expect(cols[20]).toBe("0"); // No spam
    expect(cols[4]).toBe(""); // No health score
    expect(cols[5]).toBe(""); // No avg spam test
    expect(cols[11]).toBe(""); // No inbox rate
    expect(cols[12]).toBe(""); // No spam rate
    expect(cols[13]).toBe(""); // No reply rate
  });

  it("should sort worst avg spam test first (lowest %)", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        emailAddress: "good@acme.com",
        spamTests: [{ inboxRate: 0.90, scheduledAt: new Date("2025-06-10") }],
      }),
      makeMailbox({
        emailAddress: "bad@acme.com",
        spamTests: [{ inboxRate: 0.10, scheduledAt: new Date("2025-06-10") }],
      }),
      makeMailbox({
        emailAddress: "mid@acme.com",
        spamTests: [{ inboxRate: 0.50, scheduledAt: new Date("2025-06-10") }],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    const lines = result.data!.split("\n").slice(1); // skip header

    expect(lines[0]).toContain("bad@acme.com"); // 10% first
    expect(lines[1]).toContain("mid@acme.com"); // 50% second
    expect(lines[2]).toContain("good@acme.com"); // 90% third
  });

  it("should push mailboxes with no spam tests to end when sorting", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        emailAddress: "notested@acme.com",
        spamTests: [],
      }),
      makeMailbox({
        emailAddress: "tested@acme.com",
        spamTests: [{ inboxRate: 0.50, scheduledAt: new Date("2025-06-10") }],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    const lines = result.data!.split("\n").slice(1);

    expect(lines[0]).toContain("tested@acme.com"); // has score → first
    expect(lines[1]).toContain("notested@acme.com"); // no score → last
  });

  it("should escape CSV fields with commas", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        domain: { name: "acme.com", createdAt: new Date("2025-01-01"), customer: { name: "Acme, Inc." } },
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    expect(result.data).toContain('"Acme, Inc."');
  });

  it("should join multiple sequencer names and dedupe warmup statuses", async () => {
    repo.findMailboxesForSpamTestExport.mockResolvedValue([
      makeMailbox({
        sequencerMailboxes: [
          { warmupStatus: "WARMING", sequencer: { name: "Outreach v1" } },
          { warmupStatus: "WARMING", sequencer: { name: "Follow-up" } },
        ],
      }),
    ]);

    const result = await generateSpamTestExportCsv("user-1");
    // Multi-sequencer with comma → CSV-escaped
    expect(result.data).toContain('"Outreach v1, Follow-up"');
    // Deduped warmup status (both WARMING → single WARMING)
    const lines = result.data!.split("\n");
    expect(lines[1]).toContain("WARMING");
    expect(lines[1]).not.toContain("WARMING, WARMING");
  });
});
