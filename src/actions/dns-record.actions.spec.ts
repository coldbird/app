/**
 * DNS Record Actions Tests — OTP-protected DNS management
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/dns-record.service");

import {
  listDnsRecordsAction,
  createDnsRecordAction,
  updateDnsRecordAction,
  deleteDnsRecordAction,
  requestDnsEditOtpAction,
  verifyDnsEditOtpAction,
  getDnsEditSessionAction,
  getSecurityLevelAction,
  setSecurityLevelAction,
} from "./dns-record.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const dnsService = require("@/services/dns-record.service") as {
  getDnsRecords: jest.Mock<any>;
  createDnsRecord: jest.Mock<any>;
  updateDnsRecord: jest.Mock<any>;
  deleteDnsRecord: jest.Mock<any>;
  requestDnsEditOtp: jest.Mock<any>;
  verifyDnsEditOtp: jest.Mock<any>;
  getDnsEditSession: jest.Mock<any>;
  getDomainSecurityLevel: jest.Mock<any>;
  setDomainSecurityLevel: jest.Mock<any>;
};

describe("DnsRecordActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("listDnsRecordsAction", () => {
    it("should list DNS records", async () => {
      dnsService.getDnsRecords.mockResolvedValue({
        success: true,
        data: [{ id: "r1", type: "A" }],
      });

      const result = await listDnsRecordsAction("dom_1");

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await listDnsRecordsAction("dom_1");

      expect(result.success).toBe(false);
    });
  });

  describe("createDnsRecordAction", () => {
    it("should create DNS record with valid data", async () => {
      dnsService.createDnsRecord.mockResolvedValue({
        success: true,
        data: { id: "r2", type: "CNAME" },
      });

      const result = await createDnsRecordAction({
        domainId: "dom_1",
        type: "CNAME",
        name: "www",
        content: "example.com",
        ttl: 3600,
        proxied: true,
      });

      expect(result.success).toBe(true);
    });
  });

  describe("updateDnsRecordAction", () => {
    it("should delegate to updateDnsRecord", async () => {
      dnsService.updateDnsRecord.mockResolvedValue({
        success: true,
        data: { id: "rec_1" },
      });

      const result = await updateDnsRecordAction({
        domainId: "dom_1",
        recordId: "rec_1",
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });
      expect(result.success).toBe(true);
    });
  });

  describe("deleteDnsRecordAction", () => {
    it("should delegate to deleteDnsRecord", async () => {
      dnsService.deleteDnsRecord.mockResolvedValue({ success: true });

      const result = await deleteDnsRecordAction({
        domainId: "dom_1",
        recordId: "rec_1",
      });

      expect(result.success).toBe(true);
    });

    it("should fail validation when recordId is missing", async () => {
      const result = await deleteDnsRecordAction({ domainId: "dom_1" });
      expect(result.success).toBe(false);
    });
  });

  describe("requestDnsEditOtpAction", () => {
    it("should request OTP for DNS editing", async () => {
      dnsService.requestDnsEditOtp.mockResolvedValue({ success: true });

      const result = await requestDnsEditOtpAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("verifyDnsEditOtpAction", () => {
    it("should verify OTP", async () => {
      dnsService.verifyDnsEditOtp.mockResolvedValue({
        success: true,
        data: { active: true, expiresAt: new Date() },
      });

      const result = await verifyDnsEditOtpAction({
        domainId: "dom_1",
        code: "123456",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("getDnsEditSessionAction", () => {
    it("should return session status", async () => {
      dnsService.getDnsEditSession.mockResolvedValue({
        success: true,
        data: { active: true, expiresAt: new Date() },
      });

      const result = await getDnsEditSessionAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("getSecurityLevelAction", () => {
    it("should return security level", async () => {
      dnsService.getDomainSecurityLevel.mockResolvedValue({
        success: true,
        data: { level: "medium" },
      });

      const result = await getSecurityLevelAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("setSecurityLevelAction", () => {
    it("should set security level", async () => {
      dnsService.setDomainSecurityLevel.mockResolvedValue({ success: true });

      const result = await setSecurityLevelAction({
        domainId: "dom_1",
        level: "high",
      });

      expect(result.success).toBe(true);
    });
  });
});
