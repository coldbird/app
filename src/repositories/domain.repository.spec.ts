/**
 * Domain Repository Tests — CRUD + DNS + pagination
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  domain: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllDomains,
  findDomainById,
  findDomainByName,
  createDomain,
  updateDomain,
  deleteDomain,
  countDomains,
  findDomainOptions,
  findVerifiableDomains,
  findResumableDomains,
  findUserDomainNames,
  findDomainsByCustomerId,
  countDomainsByStatus,
  findDomainsPaginated,
  countDomainsByNsStatusGroup,
  countDomainsByDnsStatusGroup,
  findDomainsWithFirstMailboxProvider,
} from "./domain.repository";

import { buildDomain } from "@/test-utils";

describe("DomainRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllDomains", () => {
    it("should return all domains for user", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([buildDomain()]);

      const result = await findAllDomains("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findDomainsWithFirstMailboxProvider", () => {
    it("returns mailboxProvider null when domain has no active mailboxes", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "free.com", customerId: "c1", mailboxes: [] },
      ]);

      const result = await findDomainsWithFirstMailboxProvider("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].mailboxProvider).toBeNull();
    });

    it("returns the oldest mailbox provider when mailboxes exist", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "locked.com", customerId: "c1", mailboxes: [{ provider: "GSUITE" }] },
      ]);

      const result = await findDomainsWithFirstMailboxProvider("user_1");

      expect(result[0].mailboxProvider).toBe("GSUITE");
    });

    it("ignores soft-deleted mailboxes (query scoped by where deletedAt null)", async () => {
      // Repo passes the where clause to Prisma — mock returns empty mailboxes array
      // simulating all mailboxes being soft-deleted (Prisma filtered them out)
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "recycled.com", customerId: "c1", mailboxes: [] },
      ]);

      const result = await findDomainsWithFirstMailboxProvider("user_1");

      expect(result[0].mailboxProvider).toBeNull();
    });

    it("scopes by userId so cross-user domains are not returned", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);

      const result = await findDomainsWithFirstMailboxProvider("user_2");

      expect(result).toHaveLength(0);
      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customer: { userId: "user_2" } }),
        }),
      );
    });
  });

  describe("findDomainById", () => {
    it("should find domain with user scope", async () => {
      mockPrisma.domain.findFirst.mockResolvedValue(buildDomain({ id: "d1" }));

      const result = await findDomainById("d1", "user_1");

      expect(result?.id).toBe("d1");
    });

    it("should return null when not found", async () => {
      mockPrisma.domain.findFirst.mockResolvedValue(null);

      const result = await findDomainById("xxx", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("findDomainByName", () => {
    it("should find domain globally by name", async () => {
      mockPrisma.domain.findFirst.mockResolvedValue(buildDomain({ name: "example.com" }));

      const result = await findDomainByName("example.com");

      expect(result?.name).toBe("example.com");
    });
  });

  describe("createDomain", () => {
    it("should create domain linked to customer", async () => {
      mockPrisma.domain.create.mockResolvedValue(buildDomain({ name: "new.com" }));

      const result = await createDomain({ name: "new.com", customerId: "c1" });

      expect(result.name).toBe("new.com");
    });
  });

  describe("updateDomain", () => {
    it("should update DNS fields", async () => {
      mockPrisma.domain.update.mockResolvedValue(buildDomain({ dnsStatus: "VERIFIED" }));

      const result = await updateDomain("d1", { dnsStatus: "VERIFIED" });

      expect(mockPrisma.domain.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "d1" },
          data: expect.objectContaining({ dnsStatus: "VERIFIED" }),
        }),
      );
    });
  });

  describe("deleteDomain", () => {
    it("should soft-delete domain", async () => {
      mockPrisma.domain.update.mockResolvedValue(buildDomain({ deletedAt: new Date() }));

      const result = await deleteDomain("d1");

      expect(mockPrisma.domain.update).toHaveBeenCalled();
    });
  });

  describe("countDomains", () => {
    it("should count user domains", async () => {
      mockPrisma.domain.count.mockResolvedValue(10);

      const result = await countDomains("user_1");

      expect(result).toBe(10);
    });
  });

  describe("findDomainOptions", () => {
    it("should return lightweight list", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1", name: "example.com" }]);

      const result = await findDomainOptions("user_1");

      expect(result[0]).toHaveProperty("name", "example.com");
    });
  });

  describe("findVerifiableDomains", () => {
    it("should return non-deleted domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1", name: "x.com" }]);

      const result = await findVerifiableDomains("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findUserDomainNames", () => {
    it("should return string array of domain names", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ name: "a.com" }, { name: "b.com" }]);

      const result = await findUserDomainNames("user_1");

      expect(result).toEqual(["a.com", "b.com"]);
    });
  });

  describe("findDomainsByCustomerId", () => {
    it("should return domains for a specific customer with user scope", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1", customerId: "c1" }]);
      const result = await findDomainsByCustomerId("c1", "user_1");
      expect(result).toHaveLength(1);
      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customerId: "c1" }),
        }),
      );
    });

    it("should return empty array when customer has no domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      const result = await findDomainsByCustomerId("c1", "user_1");
      expect(result).toEqual([]);
    });
  });

  describe("countDomainsByStatus", () => {
    it("should count domains by DNS status for user", async () => {
      mockPrisma.domain.count.mockResolvedValue(5);
      const result = await countDomainsByStatus("user_1", "VERIFIED");
      expect(result).toBe(5);
    });

    it("should return 0 when no domains match status", async () => {
      mockPrisma.domain.count.mockResolvedValue(0);
      const result = await countDomainsByStatus("user_1", "PENDING");
      expect(result).toBe(0);
    });
  });

  describe("findDomainsPaginated", () => {
    it("should return paginated results with defaults", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1" }]);
      mockPrisma.domain.count.mockResolvedValue(1);

      const result = await findDomainsPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply NS status filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        nsStatuses: ["ACTIVE", "NS_ASSIGNED"],
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            nameserverStatus: { in: ["ACTIVE", "NS_ASSIGNED"] },
          }),
        }),
      );
    });

    it("should apply DNS status filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        dnsStatuses: ["VERIFIED"],
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dnsStatus: { in: ["VERIFIED"] },
          }),
        }),
      );
    });

    it("should apply search filter with OR clause", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({ userId: "user_1", search: "test" });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply customer filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({ userId: "user_1", customerId: "c1" });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customerId: "c1" }),
        }),
      );
    });

    it("should apply SPF/DKIM/DMARC filters", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        spfConfigured: true,
        dkimConfigured: false,
        dmarcConfigured: true,
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            spfConfigured: true,
            dkimConfigured: false,
            dmarcConfigured: true,
          }),
        }),
      );
    });

    it("should calculate correct skip for page 3", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(100);

      const result = await findDomainsPaginated({ userId: "user_1", page: 3 });

      expect(result.page).toBe(3);
      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 40 }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      const result = await findDomainsPaginated({ userId: "user_1", page: -5 });

      expect(result.page).toBe(1);
    });
  });

  describe("countDomainsByNsStatusGroup", () => {
    it("should return counts grouped by NS status", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([
        { nameserverStatus: "ACTIVE", _count: { nameserverStatus: 10 } },
        { nameserverStatus: "NS_ASSIGNED", _count: { nameserverStatus: 3 } },
      ]);

      const result = await countDomainsByNsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 10, NS_ASSIGNED: 3 });
    });

    it("should return empty object when no domains", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([]);

      const result = await countDomainsByNsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({});
    });
  });

  describe("countDomainsByDnsStatusGroup", () => {
    it("should return counts grouped by DNS status", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([
        { dnsStatus: "VERIFIED", _count: { dnsStatus: 8 } },
        { dnsStatus: "PENDING", _count: { dnsStatus: 2 } },
      ]);

      const result = await countDomainsByDnsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ VERIFIED: 8, PENDING: 2 });
    });
  });

  describe("findResumableDomains", () => {
    it("should return NS_ASSIGNED domains with nameservers", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "example.com", assignedNameservers: ["ns1.cf.com"] },
      ]);

      const result = await findResumableDomains("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].assignedNameservers).toEqual(["ns1.cf.com"]);
    });
  });
});
