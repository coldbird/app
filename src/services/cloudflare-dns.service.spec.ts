/**
 * Cloudflare DNS Service Tests
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockList = jest.fn<any>();
const mockCreate = jest.fn<any>();
const mockUpdate = jest.fn<any>();
const mockSettingsGet = jest.fn<any>();
const mockSettingsEdit = jest.fn<any>();

jest.mock("cloudflare", () => ({
  __esModule: true,
  default: jest.fn<any>().mockImplementation(() => ({
    dns: {
      records: { list: mockList, create: mockCreate, update: mockUpdate },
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
  });
});
