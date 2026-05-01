import { prisma } from "@/lib/db";
import {
  findMailboxesForConnectionCheck,
  findMailboxForConnectionCheckById,
  findMailboxLastConnectionCheck,
  updateMailboxConnectionResult,
} from "./mailbox-connect.repository";

jest.mock("@/lib/db", () => ({
  prisma: {
    mailbox: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe("mailbox-connect.repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default: $transaction just resolves the array of operations passed to it.
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (ops: Promise<unknown>[]) => Promise.all(ops),
    );
  });

  // ── findMailboxesForConnectionCheck ───────────────────────────────────────

  describe("findMailboxesForConnectionCheck", () => {
    it("queries for ACTIVE, WARMING, PAUSED mailboxes with full SMTP+IMAP credentials", async () => {
      (mockPrisma.mailbox.findMany as jest.Mock).mockResolvedValue([]);

      await findMailboxesForConnectionCheck();

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            deletedAt: null,
            status: { in: ["ACTIVE", "WARMING", "PAUSED"] },
            smtpHost: { not: null },
            imapHost: { not: null },
          }),
        }),
      );
    });

    it("maps rows to MailboxConnectCheckMessage shape", async () => {
      const row = {
        id: "mbx1",
        smtpHost: "smtp.example.com",
        smtpPort: 587,
        smtpUsername: "user@example.com",
        smtpPassword: "pass1",
        imapHost: "imap.example.com",
        imapPort: 993,
        imapUsername: "user@example.com",
        imapPassword: "pass1",
      };
      (mockPrisma.mailbox.findMany as jest.Mock).mockResolvedValue([row]);

      const result = await findMailboxesForConnectionCheck();

      expect(result).toEqual([
        {
          kind: "plain",
          mailboxId: "mbx1",
          smtpHost: "smtp.example.com",
          smtpPort: 587,
          smtpUsername: "user@example.com",
          smtpPassword: "pass1",
          imapHost: "imap.example.com",
          imapPort: 993,
          imapUsername: "user@example.com",
          imapPassword: "pass1",
        },
      ]);
    });

    it("returns empty array when no eligible mailboxes exist", async () => {
      (mockPrisma.mailbox.findMany as jest.Mock).mockResolvedValue([]);

      const result = await findMailboxesForConnectionCheck();

      expect(result).toEqual([]);
    });
  });

  // ── findMailboxForConnectionCheckById ─────────────────────────────

  describe("findMailboxForConnectionCheckById", () => {
    it("returns the mapped MailboxConnectCheckMessage when mailbox is eligible", async () => {
      const row = {
        id: "mbx1",
        smtpHost: "smtp.example.com",
        smtpPort: 587,
        smtpUsername: "user@example.com",
        smtpPassword: "pass",
        imapHost: "imap.example.com",
        imapPort: 993,
        imapUsername: "user@example.com",
        imapPassword: "pass",
      };
      (mockPrisma.mailbox.findFirst as jest.Mock).mockResolvedValue(row);

      const result = await findMailboxForConnectionCheckById("mbx1");

      expect(mockPrisma.mailbox.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: "mbx1",
            deletedAt: null,
            smtpHost: { not: null },
            imapHost: { not: null },
          }),
        }),
      );
      expect(result).toEqual({
        kind: "plain",
        mailboxId: "mbx1",
        smtpHost: "smtp.example.com",
        smtpPort: 587,
        smtpUsername: "user@example.com",
        smtpPassword: "pass",
        imapHost: "imap.example.com",
        imapPort: 993,
        imapUsername: "user@example.com",
        imapPassword: "pass",
      });
    });

    it("returns null when mailbox is not found or missing credentials", async () => {
      (mockPrisma.mailbox.findFirst as jest.Mock).mockResolvedValue(null);

      const result = await findMailboxForConnectionCheckById("missing");

      expect(result).toBeNull();
    });
  });

  // ── updateMailboxConnectionResult ─────────────────────────────────────────

  describe("updateMailboxConnectionResult", () => {
    it("on success: attempts status restore from DISCONNECTED → ACTIVE via updateMany", async () => {
      (mockPrisma.mailbox.updateMany as jest.Mock).mockResolvedValue({ count: 1 });
      (mockPrisma.mailbox.update as jest.Mock).mockResolvedValue({});

      await updateMailboxConnectionResult("mbx1", true);

      expect(mockPrisma.mailbox.updateMany).toHaveBeenCalledWith({
        where: { id: "mbx1", status: "DISCONNECTED" },
        data: { status: "ACTIVE" },
      });
      // Both writes must be wrapped in a single $transaction for atomicity.
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it("on success: clears connectionError and stamps lastConnectionCheck", async () => {
      (mockPrisma.mailbox.updateMany as jest.Mock).mockResolvedValue({ count: 0 });
      (mockPrisma.mailbox.update as jest.Mock).mockResolvedValue({});

      await updateMailboxConnectionResult("mbx1", true);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mbx1" },
        data: expect.objectContaining({
          connectionError: null,
          lastConnectionCheck: expect.any(Date),
        }),
      });
    });

    it("on failure: sets status DISCONNECTED, records error, stamps lastConnectionCheck", async () => {
      (mockPrisma.mailbox.update as jest.Mock).mockResolvedValue({});

      await updateMailboxConnectionResult("mbx1", false, "SMTP failed: auth error");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mbx1" },
        data: expect.objectContaining({
          status: "DISCONNECTED",
          connectionError: "SMTP failed: auth error",
          lastConnectionCheck: expect.any(Date),
        }),
      });
    });

    it("on failure without errorMessage: uses fallback text", async () => {
      (mockPrisma.mailbox.update as jest.Mock).mockResolvedValue({});

      await updateMailboxConnectionResult("mbx1", false);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mbx1" },
        data: expect.objectContaining({
          connectionError: "Connection check failed.",
        }),
      });
    });
  });

  // ── findMailboxLastConnectionCheck ────────────────────────────────────────

  describe("findMailboxLastConnectionCheck", () => {
    it("returns the lastConnectionCheck date for an existing mailbox", async () => {
      const date = new Date("2026-04-30T12:00:00Z");
      (mockPrisma.mailbox.findUnique as jest.Mock).mockResolvedValue({
        lastConnectionCheck: date,
      });

      const result = await findMailboxLastConnectionCheck("mbx1");

      expect(result).toEqual(date);
      expect(mockPrisma.mailbox.findUnique).toHaveBeenCalledWith({
        where: { id: "mbx1" },
        select: { lastConnectionCheck: true },
      });
    });

    it("returns null when the mailbox is missing", async () => {
      (mockPrisma.mailbox.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await findMailboxLastConnectionCheck("missing");

      expect(result).toBeNull();
    });

    it("returns null when the mailbox has never been checked", async () => {
      (mockPrisma.mailbox.findUnique as jest.Mock).mockResolvedValue({
        lastConnectionCheck: null,
      });

      const result = await findMailboxLastConnectionCheck("mbx1");

      expect(result).toBeNull();
    });
  });
});
