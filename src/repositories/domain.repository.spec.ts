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
});
