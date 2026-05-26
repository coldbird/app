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
  domain: {
    findMany: jest.fn<any>(),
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
  findMailboxesByDomainId,
  findMailboxesByProfileId,
  countMailboxesByProvider,
  findMailboxesPaginated,
  countMailboxesByStatusGroup,
  findDomainsForMailboxFilter,
  findFirstMailboxProviderByDomain,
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

  describe("findMailboxesByDomainId", () => {
    it("should return mailboxes for a domain with user scope", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1", domainId: "d1" }]);

      const result = await findMailboxesByDomainId("d1", "user_1");

      expect(result).toHaveLength(1);
    });

    it("should return empty array when no mailboxes in domain", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      const result = await findMailboxesByDomainId("d1", "user_1");

      expect(result).toEqual([]);
    });
  });

  describe("findMailboxesByProfileId", () => {
    it("should return mailboxes for a virtual profile", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);

      const result = await findMailboxesByProfileId("vp1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ virtualProfileId: "vp1" }),
        }),
      );
    });
  });

  describe("countMailboxesByProvider", () => {
    it("should count mailboxes by provider type", async () => {
      mockPrisma.mailbox.count.mockResolvedValue(12);

      const result = await countMailboxesByProvider("user_1", "GSUITE");

      expect(result).toBe(12);
    });
  });

  describe("findMailboxesPaginated", () => {
    it("should return paginated results", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);
      mockPrisma.mailbox.count.mockResolvedValue(1);

      const result = await findMailboxesPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply status filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({
        userId: "user_1",
        statuses: ["ACTIVE", "SUSPENDED"],
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE", "SUSPENDED"] },
          }),
        }),
      );
    });

    it("should apply provider filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({
        userId: "user_1",
        providers: ["GSUITE"],
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            provider: { in: ["GSUITE"] },
          }),
        }),
      );
    });

    it("should apply search filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", search: "test" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply domainId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", domainId: "d1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ domainId: "d1" }),
        }),
      );
    });

    it("should apply virtualProfileId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", virtualProfileId: "vp1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ virtualProfileId: "vp1" }),
        }),
      );
    });

    it("should apply isAdmin filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", isAdmin: true });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isAdmin: true }),
        }),
      );
    });

    it("should merge customerId into domain where clause", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({
        userId: "user_1",
        page: 1,
        customerId: "cust-1",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            domain: expect.objectContaining({ customerId: "cust-1" }),
          }),
        }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      const result = await findMailboxesPaginated({ userId: "user_1", page: -2 });

      expect(result.page).toBe(1);
    });
  });

  describe("countMailboxesByStatusGroup", () => {
    it("should return counts grouped by status", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 30 } },
        { status: "PENDING", _count: { status: 5 } },
      ]);

      const result = await countMailboxesByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 30, PENDING: 5 });
    });
  });

  describe("findDomainsForMailboxFilter", () => {
    it("should return user domains for filter combobox", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "example.com" },
      ]);

      const result = await findDomainsForMailboxFilter("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findFirstMailboxProviderByDomain", () => {
    it("returns null when domain has no active mailboxes", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(null);

      const result = await findFirstMailboxProviderByDomain("dom_1");

      expect(result).toBeNull();
    });

    it("returns the provider of the oldest active mailbox", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue({ provider: "MICROSOFT365" });

      const result = await findFirstMailboxProviderByDomain("dom_1");

      expect(result?.provider).toBe("MICROSOFT365");
    });

    it("passes deletedAt: null filter to exclude soft-deleted mailboxes", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(null);

      await findFirstMailboxProviderByDomain("dom_1");

      expect(mockPrisma.mailbox.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ domainId: "dom_1", deletedAt: null }),
        }),
      );
    });
  });
});
