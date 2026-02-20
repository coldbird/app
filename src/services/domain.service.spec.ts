/**
 * Domain Service Tests — User Flow Step G: Onboard a Domain
 *
 * Breaking Point Analysis:
 * - domain.repository: findAllDomains, findDomainById, findDomainByName, createDomain, updateDomain, deleteDomain
 * - customer.repository: findCustomerById (ownership check)
 * - Multi-tenancy: all operations scoped to userId
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/customer.repository");

import {
  listDomains,
  getDomain,
  addDomain,
  editDomain,
  removeDomain,
  updateDomainDnsStatus,
} from "./domain.service";

import { buildDomain, buildCustomer } from "@/test-utils";

const domainRepo = require("@/repositories/domain.repository") as {
  findAllDomains: jest.Mock<any>;
  findDomainById: jest.Mock<any>;
  findDomainByName: jest.Mock<any>;
  createDomain: jest.Mock<any>;
  updateDomain: jest.Mock<any>;
  deleteDomain: jest.Mock<any>;
};

const customerRepo = require("@/repositories/customer.repository") as {
  findCustomerById: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("DomainService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Domains ──────────────────────────────────────────────────────────

  describe("listDomains", () => {
    it("should return all domains for user", async () => {
      const domains = [buildDomain(), buildDomain({ name: "another.com" })];
      domainRepo.findAllDomains.mockResolvedValue(domains);

      const result = await listDomains(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(domainRepo.findAllDomains).toHaveBeenCalledWith(USER_ID);
    });

    it("should return empty array when no domains", async () => {
      domainRepo.findAllDomains.mockResolvedValue([]);

      const result = await listDomains(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  // ─── Get Domain ────────────────────────────────────────────────────────────

  describe("getDomain", () => {
    it("should return domain by id", async () => {
      const domain = buildDomain({ id: "dom_1" });
      domainRepo.findDomainById.mockResolvedValue(domain);

      const result = await getDomain("dom_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(domain);
    });

    it("should fail if domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await getDomain("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain not found.");
    });
  });

  // ─── Add Domain ────────────────────────────────────────────────────────────

  describe("addDomain", () => {
    it("should create domain when customer exists and domain is unique", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer({ id: "cust_1" }));
      domainRepo.findDomainByName.mockResolvedValue(null);
      domainRepo.createDomain.mockResolvedValue(buildDomain());

      const result = await addDomain(USER_ID, {
        name: "newdomain.com",
        customerId: "cust_1",
      });

      expect(result.success).toBe(true);
      expect(domainRepo.createDomain).toHaveBeenCalledWith({
        name: "newdomain.com",
        customerId: "cust_1",
      });
    });

    it("should fail if customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);

      const result = await addDomain(USER_ID, {
        name: "newdomain.com",
        customerId: "nonexistent",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });

    it("should fail if domain already registered", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer());
      domainRepo.findDomainByName.mockResolvedValue(buildDomain({ name: "taken.com" }));

      const result = await addDomain(USER_ID, {
        name: "taken.com",
        customerId: "cust_1",
      });

      expect(result.success).toBe(false);
      expect(result.fieldErrors?.name).toBeDefined();
      expect(result.fieldErrors?.name?.[0]).toContain("already registered");
    });
  });

  // ─── Edit Domain ───────────────────────────────────────────────────────────

  describe("editDomain", () => {
    it("should update domain cloudflare zone id", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1" }));
      domainRepo.updateDomain.mockResolvedValue(undefined);

      const result = await editDomain("dom_1", USER_ID, {
        cloudflareZoneId: "new-zone-id",
      });

      expect(result.success).toBe(true);
      expect(domainRepo.updateDomain).toHaveBeenCalledWith("dom_1", {
        cloudflareZoneId: "new-zone-id",
      });
    });

    it("should fail if domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await editDomain("nonexistent", USER_ID, {});

      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain not found.");
    });
  });

  // ─── Remove Domain ─────────────────────────────────────────────────────────

  describe("removeDomain", () => {
    it("should soft-delete existing domain", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1" }));
      domainRepo.deleteDomain.mockResolvedValue(undefined);

      const result = await removeDomain("dom_1", USER_ID);

      expect(result.success).toBe(true);
      expect(domainRepo.deleteDomain).toHaveBeenCalledWith("dom_1");
    });

    it("should fail if domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await removeDomain("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain not found.");
    });
  });

  // ─── Update DNS Status ─────────────────────────────────────────────────────

  describe("updateDomainDnsStatus", () => {
    it("should update DNS status with all flags", async () => {
      domainRepo.updateDomain.mockResolvedValue(undefined);

      const result = await updateDomainDnsStatus(
        "dom_1",
        "VERIFIED" as never,
        true,
        true,
        true,
      );

      expect(result.success).toBe(true);
      expect(domainRepo.updateDomain).toHaveBeenCalledWith("dom_1", {
        dnsStatus: "VERIFIED",
        spfConfigured: true,
        dkimConfigured: true,
        dmarcConfigured: true,
      });
    });

    it("should update DNS status with partial flags", async () => {
      domainRepo.updateDomain.mockResolvedValue(undefined);

      const result = await updateDomainDnsStatus(
        "dom_1",
        "PARTIAL" as never,
        true,
        false,
        false,
      );

      expect(result.success).toBe(true);
      expect(domainRepo.updateDomain).toHaveBeenCalledWith("dom_1", {
        dnsStatus: "PARTIAL",
        spfConfigured: true,
        dkimConfigured: false,
        dmarcConfigured: false,
      });
    });
  });
});
