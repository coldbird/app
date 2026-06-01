import { renderCsvChunks, type ExportColumn, type RenderOptions } from "./csv-renderer";
import type { MailboxForExport } from "./field-catalog";

// ─── Fixtures ───────────────────────────────────────────────────────────

function makeMailbox(overrides: Partial<MailboxForExport> = {}): MailboxForExport {
  return {
    emailAddress: "test@example.com",
    password: "secret123",
    provider: "SMTP",
    status: "ACTIVE",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "test@example.com",
    smtpPassword: "smtppass",
    imapHost: "imap.example.com",
    imapPort: 993,
    imapUsername: "test@example.com",
    imapPassword: "imappass",
    appPassword: null,
    warmupDailyLimit: 30,
    warmupIncrementPerDay: 5,
    warmupDisableSlowRamp: null,
    warmupOpenRate: 70,
    warmupReplyRate: 30,
    warmupSpamProtection: 10,
    warmupMarkImportant: 50,
    warmupReadEmulation: true,
    warmupWeekdaysOnly: false,
    domain: { name: "example.com", customer: { name: "Acme Corp" } },
    virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: null },
    warmupStrategy: null,
    ...overrides,
  };
}

const simpleColumns: ExportColumn[] = [
  { header: "Email", source: "field", field: "emailAddress" },
  { header: "Name", source: "field", field: "displayName" },
  { header: "Tag", source: "default", defaultValue: "outbound" },
];

// ─── Tests ──────────────────────────────────────────────────────────────

describe("csv-renderer", () => {
  describe("renderCsvChunks", () => {
    it("returns a single file with header only for empty mailboxes", () => {
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes: [] },
        "export",
      );
      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe("export.csv");
      expect(result[0].content).toBe("Email,Name,Tag\r\n");
    });

    it("renders a single chunk for ≤500 mailboxes", () => {
      const mailboxes = [makeMailbox()];
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "test",
      );
      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe("test.csv");
      expect(result[0].content).toContain("test@example.com");
      expect(result[0].content).toContain("John Doe");
      expect(result[0].content).toContain("outbound");
    });

    it("uses default value for columns with source 'default'", () => {
      const columns: ExportColumn[] = [
        { header: "Limit", source: "default", defaultValue: "50" },
      ];
      const result = renderCsvChunks(
        { columns, mailboxes: [makeMailbox()] },
        "x",
      );
      expect(result[0].content).toContain("50");
    });

    it("quotes cells containing commas", () => {
      const m = makeMailbox({
        domain: { name: "a,b.com", customer: { name: "Acme" } },
      });
      const columns: ExportColumn[] = [
        { header: "Domain", source: "field", field: "domain" },
      ];
      const result = renderCsvChunks({ columns, mailboxes: [m] }, "x");
      expect(result[0].content).toContain('"a,b.com"');
    });

    it("escapes double quotes in cell values", () => {
      const m = makeMailbox({
        virtualProfile: { firstName: 'He said "hi"', lastName: "Doe", photoUrl: null },
      });
      const columns: ExportColumn[] = [
        { header: "First", source: "field", field: "firstName" },
      ];
      const result = renderCsvChunks({ columns, mailboxes: [m] }, "x");
      expect(result[0].content).toContain('"He said ""hi"""');
    });

    it("chunks at exactly 500 rows", () => {
      const mailboxes = Array.from({ length: 500 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "chunk",
      );
      expect(result).toHaveLength(1);
      expect(result[0].filename).toBe("chunk.csv");
    });

    it("creates 2 chunks for 501 rows", () => {
      const mailboxes = Array.from({ length: 501 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "chunk",
      );
      expect(result).toHaveLength(2);
      expect(result[0].filename).toBe("chunk-001.csv");
      expect(result[1].filename).toBe("chunk-002.csv");
    });

    it("creates 3 chunks for 1000 rows", () => {
      const mailboxes = Array.from({ length: 1000 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "export",
      );
      expect(result).toHaveLength(2);
      expect(result[0].filename).toBe("export-001.csv");
      expect(result[1].filename).toBe("export-002.csv");
    });

    it("creates 3 chunks for 1500 rows", () => {
      const mailboxes = Array.from({ length: 1500 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "bulk",
      );
      expect(result).toHaveLength(3);
      expect(result[0].filename).toBe("bulk-001.csv");
      expect(result[1].filename).toBe("bulk-002.csv");
      expect(result[2].filename).toBe("bulk-003.csv");
    });

    it("includes header row in every chunk", () => {
      const mailboxes = Array.from({ length: 501 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes },
        "hdr",
      );
      for (const chunk of result) {
        expect(chunk.content.startsWith("Email,Name,Tag\r\n")).toBe(true);
      }
    });

    it("respects custom chunkSize", () => {
      const mailboxes = Array.from({ length: 10 }, (_, i) =>
        makeMailbox({ emailAddress: `m${i}@a.com` }),
      );
      const result = renderCsvChunks(
        { columns: simpleColumns, mailboxes, chunkSize: 3 },
        "sm",
      );
      expect(result).toHaveLength(4); // ceil(10/3) = 4
    });

    it("preserves column header order", () => {
      const columns: ExportColumn[] = [
        { header: "Z-Col", source: "default", defaultValue: "z" },
        { header: "A-Col", source: "default", defaultValue: "a" },
        { header: "M-Col", source: "default", defaultValue: "m" },
      ];
      const result = renderCsvChunks(
        { columns, mailboxes: [makeMailbox()] },
        "order",
      );
      const headerLine = result[0].content.split("\r\n")[0];
      expect(headerLine).toBe("Z-Col,A-Col,M-Col");
    });
  });
});
