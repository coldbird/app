/**
 * Domain Actions Tests — CRUD + DNS verification with auth + validation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/domain.service");
jest.mock("@/services/cloudflare.service");
jest.mock("@/repositories/domain.repository");

import {
  listDomainsAction,
  getDomainAction,
  createDomainAction,
  updateDomainAction,
  deleteDomainAction,
  verifyDomainDnsAction,
  getVerifiableDomainsAction,
  getResumableDomainsAction,
} from "./domain.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildDomain } from "@/test-utils";

const domainService = require("@/services/domain.service") as {
  listDomains: jest.Mock<any>;
  getDomain: jest.Mock<any>;
  addDomain: jest.Mock<any>;
  editDomain: jest.Mock<any>;
  removeDomain: jest.Mock<any>;
};

const cloudflareService = require("@/services/cloudflare.service") as {
  verifyDomainDns: jest.Mock<any>;
};

const domainRepo = require("@/repositories/domain.repository") as {
  findVerifiableDomains: jest.Mock<any>;
  findResumableDomains: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("DomainActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("listDomainsAction", () => {
    it("should list domains when authenticated", async () => {
      domainService.listDomains.mockResolvedValue({
        success: true,
        data: [buildDomain()],
      });

      const result = await listDomainsAction();

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await listDomainsAction();

      expect(result.success).toBe(false);
    });
  });

  describe("getDomainAction", () => {
    it("should get domain by id", async () => {
      domainService.getDomain.mockResolvedValue({
        success: true,
        data: buildDomain({ id: "dom_1" }),
      });

      const result = await getDomainAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("createDomainAction", () => {
    it("should create domain with valid data", async () => {
      domainService.addDomain.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("customerId", "cust_1");
      formData.set("name", "example.com");

      const result = await createDomainAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with invalid domain name", async () => {
      const formData = new FormData();
      formData.set("customerId", "cust_1");
      formData.set("name", "not a domain");

      const result = await createDomainAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  describe("updateDomainAction", () => {
    it("should update domain with empty cloudflareZoneId (|| undefined branch)", async () => {
      domainService.editDomain.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "dom_1");
      formData.set("cloudflareZoneId", ""); // empty string → || undefined

      const result = await updateDomainAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(domainService.editDomain).toHaveBeenCalledWith(
        "dom_1",
        "user_1",
        { cloudflareZoneId: undefined },
      );
    });

    it("should delegate to editDomain with valid cloudflareZoneId", async () => {
      domainService.editDomain.mockResolvedValue({ success: true });

      const fd = new FormData();
      fd.set("id", "dom_1");
      fd.set("cloudflareZoneId", "zone_abc");

      const result = await updateDomainAction(INIT, fd);
      expect(result.success).toBe(true);
    });
  });

  describe("deleteDomainAction", () => {
    it("should soft-delete domain", async () => {
      domainService.removeDomain.mockResolvedValue({ success: true });

      const result = await deleteDomainAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("verifyDomainDnsAction", () => {
    it("should trigger DNS verification", async () => {
      cloudflareService.verifyDomainDns.mockResolvedValue({ success: true });

      const result = await verifyDomainDnsAction("dom_1");

      expect(result.success).toBe(true);
    });
  });

  describe("getVerifiableDomainsAction", () => {
    it("should return domains that can be verified", async () => {
      domainRepo.findVerifiableDomains.mockResolvedValue([
        { id: "dom_1", name: "example.com" },
      ]);

      const result = await getVerifiableDomainsAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });
  });

  describe("getResumableDomainsAction", () => {
    it("should return domains that can resume onboarding", async () => {
      domainRepo.findResumableDomains.mockResolvedValue([
        { id: "dom_1", name: "example.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      ]);

      const result = await getResumableDomainsAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });
  });
});
