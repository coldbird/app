/**
 * Domain Provider Service Tests — Registrar API integration (GoDaddy, etc.)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/domain-provider.repository");
jest.mock("@/services/domain-providers");

import {
  addDomainProvider,
  editDomainProvider,
  removeDomainProvider,
  revalidateDomainProvider,
  findDomainAtProvider,
  autoUpdateNameservers,
} from "./domain-provider.service";

const domainProviderRepo = require("@/repositories/domain-provider.repository") as {
  findDomainProviderById: jest.Mock<any>;
  findActiveDomainProviders: jest.Mock<any>;
  createDomainProvider: jest.Mock<any>;
  updateDomainProvider: jest.Mock<any>;
  deleteDomainProvider: jest.Mock<any>;
};

const domainProviders = require("@/services/domain-providers") as {
  getRegistrarProvider: jest.Mock<any>;
};

describe("DomainProviderService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockProvider = {
    validateCredentials: jest.fn<any>(async () => ({ success: true })),
    checkDomainExists: jest.fn<any>(async () => ({ success: false })),
    updateNameservers: jest.fn<any>(async () => ({ success: true })),
  };

  // ─── addDomainProvider ─────────────────────────────────────────────────────

  describe("addDomainProvider", () => {
    it("should validate credentials and create provider", async () => {
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.validateCredentials.mockResolvedValue({ success: true });
      domainProviderRepo.createDomainProvider.mockResolvedValue({ id: "dp_1" });

      const result = await addDomainProvider("user_1", {
        name: "My GoDaddy",
        type: "GODADDY" as never,
        apiKey: "key",
        apiSecret: "secret",
      });

      expect(result.success).toBe(true);
    });

    it("should fail if credential validation fails", async () => {
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.validateCredentials.mockResolvedValue({ success: false, error: "Invalid API key" });

      const result = await addDomainProvider("user_1", {
        name: "Bad Provider",
        type: "GODADDY" as never,
        apiKey: "bad-key",
        apiSecret: "bad-secret",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid");
    });
  });

  // ─── editDomainProvider ────────────────────────────────────────────────────

  describe("editDomainProvider", () => {
    it("should update provider name without re-validation", async () => {
      domainProviderRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1",
        userId: "user_1",
        apiKey: "key",
        apiSecret: "secret",
      });
      domainProviderRepo.updateDomainProvider.mockResolvedValue(undefined);

      const result = await editDomainProvider("dp_1", "user_1", { name: "Renamed" });

      expect(result.success).toBe(true);
      expect(mockProvider.validateCredentials).not.toHaveBeenCalled();
    });

    it("should re-validate when API key changes", async () => {
      domainProviderRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1",
        userId: "user_1",
        type: "GODADDY",
        apiKey: "old-key",
        apiSecret: "secret",
      });
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.validateCredentials.mockResolvedValue({ success: true });
      domainProviderRepo.updateDomainProvider.mockResolvedValue(undefined);

      const result = await editDomainProvider("dp_1", "user_1", { apiKey: "new-key" });

      expect(result.success).toBe(true);
    });

    it("should fail if provider not found", async () => {
      domainProviderRepo.findDomainProviderById.mockResolvedValue(null);

      const result = await editDomainProvider("nonexistent", "user_1", {});

      expect(result.success).toBe(false);
    });
  });

  // ─── removeDomainProvider ──────────────────────────────────────────────────

  describe("removeDomainProvider", () => {
    it("should delete provider", async () => {
      domainProviderRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1",
        userId: "user_1",
      });
      domainProviderRepo.deleteDomainProvider.mockResolvedValue(undefined);

      const result = await removeDomainProvider("dp_1", "user_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── revalidateDomainProvider ──────────────────────────────────────────────

  describe("revalidateDomainProvider", () => {
    it("should set status to ACTIVE on valid credentials", async () => {
      domainProviderRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1",
        userId: "user_1",
        type: "GODADDY",
        apiKey: "key",
        apiSecret: "secret",
      });
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.validateCredentials.mockResolvedValue({ success: true });
      domainProviderRepo.updateDomainProvider.mockResolvedValue(undefined);

      const result = await revalidateDomainProvider("dp_1", "user_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── findDomainAtProvider ──────────────────────────────────────────────────

  describe("findDomainAtProvider", () => {
    it("should find domain at first matching provider", async () => {
      domainProviderRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GoDaddy" },
      ]);
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.checkDomainExists.mockResolvedValue({ success: true, data: true });

      const result = await findDomainAtProvider("user_1", "example.com");

      expect(result.success).toBe(true);
      expect(result.data?.providerId).toBe("dp_1");
    });

    it("should return null when domain not found at any provider", async () => {
      domainProviderRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GoDaddy" },
      ]);
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.checkDomainExists.mockResolvedValue({ success: true, data: false });

      const result = await findDomainAtProvider("user_1", "unknown.com");

      expect(result.success).toBe(true);
      expect(result.data).toBeNull();
    });
  });

  // ─── autoUpdateNameservers ─────────────────────────────────────────────────

  describe("autoUpdateNameservers", () => {
    it("should find domain and update nameservers", async () => {
      domainProviderRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GoDaddy" },
      ]);
      domainProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      mockProvider.checkDomainExists.mockResolvedValue({ success: true, data: true });
      mockProvider.updateNameservers.mockResolvedValue({ success: true });

      const result = await autoUpdateNameservers("user_1", "example.com", [
        "ns1.cloudflare.com",
        "ns2.cloudflare.com",
      ]);

      expect(result.success).toBe(true);
    });

    it("should fail if no provider has the domain", async () => {
      domainProviderRepo.findActiveDomainProviders.mockResolvedValue([]);

      const result = await autoUpdateNameservers("user_1", "orphan.com", ["ns1.cf.com"]);

      expect(result.success).toBe(false);
    });
  });
});
