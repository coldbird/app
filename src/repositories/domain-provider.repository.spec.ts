/**
 * Domain Provider Repository Tests — CRUD for registrars
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  domainProvider: {
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllDomainProviders,
  findDomainProviderById,
  findActiveDomainProviders,
  createDomainProvider,
  updateDomainProvider,
  deleteDomainProvider,
} from "./domain-provider.repository";

describe("DomainProviderRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllDomainProviders", () => {
    it("should return all providers for user", async () => {
      mockPrisma.domainProvider.findMany.mockResolvedValue([
        { id: "dp1", name: "GoDaddy", type: "GODADDY" },
      ]);

      const result = await findAllDomainProviders("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findDomainProviderById", () => {
    it("should find by id with user scope", async () => {
      mockPrisma.domainProvider.findFirst.mockResolvedValue({ id: "dp1" });

      const result = await findDomainProviderById("dp1", "user_1");

      expect(result?.id).toBe("dp1");
    });
  });

  describe("findActiveDomainProviders", () => {
    it("should only return ACTIVE providers", async () => {
      mockPrisma.domainProvider.findMany.mockResolvedValue([
        { id: "dp1", status: "ACTIVE" },
      ]);

      const result = await findActiveDomainProviders("user_1");

      expect(result[0].status).toBe("ACTIVE");
    });
  });

  describe("createDomainProvider", () => {
    it("should create provider", async () => {
      mockPrisma.domainProvider.create.mockResolvedValue({
        id: "dp2",
        name: "GoDaddy 2",
        type: "GODADDY",
      });

      const result = await createDomainProvider({
        userId: "user_1",
        name: "GoDaddy 2",
        type: "GODADDY",
        apiKey: "key",
        apiSecret: "secret",
      });

      expect(result.name).toBe("GoDaddy 2");
    });
  });

  describe("updateDomainProvider", () => {
    it("should update fields", async () => {
      mockPrisma.domainProvider.update.mockResolvedValue({ id: "dp1", name: "Updated" });

      const result = await updateDomainProvider("dp1", { name: "Updated" });

      expect(result.name).toBe("Updated");
    });
  });

  describe("deleteDomainProvider", () => {
    it("should delete provider", async () => {
      mockPrisma.domainProvider.delete.mockResolvedValue({ id: "dp1" });

      await deleteDomainProvider("dp1");

      expect(mockPrisma.domainProvider.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "dp1" } }),
      );
    });
  });
});
