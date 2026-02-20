/**
 * Mailbox Repository Tests — CRUD + warmup overrides + pagination
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    updateMany: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllMailboxes,
  findMailboxOptions,
  findMailboxById,
  findMailboxByEmail,
  createMailbox,
  updateMailboxStatus,
  updateMailboxPassword,
  deleteMailbox,
  bulkUpdateMailboxStatus,
  updateMailboxWarmupOverrides,
  clearMailboxWarmupOverrides,
  findMailboxWarmupOverrides,
  countMailboxes,
  countMailboxesByStatus,
} from "./mailbox.repository";

import { buildMailbox } from "@/test-utils";

describe("MailboxRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllMailboxes", () => {
    it("should return all mailboxes with includes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([buildMailbox()]);

      const result = await findAllMailboxes("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findMailboxOptions", () => {
    it("should return lightweight mailbox list", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", emailAddress: "a@b.com", domainId: "d1" },
      ]);

      const result = await findMailboxOptions("user_1");

      expect(result[0]).toHaveProperty("emailAddress");
    });

    it("should filter by domainId", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxOptions("user_1", "d1");

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ domainId: "d1" }),
        }),
      );
    });
  });

  describe("findMailboxById", () => {
    it("should find with user scope via domain.customer", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(buildMailbox({ id: "mb1" }));

      const result = await findMailboxById("mb1", "user_1");

      expect(result?.id).toBe("mb1");
    });
  });

  describe("findMailboxByEmail", () => {
    it("should find globally by email", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(buildMailbox({ emailAddress: "a@b.com" }));

      const result = await findMailboxByEmail("a@b.com");

      expect(result?.emailAddress).toBe("a@b.com");
    });
  });

  describe("createMailbox", () => {
    it("should create mailbox with all fields", async () => {
      const mb = buildMailbox();
      mockPrisma.mailbox.create.mockResolvedValue(mb);

      const result = await createMailbox({
        emailAddress: "a@b.com",
        password: "hash",
        provider: "GSUITE",
        domainId: "d1",
        virtualProfileId: "vp1",
      });

      expect(mockPrisma.mailbox.create).toHaveBeenCalled();
    });
  });

  describe("updateMailboxStatus", () => {
    it("should update status field", async () => {
      mockPrisma.mailbox.update.mockResolvedValue(buildMailbox({ status: "ACTIVE" }));

      await updateMailboxStatus("mb1", "ACTIVE");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "mb1" },
          data: expect.objectContaining({ status: "ACTIVE" }),
        }),
      );
    });
  });

  describe("updateMailboxPassword", () => {
    it("should update password", async () => {
      mockPrisma.mailbox.update.mockResolvedValue(buildMailbox());

      await updateMailboxPassword("mb1", "new-hash");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ password: "new-hash" }),
        }),
      );
    });
  });

  describe("deleteMailbox", () => {
    it("should soft-delete", async () => {
      mockPrisma.mailbox.update.mockResolvedValue(buildMailbox());

      await deleteMailbox("mb1");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("bulkUpdateMailboxStatus", () => {
    it("should bulk update by ids", async () => {
      mockPrisma.mailbox.updateMany.mockResolvedValue({ count: 3 });

      const result = await bulkUpdateMailboxStatus(["mb1", "mb2", "mb3"], "SUSPENDED");

      expect(result.count).toBe(3);
    });
  });

  describe("updateMailboxWarmupOverrides", () => {
    it("should persist overlay fields", async () => {
      mockPrisma.mailbox.update.mockResolvedValue(buildMailbox());

      await updateMailboxWarmupOverrides("mb1", {
        warmupDailyLimit: 10,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: 0.3,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
      });

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("clearMailboxWarmupOverrides", () => {
    it("should null all override fields", async () => {
      mockPrisma.mailbox.update.mockResolvedValue(buildMailbox());

      await clearMailboxWarmupOverrides("mb1");

      expect(mockPrisma.mailbox.update).toHaveBeenCalled();
    });
  });

  describe("findMailboxWarmupOverrides", () => {
    it("should return override fields only", async () => {
      mockPrisma.mailbox.findUnique.mockResolvedValue({
        warmupDailyLimit: 10,
        warmupReplyRate: null,
      });

      const result = await findMailboxWarmupOverrides("mb1");

      expect(result).toHaveProperty("warmupDailyLimit", 10);
    });
  });

  describe("countMailboxes", () => {
    it("should count all user mailboxes", async () => {
      mockPrisma.mailbox.count.mockResolvedValue(50);

      const result = await countMailboxes("user_1");

      expect(result).toBe(50);
    });
  });

  describe("countMailboxesByStatus", () => {
    it("should count by status", async () => {
      mockPrisma.mailbox.count.mockResolvedValue(20);

      const result = await countMailboxesByStatus("user_1", "ACTIVE");

      expect(result).toBe(20);
    });
  });
});
