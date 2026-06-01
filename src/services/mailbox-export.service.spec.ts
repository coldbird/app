import { buildCsvBundle } from "./mailbox-export.service";
import { ExportCapExceededError, findMailboxesForExport } from "@/repositories/mailbox.repository";

// ─── Mocks ──────────────────────────────────────────────────────────────

jest.mock("@/repositories/mailbox-export-preset.repository", () => ({
  findPresetById: jest.fn(),
  createPreset: jest.fn(),
  touchPresetLastUsed: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("@/repositories/mailbox.repository", () => {
  const actual = jest.requireActual("@/repositories/mailbox.repository");
  return {
    ...actual,
    findMailboxesForExport: jest.fn(),
  };
});

import { findPresetById, createPreset, touchPresetLastUsed } from "@/repositories/mailbox-export-preset.repository";
import type { MailboxForExport } from "@/lib/csv-export/field-catalog";

function makeMailbox(email: string): MailboxForExport {
  return {
    emailAddress: email,
    password: "pass",
    provider: "SMTP",
    status: "ACTIVE",
    smtpHost: "smtp.test.com",
    smtpPort: 587,
    smtpUsername: email,
    smtpPassword: "sp",
    imapHost: "imap.test.com",
    imapPort: 993,
    imapUsername: email,
    imapPassword: "ip",
    appPassword: null,
    warmupDailyLimit: null,
    warmupIncrementPerDay: null,
    warmupDisableSlowRamp: null,
    warmupOpenRate: null,
    warmupReplyRate: null,
    warmupSpamProtection: null,
    warmupMarkImportant: null,
    warmupReadEmulation: null,
    warmupWeekdaysOnly: null,
    domain: { name: "test.com", customer: { name: "Corp" } },
    virtualProfile: { firstName: "A", lastName: "B", photoUrl: null },
    warmupStrategy: null,
  };
}

const mockFindPresetById = findPresetById as jest.MockedFunction<typeof findPresetById>;
const mockFindMailboxesForExport = findMailboxesForExport as jest.MockedFunction<typeof findMailboxesForExport>;
const mockTouchLastUsed = touchPresetLastUsed as jest.MockedFunction<typeof touchPresetLastUsed>;

// ─── Tests ──────────────────────────────────────────────────────────────

describe("mailbox-export.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("buildCsvBundle — preset path", () => {
    it("loads preset config and returns CSV files", async () => {
      mockFindPresetById.mockResolvedValue({
        id: "p1",
        userId: "u1",
        name: "My Preset",
        description: null,
        config: {
          columns: [
            { header: "Email", source: "field", field: "emailAddress" },
            { header: "Tag", source: "default", defaultValue: "out" },
          ],
        },
        includeSystemMailboxes: false,
        lastUsedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      });
      mockFindMailboxesForExport.mockResolvedValue([makeMailbox("a@t.com")]);

      const result = await buildCsvBundle({ userId: "u1", presetId: "p1" });

      expect(result.files).toHaveLength(1);
      expect(result.totalRows).toBe(1);
      expect(result.presetName).toBe("My Preset");
      expect(result.files[0].content).toContain("a@t.com");
      expect(result.files[0].content).toContain("out");
    });

    it("calls touchPresetLastUsed when using a preset", async () => {
      mockFindPresetById.mockResolvedValue({
        id: "p1",
        userId: "u1",
        name: "X",
        description: null,
        config: { columns: [{ header: "E", source: "field", field: "emailAddress" }] },
        includeSystemMailboxes: false,
        lastUsedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      });
      mockFindMailboxesForExport.mockResolvedValue([]);

      await buildCsvBundle({ userId: "u1", presetId: "p1" });

      expect(mockTouchLastUsed).toHaveBeenCalledWith("p1");
    });

    it("throws when preset not found", async () => {
      mockFindPresetById.mockResolvedValue(null);

      await expect(
        buildCsvBundle({ userId: "u1", presetId: "not-exist" }),
      ).rejects.toThrow("Export format not found.");
    });
  });

  describe("buildCsvBundle — inline path", () => {
    it("uses inline config to render CSV", async () => {
      mockFindMailboxesForExport.mockResolvedValue([
        makeMailbox("x@y.com"),
        makeMailbox("z@y.com"),
      ]);

      const result = await buildCsvBundle({
        userId: "u1",
        inlineConfig: {
          columns: [{ header: "Email", source: "field", field: "emailAddress" }],
        },
      });

      expect(result.totalRows).toBe(2);
      expect(result.files).toHaveLength(1);
      expect(result.files[0].content).toContain("x@y.com");
      expect(result.files[0].content).toContain("z@y.com");
    });
  });

  describe("buildCsvBundle — validation", () => {
    it("throws when neither presetId nor inlineConfig is provided", async () => {
      await expect(
        buildCsvBundle({ userId: "u1" }),
      ).rejects.toThrow("Provide either a preset ID or inline config.");
    });
  });

  describe("buildCsvBundle — chunking", () => {
    it("creates multiple files for >500 mailboxes", async () => {
      const mailboxes = Array.from({ length: 501 }, (_, i) =>
        makeMailbox(`m${i}@t.com`),
      );
      mockFindMailboxesForExport.mockResolvedValue(mailboxes);

      const result = await buildCsvBundle({
        userId: "u1",
        inlineConfig: {
          columns: [{ header: "Email", source: "field", field: "emailAddress" }],
        },
      });

      expect(result.files.length).toBe(2);
      expect(result.totalRows).toBe(501);
    });
  });
});
