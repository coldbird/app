/**
 * GoDaddy Provider Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockGet = jest.fn<any>();
const mockPatch = jest.fn<any>();

jest.mock("@/lib/http", () => ({
  http: { get: mockGet, patch: mockPatch },
}));

import { godaddyProvider } from "./godaddy.provider";

describe("godaddyProvider", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("validateCredentials", () => {
    it("should return success for 200", async () => {
      mockGet.mockResolvedValue({ status: 200, data: [] });
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(true);
    });

    it("should return error for 401", async () => {
      mockGet.mockResolvedValue({ status: 401 });
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid API key");
    });

    it("should return error for 403", async () => {
      mockGet.mockResolvedValue({ status: 403 });
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(false);
      expect(result.error).toContain("permissions");
    });

    it("should return error for other status codes", async () => {
      mockGet.mockResolvedValue({ status: 500 });
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(false);
      expect(result.error).toContain("HTTP 500");
    });

    it("should handle network errors", async () => {
      mockGet.mockRejectedValue(new Error("ECONNRESET"));
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to connect");
    });
  });

  describe("listDomains", () => {
    it("should return domain list on success", async () => {
      mockGet.mockResolvedValue({
        status: 200,
        data: [{ domain: "example.com" }, { domain: "test.com" }],
      });
      const result = await godaddyProvider.listDomains("key", "secret");
      expect(result.success).toBe(true);
      expect(result.data).toEqual(["example.com", "test.com"]);
    });

    it("should return error for non-200 status", async () => {
      mockGet.mockResolvedValue({ status: 401 });
      const result = await godaddyProvider.listDomains("key", "secret");
      expect(result.success).toBe(false);
    });

    it("should handle network errors", async () => {
      mockGet.mockRejectedValue(new Error("Timeout"));
      const result = await godaddyProvider.listDomains("key", "secret");
      expect(result.success).toBe(false);
    });
  });

  describe("checkDomainExists", () => {
    it("should return true for 200", async () => {
      mockGet.mockResolvedValue({ status: 200 });
      const result = await godaddyProvider.checkDomainExists("key", "secret", "example.com");
      expect(result.data).toBe(true);
    });

    it("should return false for 404", async () => {
      mockGet.mockResolvedValue({ status: 404 });
      const result = await godaddyProvider.checkDomainExists("key", "secret", "missing.com");
      expect(result.data).toBe(false);
    });

    it("should return error for other status", async () => {
      mockGet.mockResolvedValue({ status: 500 });
      const result = await godaddyProvider.checkDomainExists("key", "secret", "err.com");
      expect(result.success).toBe(false);
    });
  });

  describe("updateNameservers", () => {
    it("should return success for 200", async () => {
      mockPatch.mockResolvedValue({ status: 200 });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(true);
    });

    it("should return success for 204", async () => {
      mockPatch.mockResolvedValue({ status: 204 });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(true);
    });

    it("should return error for 409 (protected domain)", async () => {
      mockPatch.mockResolvedValue({ status: 409 });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1.cf.com"]);
      expect(result.success).toBe(false);
      expect(result.error).toContain("2FA");
    });

    it("should return error for 422 (insufficient nameservers)", async () => {
      mockPatch.mockResolvedValue({ status: 422 });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", []);
      expect(result.success).toBe(false);
      expect(result.error).toContain("At least two nameservers");
    });

    it("should use body message for unknown errors", async () => {
      mockPatch.mockResolvedValue({ status: 500, data: { message: "Internal error" } });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1", "ns2"]);
      expect(result.error).toBe("Internal error");
    });
  });

  describe("getNameservers", () => {
    it("should return nameservers on success", async () => {
      mockGet.mockResolvedValue({ status: 200, data: { nameServers: ["ns1.cf.com", "ns2.cf.com"] } });
      const result = await godaddyProvider.getNameservers("key", "secret", "example.com");
      expect(result.success).toBe(true);
      expect(result.data).toEqual(["ns1.cf.com", "ns2.cf.com"]);
    });

    it("should return empty array when no nameservers", async () => {
      mockGet.mockResolvedValue({ status: 200, data: {} });
      const result = await godaddyProvider.getNameservers("key", "secret", "example.com");
      expect(result.data).toEqual([]);
    });

    it("should return error for non-200 status", async () => {
      mockGet.mockResolvedValue({ status: 401 });
      const result = await godaddyProvider.getNameservers("key", "secret", "example.com");
      expect(result.success).toBe(false);
    });
  });
});
