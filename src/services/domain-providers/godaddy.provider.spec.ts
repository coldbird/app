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

    it("should handle network errors", async () => {
      mockGet.mockRejectedValue(new Error("Network failure"));
      const result = await godaddyProvider.getNameservers("key", "secret", "example.com");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to get nameservers");
    });
  });

  // ─── Branch coverage: non-Error exceptions, edge status codes ─────────

  describe("branch coverage", () => {
    it("validateCredentials should handle non-Error exceptions", async () => {
      mockGet.mockRejectedValue("raw string");
      const result = await godaddyProvider.validateCredentials("key", "secret");
      expect(result.success).toBe(false);
    });

    it("listDomains should handle non-Error exceptions", async () => {
      mockGet.mockRejectedValue(42);
      const result = await godaddyProvider.listDomains("key", "secret");
      expect(result.success).toBe(false);
    });

    it("checkDomainExists should handle non-Error exceptions", async () => {
      mockGet.mockRejectedValue(null);
      const result = await godaddyProvider.checkDomainExists("key", "secret", "test.com");
      expect(result.success).toBe(false);
    });

    it("checkDomainExists should return error message for Error-type exceptions", async () => {
      mockGet.mockRejectedValue(new Error("network"));
      const result = await godaddyProvider.checkDomainExists("key", "secret", "test.com");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Failed to check domain/i);
    });

    it("updateNameservers should handle non-Error exceptions", async () => {
      mockPatch.mockRejectedValue(undefined);
      const result = await godaddyProvider.updateNameservers("key", "secret", "test.com", ["ns1", "ns2"]);
      expect(result.success).toBe(false);
    });

    it("updateNameservers should return fallback for Error-type exceptions", async () => {
      mockPatch.mockRejectedValue(new Error("Network failure"));
      const result = await godaddyProvider.updateNameservers("key", "secret", "test.com", ["ns1", "ns2"]);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to update nameservers at GoDaddy.");
    });

    it("updateNameservers should fallback to generic error for unknown status without body message", async () => {
      mockPatch.mockResolvedValue({ status: 500, data: {} });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1", "ns2"]);
      expect(result.success).toBe(false);
    });

    it("updateNameservers should fallback when res.data is undefined (body?.message short-circuits)", async () => {
      mockPatch.mockResolvedValue({ status: 500, data: undefined });
      const result = await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1", "ns2"]);
      expect(result.success).toBe(false);
      expect(result.error).toContain("GoDaddy API returned HTTP 500");
    });

    it("getNameservers should handle non-Error exceptions", async () => {
      mockGet.mockRejectedValue(undefined);
      const result = await godaddyProvider.getNameservers("key", "secret", "test.com");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to get nameservers");
    });
  });

  // ─── Function coverage: validateStatus callbacks ─────────────────────

  describe("validateStatus function coverage", () => {
    it("validateCredentials passes validateStatus that always returns true", async () => {
      mockGet.mockResolvedValue({ status: 200, data: [] });
      await godaddyProvider.validateCredentials("key", "secret");
      const config = mockGet.mock.calls[0][1] as { validateStatus?: (s: number) => boolean };
      expect(config.validateStatus?.(200)).toBe(true);
      expect(config.validateStatus?.(500)).toBe(true);
      expect(config.validateStatus?.(0)).toBe(true);
    });

    it("listDomains passes validateStatus that always returns true", async () => {
      mockGet.mockResolvedValue({ status: 200, data: [] });
      await godaddyProvider.listDomains("key", "secret");
      const config = mockGet.mock.calls[0][1] as { validateStatus?: (s: number) => boolean };
      expect(config.validateStatus?.(404)).toBe(true);
    });

    it("checkDomainExists passes validateStatus that always returns true", async () => {
      mockGet.mockResolvedValue({ status: 200 });
      await godaddyProvider.checkDomainExists("key", "secret", "example.com");
      const config = mockGet.mock.calls[0][1] as { validateStatus?: (s: number) => boolean };
      expect(config.validateStatus?.(500)).toBe(true);
    });

    it("updateNameservers passes validateStatus that always returns true", async () => {
      mockPatch.mockResolvedValue({ status: 200 });
      await godaddyProvider.updateNameservers("key", "secret", "example.com", ["ns1", "ns2"]);
      const config = mockPatch.mock.calls[0][2] as { validateStatus?: (s: number) => boolean };
      expect(config.validateStatus?.(422)).toBe(true);
    });

    it("getNameservers passes validateStatus that always returns true", async () => {
      mockGet.mockResolvedValue({ status: 200, data: { nameServers: [] } });
      await godaddyProvider.getNameservers("key", "secret", "example.com");
      const config = mockGet.mock.calls[0][1] as { validateStatus?: (s: number) => boolean };
      expect(config.validateStatus?.(401)).toBe(true);
    });
  });
});
