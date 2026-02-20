/**
 * DNS Edit Token Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  dnsEditToken: {
    upsert: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    update: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  upsertDnsEditToken,
  findActiveDnsEditSession,
  findPendingDnsEditToken,
  markDnsEditTokenVerified,
  deleteDnsEditTokensForDomain,
} from "./dns-edit-token.repository";

describe("DnsEditTokenRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("upsertDnsEditToken", () => {
    it("should upsert token for domain", async () => {
      mockPrisma.dnsEditToken.upsert.mockResolvedValue({
        id: "det1",
        domainId: "d1",
        code: "123456",
      });

      const result = await upsertDnsEditToken("u1", "d1", "123456", new Date());

      expect(result.code).toBe("123456");
    });
  });

  describe("findActiveDnsEditSession", () => {
    it("should find verified non-expired session", async () => {
      mockPrisma.dnsEditToken.findFirst.mockResolvedValue({
        id: "det1",
        expiresAt: new Date(Date.now() + 60000),
        verifiedAt: new Date(),
      });

      const result = await findActiveDnsEditSession("u1", "d1");

      expect(result).not.toBeNull();
    });

    it("should return null when no active session", async () => {
      mockPrisma.dnsEditToken.findFirst.mockResolvedValue(null);

      const result = await findActiveDnsEditSession("u1", "d1");

      expect(result).toBeNull();
    });
  });

  describe("findPendingDnsEditToken", () => {
    it("should find unverified token matching code", async () => {
      mockPrisma.dnsEditToken.findFirst.mockResolvedValue({ id: "det1" });

      const result = await findPendingDnsEditToken("u1", "d1", "123456");

      expect(result?.id).toBe("det1");
    });
  });

  describe("markDnsEditTokenVerified", () => {
    it("should mark token as verified", async () => {
      mockPrisma.dnsEditToken.update.mockResolvedValue({
        id: "det1",
        expiresAt: new Date(),
      });

      const result = await markDnsEditTokenVerified("det1");

      expect(result.id).toBe("det1");
    });
  });

  describe("deleteDnsEditTokensForDomain", () => {
    it("should delete all tokens for domain", async () => {
      mockPrisma.dnsEditToken.deleteMany.mockResolvedValue({ count: 2 });

      const result = await deleteDnsEditTokensForDomain("d1");

      expect(result.count).toBe(2);
    });
  });
});
