/**
 * Admin Repository Tests — Global mailbox admin operations
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  domain: {
    findMany: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  customer: {
    findUnique: jest.fn<any>(),
  },
  sequencer: {
    findMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllSequencersAdmin,
  findUserIdByCustomerId,
  findAdminMailboxById,
  updateMailboxAdminFields,
  saveMailboxTotpSecret,
  saveMailboxAppPassword,
  confirmMailboxAdmin,
  findDeletedDomains,
  findDeletedMailboxes,
  hardDeleteDomain,
  hardDeleteMailbox,
  restoreDomain,
  restoreMailbox,
} from "./admin.repository";

describe("AdminRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllSequencersAdmin", () => {
    it("should return all sequencers globally", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findAllSequencersAdmin();

      expect(result).toHaveLength(1);
    });
  });

  describe("findUserIdByCustomerId", () => {
    it("should resolve userId from customer", async () => {
      mockPrisma.customer.findUnique.mockResolvedValue({ userId: "user_1" });

      const result = await findUserIdByCustomerId("c1");

      expect(result).toBe("user_1");
    });

    it("should return null for unknown customer", async () => {
      mockPrisma.customer.findUnique.mockResolvedValue(null);

      const result = await findUserIdByCustomerId("xxx");

      expect(result).toBeNull();
    });
  });

  describe("findAdminMailboxById", () => {
    it("should find mailbox with full admin fields", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue({
        id: "mb1",
        totpSecret: "JBSWY3D",
        appPassword: "xxxx",
      });

      const result = await findAdminMailboxById("mb1");

      expect(result?.totpSecret).toBe("JBSWY3D");
    });
  });

  describe("updateMailboxAdminFields", () => {
    it("should update admin-specific fields", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await updateMailboxAdminFields("mb1", {
        adminNotes: "Setup complete",
      });

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "mb1" } }),
      );
    });
  });

  describe("saveMailboxTotpSecret", () => {
    it("should save TOTP secret", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await saveMailboxTotpSecret("mb1", "JBSWY3DPEHPK3PXP");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("saveMailboxAppPassword", () => {
    it("should save app password", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1" });

      await saveMailboxAppPassword("mb1", "xxxx-xxxx");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("confirmMailboxAdmin", () => {
    it("should populate server config and activate", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", status: "ACTIVE" });

      const result = await confirmMailboxAdmin("mb1", {
        smtpHost: "smtp.gmail.com",
        smtpPort: 587,
        smtpUsername: "user@gmail.com",
        smtpPassword: "pass",
        imapHost: "imap.gmail.com",
        imapPort: 993,
        imapUsername: "user@gmail.com",
        imapPassword: "pass",
      });

      expect(result.status).toBe("ACTIVE");
    });
  });

  describe("findDeletedDomains", () => {
    it("should return soft-deleted domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", deletedAt: new Date() },
      ]);

      const result = await findDeletedDomains();

      expect(result).toHaveLength(1);
    });
  });

  describe("findDeletedMailboxes", () => {
    it("should return soft-deleted mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", deletedAt: new Date() },
      ]);

      const result = await findDeletedMailboxes();

      expect(result).toHaveLength(1);
    });
  });

  describe("hardDeleteDomain", () => {
    it("should permanently delete domain", async () => {
      mockPrisma.domain.delete.mockResolvedValue({ id: "d1" });

      await hardDeleteDomain("d1");

      expect(mockPrisma.domain.delete).toHaveBeenCalled();
    });
  });

  describe("restoreDomain", () => {
    it("should restore soft-deleted domain", async () => {
      mockPrisma.domain.update.mockResolvedValue({ id: "d1", deletedAt: null });

      const result = await restoreDomain("d1");

      expect(result.deletedAt).toBeNull();
    });
  });

  describe("restoreMailbox", () => {
    it("should restore soft-deleted mailbox", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", deletedAt: null });

      const result = await restoreMailbox("mb1");

      expect(result.deletedAt).toBeNull();
    });
  });
});
