/**
 * Cloudflare DNS Service Tests
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockList = jest.fn<any>();
const mockCreate = jest.fn<any>();
const mockUpdate = jest.fn<any>();
const mockDelete = jest.fn<any>();
const mockSettingsGet = jest.fn<any>();
const mockSettingsEdit = jest.fn<any>();

jest.mock("cloudflare", () => ({
  __esModule: true,
  default: jest.fn<any>().mockImplementation(() => ({
    dns: {
      records: { list: mockList, create: mockCreate, update: mockUpdate, delete: mockDelete },
    },
    zones: {
      settings: { get: mockSettingsGet, edit: mockSettingsEdit },
    },
  })),
}));

import {
  listAllDnsRecords,
  createCloudflareDnsRecord,
  updateCloudflareDnsRecord,
  deleteCloudflareDnsRecord,
  getZoneSecurityLevel,
  setZoneSecurityLevel,
} from "./cloudflare-dns.service";

const ORIGINAL_ENV = { ...process.env };

describe("CloudflareDnsService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CLOUDFLARE_API_TOKEN = "test-token";
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  describe("listAllDnsRecords", () => {
    it("should return records on success", async () => {
      mockList.mockResolvedValue({
        result: [
          { id: "r1", type: "A", name: "example.com", content: "1.2.3.4", ttl: 300, proxied: true },
        ],
      });

      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data![0]).toEqual({
        id: "r1",
        type: "A",
        name: "example.com",
        content: "1.2.3.4",
        ttl: 300,
        proxied: true,
        priority: undefined,
        locked: undefined,
      });
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      jest.resetModules();
      const mod = await import("./cloudflare-dns.service");
      const result = await mod.listAllDnsRecords("zone-1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should handle Cloudflare API errors", async () => {
      mockList.mockRejectedValue(new Error("Rate limited"));
      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Rate limited");
    });

    it("should fallback to defaults when content/ttl/proxied are null", async () => {
      mockList.mockResolvedValue({
        result: [
          { id: "r1", type: "A", name: "example.com", content: null, ttl: null, proxied: null },
        ],
      });
      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(true);
      expect(result.data![0].content).toBe("");
      expect(result.data![0].ttl).toBe(1);
      expect(result.data![0].proxied).toBe(false);
    });

    it("should fallback to defaults when content/ttl/proxied are undefined", async () => {
      mockList.mockResolvedValue({
        result: [
          { id: "r2", type: "CNAME", name: "www.example.com" },
        ],
      });
      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(true);
      expect(result.data![0].content).toBe("");
      expect(result.data![0].ttl).toBe(1);
      expect(result.data![0].proxied).toBe(false);
    });

    it("should handle null result array in listAllDnsRecords", async () => {
      mockList.mockResolvedValue({ result: null });
      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockList.mockRejectedValue("string error");
      const result = await listAllDnsRecords("zone-1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to list DNS records.");
    });
  });

  describe("createCloudflareDnsRecord", () => {
    it("should create a DNS record", async () => {
      mockCreate.mockResolvedValue({
        id: "r2",
        type: "TXT",
        name: "example.com",
        content: "v=spf1 include:_spf.google.com ~all",
        ttl: 1,
        proxied: false,
      });

      const result = await createCloudflareDnsRecord("zone-1", {
        type: "TXT",
        name: "example.com",
        content: "v=spf1 include:_spf.google.com ~all",
        ttl: 1,
        proxied: false,
      });

      expect(result.success).toBe(true);
      expect(result.data!.type).toBe("TXT");
    });

    it("should set proxied for A records", async () => {
      mockCreate.mockResolvedValue({ id: "r3", type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: true });
      await createCloudflareDnsRecord("zone-1", {
        type: "A",
        name: "test.com",
        content: "1.2.3.4",
        ttl: 1,
        proxied: true,
      });
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ proxied: true }));
    });

    it("should set priority for MX records", async () => {
      mockCreate.mockResolvedValue({ id: "r4", type: "MX", name: "test.com", content: "mail.test.com", ttl: 1, proxied: false, priority: 10 });
      await createCloudflareDnsRecord("zone-1", {
        type: "MX",
        name: "test.com",
        content: "mail.test.com",
        ttl: 1,
        proxied: false,
        priority: 10,
      });
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ priority: 10 }));
    });

    it("should handle create failures", async () => {
      mockCreate.mockRejectedValue(new Error("Invalid record"));
      const result = await createCloudflareDnsRecord("zone-1", {
        type: "A", name: "bad", content: "", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      const result = await createCloudflareDnsRecord("zone-1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockCreate.mockRejectedValue("string error");
      const result = await createCloudflareDnsRecord("zone-1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to create DNS record.");
    });

    it("should not set proxied for TXT records", async () => {
      mockCreate.mockResolvedValue({
        id: "r5", type: "TXT", name: "example.com",
        content: "v=spf1", ttl: 1, proxied: false,
      });
      await createCloudflareDnsRecord("zone-1", {
        type: "TXT", name: "example.com", content: "v=spf1", ttl: 1, proxied: true,
      });
      const callArgs = mockCreate.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs.proxied).toBeUndefined();
    });

    it("should not set proxied for MX records", async () => {
      mockCreate.mockResolvedValue({
        id: "r6", type: "MX", name: "example.com",
        content: "mail.example.com", ttl: 1, proxied: false, priority: 10,
      });
      await createCloudflareDnsRecord("zone-1", {
        type: "MX", name: "example.com", content: "mail.example.com", ttl: 1, proxied: true, priority: 10,
      });
      const callArgs = mockCreate.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs.proxied).toBeUndefined();
    });

    it("should not set priority for A records even if provided", async () => {
      mockCreate.mockResolvedValue({
        id: "r7", type: "A", name: "test.com",
        content: "1.2.3.4", ttl: 1, proxied: true,
      });
      await createCloudflareDnsRecord("zone-1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: true, priority: 10,
      });
      const callArgs = mockCreate.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs.priority).toBeUndefined();
    });

    it("should not set priority for CNAME records even if provided", async () => {
      mockCreate.mockResolvedValue({
        id: "r8", type: "CNAME", name: "www.test.com",
        content: "test.com", ttl: 1, proxied: true,
      });
      await createCloudflareDnsRecord("zone-1", {
        type: "CNAME", name: "www.test.com", content: "test.com", ttl: 1, proxied: true, priority: 5,
      });
      const callArgs = mockCreate.mock.calls[0][0] as Record<string, unknown>;
      expect(callArgs.priority).toBeUndefined();
    });

    it("should fallback to defaults when response content/ttl/proxied are null", async () => {
      mockCreate.mockResolvedValue({
        id: "r9", type: "A", name: "test.com",
        content: null, ttl: null, proxied: null,
      });
      const result = await createCloudflareDnsRecord("zone-1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: true,
      });
      expect(result.success).toBe(true);
      expect(result.data!.content).toBe("");
      expect(result.data!.ttl).toBe(1);
      expect(result.data!.proxied).toBe(false);
    });
  });

  describe("updateCloudflareDnsRecord", () => {
    it("should update a DNS record", async () => {
      mockUpdate.mockResolvedValue({
        id: "r1", type: "A", name: "example.com", content: "5.6.7.8", ttl: 300, proxied: true,
      });

      const result = await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A",
        name: "example.com",
        content: "5.6.7.8",
        ttl: 300,
        proxied: true,
      });

      expect(result.success).toBe(true);
      expect(result.data!.content).toBe("5.6.7.8");
    });

    it("should handle update failures", async () => {
      mockUpdate.mockRejectedValue(new Error("Not found"));
      const result = await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A", name: "x", content: "1.2.3.4", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Not found");
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      const result = await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockUpdate.mockRejectedValue("string error");
      const result = await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to update DNS record.");
    });

    it("should not set proxied for TXT records", async () => {
      mockUpdate.mockResolvedValue({
        id: "r1", type: "TXT", name: "example.com",
        content: "v=spf1", ttl: 1, proxied: false,
      });
      await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "TXT", name: "example.com", content: "v=spf1", ttl: 1, proxied: true,
      });
      const callArgs = mockUpdate.mock.calls[0][1] as Record<string, unknown>;
      expect(callArgs.proxied).toBeUndefined();
    });

    it("should not set priority for A records even if provided", async () => {
      mockUpdate.mockResolvedValue({
        id: "r1", type: "A", name: "test.com",
        content: "1.2.3.4", ttl: 1, proxied: true,
      });
      await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: true, priority: 10,
      });
      const callArgs = mockUpdate.mock.calls[0][1] as Record<string, unknown>;
      expect(callArgs.priority).toBeUndefined();
    });

    it("should set priority for SRV records", async () => {
      mockUpdate.mockResolvedValue({
        id: "r1", type: "SRV", name: "_sip._tcp.example.com",
        content: "sipserver.example.com", ttl: 1, proxied: false, priority: 20,
      });
      await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "SRV", name: "_sip._tcp.example.com", content: "sipserver.example.com",
        ttl: 1, proxied: false, priority: 20,
      });
      const callArgs = mockUpdate.mock.calls[0][1] as Record<string, unknown>;
      expect(callArgs.priority).toBe(20);
      expect(callArgs.proxied).toBeUndefined();
    });

    it("should fallback to defaults when response content/ttl/proxied are null", async () => {
      mockUpdate.mockResolvedValue({
        id: "r1", type: "A", name: "test.com",
        content: null, ttl: null, proxied: null,
      });
      const result = await updateCloudflareDnsRecord("zone-1", "r1", {
        type: "A", name: "test.com", content: "1.2.3.4", ttl: 1, proxied: true,
      });
      expect(result.success).toBe(true);
      expect(result.data!.content).toBe("");
      expect(result.data!.ttl).toBe(1);
      expect(result.data!.proxied).toBe(false);
    });
  });

  describe("getZoneSecurityLevel", () => {
    it("should return security level", async () => {
      mockSettingsGet.mockResolvedValue({ value: "high" });
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(true);
      expect(result.data!.level).toBe("high");
    });

    it("should default to medium when value is missing", async () => {
      mockSettingsGet.mockResolvedValue({});
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(true);
      expect(result.data!.level).toBe("medium");
    });

    it("should handle errors", async () => {
      mockSettingsGet.mockRejectedValue(new Error("Unauthorized"));
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(false);
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should fallback to medium when settings value is null", async () => {
      mockSettingsGet.mockResolvedValue({ value: null });
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(true);
      expect(result.data!.level).toBe("medium");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockSettingsGet.mockRejectedValue("string error");
      const result = await getZoneSecurityLevel("zone-1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to get security level.");
    });
  });

  describe("setZoneSecurityLevel", () => {
    it("should set security level successfully", async () => {
      mockSettingsEdit.mockResolvedValue({});
      const result = await setZoneSecurityLevel("zone-1", "high" as any);
      expect(result.success).toBe(true);
    });

    it("should handle errors", async () => {
      mockSettingsEdit.mockRejectedValue(new Error("Forbidden"));
      const result = await setZoneSecurityLevel("zone-1", "medium" as any);
      expect(result.success).toBe(false);
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      const result = await setZoneSecurityLevel("zone-1", "high" as any);
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockSettingsEdit.mockRejectedValue(42);
      const result = await setZoneSecurityLevel("zone-1", "high" as any);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to set security level.");
    });
  });

  describe("deleteCloudflareDnsRecord", () => {
    it("should delete a DNS record successfully", async () => {
      mockDelete.mockResolvedValue({});

      const result = await deleteCloudflareDnsRecord("zone-1", "rec-1");

      expect(result.success).toBe(true);
      expect(mockDelete).toHaveBeenCalledWith("rec-1", expect.objectContaining({ zone_id: "zone-1" }));
    });

    it("should return error when API token is missing", async () => {
      delete process.env.CLOUDFLARE_API_TOKEN;
      const result = await deleteCloudflareDnsRecord("zone-1", "rec-1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("API token");
    });

    it("should handle Cloudflare API errors", async () => {
      mockDelete.mockRejectedValue(new Error("Record not found"));
      const result = await deleteCloudflareDnsRecord("zone-1", "rec-1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Record not found");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      mockDelete.mockRejectedValue("unknown");
      const result = await deleteCloudflareDnsRecord("zone-1", "rec-1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to delete DNS record.");
    });
  });
});
