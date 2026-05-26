/**
 * DNS Record Service Tests — Cloudflare DNS management with OTP verification
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/dns-edit-token.repository");
jest.mock("@/repositories/user.repository");
jest.mock("@/services/cloudflare-dns.service");
jest.mock("@/services/email.service");

import {
  getDnsRecords,
  createDnsRecord,
  updateDnsRecord,
  deleteDnsRecord,
  requestDnsEditOtp,
  verifyDnsEditOtp,
  getDnsEditSession,
  getDomainSecurityLevel,
  setDomainSecurityLevel,
} from "./dns-record.service";

const domainRepo = require("@/repositories/domain.repository") as {
  findDomainById: jest.Mock<any>;
};

const dnsEditTokenRepo = require("@/repositories/dns-edit-token.repository") as {
  upsertDnsEditToken: jest.Mock<any>;
  findActiveDnsEditSession: jest.Mock<any>;
  findPendingDnsEditToken: jest.Mock<any>;
  markDnsEditTokenVerified: jest.Mock<any>;
};

const userRepo = require("@/repositories/user.repository") as {
  findUserById: jest.Mock<any>;
};

const cloudflareDns = require("@/services/cloudflare-dns.service") as {
  listAllDnsRecords: jest.Mock<any>;
  createCloudflareDnsRecord: jest.Mock<any>;
  updateCloudflareDnsRecord: jest.Mock<any>;
  deleteCloudflareDnsRecord: jest.Mock<any>;
  getZoneSecurityLevel: jest.Mock<any>;
  setZoneSecurityLevel: jest.Mock<any>;
};

const emailService = require("@/services/email.service") as {
  sendDnsEditOtpEmail: jest.Mock<any>;
};

describe("DnsRecordService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    domainRepo.findDomainById.mockResolvedValue({
      id: "dom_1",
      name: "example.com",
      cloudflareZoneId: "zone_1",
      userId: "user_1",
    });
  });

  // ─── getDnsRecords ─────────────────────────────────────────────────────────

  describe("getDnsRecords", () => {
    it("should return DNS records from Cloudflare", async () => {
      cloudflareDns.listAllDnsRecords.mockResolvedValue({
        success: true,
        data: [
          { id: "r1", type: "A", name: "example.com", content: "1.2.3.4" },
          { id: "r2", type: "MX", name: "example.com", content: "mail.example.com" },
        ],
      });

      const result = await getDnsRecords("dom_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });

    it("should fail if domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await getDnsRecords("nonexistent", "user_1");

      expect(result.success).toBe(false);
    });
  });

  // ─── createDnsRecord ───────────────────────────────────────────────────────

  describe("createDnsRecord", () => {
    it("should create DNS record with active session", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({
        active: true,
        expiresAt: new Date("2026-12-31"),
      });
      cloudflareDns.createCloudflareDnsRecord.mockResolvedValue({
        success: true,
        data: { id: "r3", type: "CNAME", name: "www", content: "example.com" },
      });

      const result = await createDnsRecord("dom_1", "user_1", {
        type: "CNAME",
        name: "www",
        content: "example.com",
        ttl: 3600,
        proxied: true,
      });

      expect(result.success).toBe(true);
    });

    it("should block NS record creation", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({
        active: true,
        expiresAt: new Date("2026-12-31"),
      });

      const result = await createDnsRecord("dom_1", "user_1", {
        type: "NS",
        name: "example.com",
        content: "ns1.bad.com",
        ttl: 3600,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("NS");
    });

    it("should fail without active OTP session", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);

      const result = await createDnsRecord("dom_1", "user_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });

      expect(result.success).toBe(false);
    });
  });

  // ─── requestDnsEditOtp ─────────────────────────────────────────────────────

  describe("requestDnsEditOtp", () => {
    it("should generate OTP and send email", async () => {
      userRepo.findUserById.mockResolvedValue({ email: "admin@example.com" });
      dnsEditTokenRepo.upsertDnsEditToken.mockResolvedValue(undefined);
      emailService.sendDnsEditOtpEmail.mockResolvedValue({ success: true });

      const result = await requestDnsEditOtp("dom_1", "user_1");

      expect(result.success).toBe(true);
      expect(emailService.sendDnsEditOtpEmail).toHaveBeenCalledWith(
        "admin@example.com",
        expect.any(String),
        "example.com",
      );
    });
  });

  // ─── verifyDnsEditOtp ──────────────────────────────────────────────────────

  describe("verifyDnsEditOtp", () => {
    it("should verify correct OTP and activate session", async () => {
      dnsEditTokenRepo.findPendingDnsEditToken.mockResolvedValue({
        id: "token_1",
        code: "123456",
        expiresAt: new Date("2026-12-31"),
      });
      dnsEditTokenRepo.markDnsEditTokenVerified.mockResolvedValue({
        id: "token_1",
        expiresAt: new Date("2026-12-31"),
      });

      const result = await verifyDnsEditOtp("dom_1", "user_1", "123456");

      expect(result.success).toBe(true);
      expect(result.data?.active).toBe(true);
    });

    it("should fail with wrong OTP", async () => {
      dnsEditTokenRepo.findPendingDnsEditToken.mockResolvedValue(null);

      const result = await verifyDnsEditOtp("dom_1", "user_1", "000000");

      expect(result.success).toBe(false);
    });

    it("should fail with expired OTP", async () => {
      dnsEditTokenRepo.findPendingDnsEditToken.mockResolvedValue(null);

      const result = await verifyDnsEditOtp("dom_1", "user_1", "123456");

      expect(result.success).toBe(false);
    });
  });

  // ─── getDnsEditSession ─────────────────────────────────────────────────────

  describe("getDnsEditSession", () => {
    it("should return active session status", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({
        active: true,
        expiresAt: new Date("2026-12-31"),
      });

      const result = await getDnsEditSession("dom_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data?.active).toBe(true);
    });

    it("should return inactive when no session", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);

      const result = await getDnsEditSession("dom_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data?.active).toBe(false);
    });
  });

  // ─── Security Level ────────────────────────────────────────────────────────

  describe("getDomainSecurityLevel", () => {
    it("should return zone security level", async () => {
      cloudflareDns.getZoneSecurityLevel.mockResolvedValue({
        success: true,
        data: { level: "medium" },
      });

      const result = await getDomainSecurityLevel("dom_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data?.level).toBe("medium");
    });
  });

  describe("setDomainSecurityLevel", () => {
    it("should set security level with active session", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({
        active: true,
        expiresAt: new Date("2026-12-31"),
      });
      cloudflareDns.setZoneSecurityLevel.mockResolvedValue({ success: true });

      const result = await setDomainSecurityLevel("dom_1", "user_1", "high" as never);

      expect(result.success).toBe(true);
    });

    it("should fail when domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await setDomainSecurityLevel("dom_bad", "user_1", "high" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });

    it("should fail when no active edit session", async () => {
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);

      const result = await setDomainSecurityLevel("dom_1", "user_1", "high" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("OTP");
    });
  });

  // ─── Branch coverage: NS block, domain not found, missing zone, OTP ───────

  describe("branch coverage", () => {
    it("updateDnsRecord should block NS record type", async () => {
      const result = await updateDnsRecord("dom_1", "user_1", "r1", {
        type: "NS",
        name: "example.com",
        content: "ns1.cf.com",
        ttl: 1,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("NS records");
    });

    it("createDnsRecord should block NS record type", async () => {
      const result = await createDnsRecord("dom_1", "user_1", {
        type: "NS",
        name: "example.com",
        content: "ns1.cf.com",
        ttl: 1,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("NS records");
    });

    it("updateDnsRecord should fail when domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await updateDnsRecord("dom_bad", "user_1", "r1", {
        type: "A",
        name: "example.com",
        content: "1.2.3.4",
        ttl: 1,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });

    it("updateDnsRecord should fail when domain has no zoneId", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: null,
      });

      const result = await updateDnsRecord("dom_1", "user_1", "r1", {
        type: "A",
        name: "example.com",
        content: "1.2.3.4",
        ttl: 1,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });

    it("requestDnsEditOtp should fail when user not found", async () => {
      userRepo.findUserById.mockResolvedValue(null);

      const result = await requestDnsEditOtp("dom_1", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("User not found");
    });

    it("requestDnsEditOtp should fail when email send fails", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "test@example.com" });
      dnsEditTokenRepo.upsertDnsEditToken.mockResolvedValue(undefined);
      emailService.sendDnsEditOtpEmail.mockResolvedValue({ success: false, error: "SMTP error" });

      const result = await requestDnsEditOtp("dom_1", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to send");
    });

    it("updateDnsRecord should fail when no active edit session", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: "zone_1",
      });
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);

      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/OTP|unlocked/i);
    });

    it("updateDnsRecord should succeed when session active and cloudflare succeeds", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: "zone_1",
      });
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({ id: "session_1" });
      cloudflareDns.updateCloudflareDnsRecord.mockResolvedValue({
        success: true,
        data: { id: "rec_1" },
      });

      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });

      expect(result.success).toBe(true);
    });

    it("getDomainSecurityLevel should fail when domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await getDomainSecurityLevel("dom_bad", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });
  });

  // ─── getDnsRecords — branch coverage for null zoneId ───────────────

  describe("getDnsRecords — branch coverage", () => {
    it("should fail when domain exists but cloudflareZoneId is null", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: null,
      });

      const result = await getDnsRecords("dom_1", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("missing Cloudflare Zone ID");
    });
  });

  // ─── createDnsRecord — branch coverage for null zoneId ────────────

  describe("createDnsRecord — branch coverage", () => {
    it("should fail when domain exists but cloudflareZoneId is null", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: null,
      });

      const result = await createDnsRecord("dom_1", "user_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("missing Cloudflare Zone ID");
    });
  });

  // ─── requestDnsEditOtp — domain not found ──────────────────────────

  describe("requestDnsEditOtp — branch coverage", () => {
    it("should fail when domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await requestDnsEditOtp("dom_bad", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });

    it("should fail when domain has null cloudflareZoneId", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: null,
      });

      const result = await requestDnsEditOtp("dom_1", "user_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("missing Cloudflare Zone ID");
    });
  });

  // ─── deleteDnsRecord ───────────────────────────────────────────────

  describe("deleteDnsRecord", () => {
    it("should fail when domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await deleteDnsRecord("dom_bad", "user_1", "rec_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Domain not found");
    });

    it("should fail when no active edit session", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: "zone_1",
      });
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);

      const result = await deleteDnsRecord("dom_1", "user_1", "rec_1");

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/OTP|unlocked/i);
    });

    it("should succeed when session active and cloudflare succeeds", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1",
        name: "example.com",
        cloudflareZoneId: "zone_1",
      });
      dnsEditTokenRepo.findActiveDnsEditSession.mockResolvedValue({ id: "session_1" });
      cloudflareDns.deleteCloudflareDnsRecord.mockResolvedValue({ success: true });

      const result = await deleteDnsRecord("dom_1", "user_1", "rec_1");

      expect(result.success).toBe(true);
      expect(cloudflareDns.deleteCloudflareDnsRecord).toHaveBeenCalledWith("zone_1", "rec_1");
    });
  });
});
