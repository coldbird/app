/**
 * Domain Onboarding Actions Tests
 *
 * Tests for onboardingStartAction, onboardingGetNameserversAction,
 * onboardingCheckNameserversAction, and onboardingAutoUpdateNameserversAction.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/* ── Mocks ────────────────────────────────────────────────────────────────── */

const mockFindCustomerById = jest.fn<any>();
const mockFindDomainById = jest.fn<any>();
const mockFindDomainByName = jest.fn<any>();
const mockCreateDomain = jest.fn<any>();
const mockUpdateDomain = jest.fn<any>();
jest.mock("@/repositories/domain.repository", () => ({
  findDomainById: mockFindDomainById,
  findDomainByName: mockFindDomainByName,
  createDomain: mockCreateDomain,
  updateDomain: mockUpdateDomain,
}));
jest.mock("@/repositories/customer.repository", () => ({
  findCustomerById: mockFindCustomerById,
}));

const mockAddZone = jest.fn<any>();
const mockDeleteZone = jest.fn<any>();
const mockCheckNs = jest.fn<any>();
const mockAddSpf = jest.fn<any>();
const mockAddDmarc = jest.fn<any>();
const mockSetupRedirect = jest.fn<any>();
const mockLookupExistingZone = jest.fn<any>();
const mockCheckDomainDnsRecords = jest.fn<any>();
jest.mock("@/services/cloudflare.service", () => ({
  addZoneToCloudflare: mockAddZone,
  deleteZoneFromCloudflare: mockDeleteZone,
  checkNameserversUpdated: mockCheckNs,
  addSpfRecord: mockAddSpf,
  addDmarcRecord: mockAddDmarc,
  setupDomainRedirect: mockSetupRedirect,
  lookupExistingZone: mockLookupExistingZone,
  checkDomainDnsRecords: mockCheckDomainDnsRecords,
}));

const mockValidateDomainExists = jest.fn<any>();
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: mockValidateDomainExists,
}));

const mockAutoUpdateNs = jest.fn<any>();
jest.mock("@/services/domain-provider.service", () => ({
  autoUpdateNameservers: mockAutoUpdateNs,
}));

import {
  onboardingStartAction,
  onboardingGetNameserversAction,
  onboardingCheckNameserversAction,
  onboardingAutoUpdateNameserversAction,
  onboardingFinalizeAction,
} from "@/actions/domain-onboarding.actions";
import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

/* ── Setup ────────────────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
  mockSession("user-1");
});

/* ── onboardingStartAction ────────────────────────────────────────────────── */

describe("onboardingStartAction", () => {
  it("should create domain when customer exists and domain is new", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });
    mockFindDomainByName.mockResolvedValue(null);
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
    mockCreateDomain.mockResolvedValue({ id: "dom-1" });

    const result = await onboardingStartAction("cust-1", "example.com");

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ domainId: "dom-1" });
    expect(mockCreateDomain).toHaveBeenCalledWith({ name: "example.com", customerId: "cust-1" });
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const result = await onboardingStartAction("cust-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should fail when customer not found", async () => {
    mockFindCustomerById.mockResolvedValue(null);

    const result = await onboardingStartAction("cust-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Customer not found.");
  });

  it("should fail when domain name is empty", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });

    const result = await onboardingStartAction("cust-1", "   ");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain name is required.");
  });

  it("should fail when domain already exists in the system", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });
    mockFindDomainByName.mockResolvedValue({ id: "dom-existing" });

    const result = await onboardingStartAction("cust-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("This domain is already registered in the system.");
  });

  it("should fail when domain does not exist in DNS", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });
    mockFindDomainByName.mockResolvedValue(null);
    mockValidateDomainExists.mockResolvedValue({ success: false, error: "Domain does not exist." });

    const result = await onboardingStartAction("cust-1", "nonexistent.xyz");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain does not exist.");
  });

  it("should use default error when DNS check returns no error message (error ?? fallback)", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });
    mockFindDomainByName.mockResolvedValue(null);
    mockValidateDomainExists.mockResolvedValue({ success: false }); // no error property

    const result = await onboardingStartAction("cust-1", "nonexistent.xyz");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain does not exist.");
  });

  it("should clean domain name by trimming and lowering case", async () => {
    mockFindCustomerById.mockResolvedValue({ id: "cust-1" });
    mockFindDomainByName.mockResolvedValue(null);
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
    mockCreateDomain.mockResolvedValue({ id: "dom-1" });

    await onboardingStartAction("cust-1", "  HTTPS://Example.COM/path  ");

    expect(mockFindDomainByName).toHaveBeenCalledWith("example.com");
  });
});

/* ── onboardingGetNameserversAction ───────────────────────────────────────── */

describe("onboardingGetNameserversAction", () => {
  it("should return nameservers from new Cloudflare zone", async () => {
    mockLookupExistingZone.mockResolvedValue(null);
    mockAddZone.mockResolvedValue({
      success: true,
      data: { zoneId: "zone-1", nameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockDeleteZone.mockResolvedValue({ success: true });

    const result = await onboardingGetNameserversAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(result.data?.nameservers).toEqual(["ns1.cf.com", "ns2.cf.com"]);
    expect(mockDeleteZone).toHaveBeenCalledWith("zone-1");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", {
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
      nameserverStatus: "NS_ASSIGNED",
    });
  });

  it("should handle existing Cloudflare zone with DKIM and MX", async () => {
    mockLookupExistingZone.mockResolvedValue({
      zoneId: "existing-zone",
      nameservers: ["ns1.cf.com", "ns2.cf.com"],
    });
    mockCheckDomainDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

    const result = await onboardingGetNameserversAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(result.data?.alreadyOnCloudflare).toBe(true);
    expect(result.data?.dkim).toBe(true);
    expect(result.data?.mx).toBe(true);
    expect(result.data?.zoneId).toBe("existing-zone");
    expect(mockDeleteZone).not.toHaveBeenCalled();
  });

  it("should fail when addZoneToCloudflare fails", async () => {
    mockLookupExistingZone.mockResolvedValue(null);
    mockAddZone.mockResolvedValue({ success: false, error: "CF error" });

    const result = await onboardingGetNameserversAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("CF error");
  });

  it("should use default error when addZoneToCloudflare fails without error message (?? fallback)", async () => {
    mockLookupExistingZone.mockResolvedValue(null);
    mockAddZone.mockResolvedValue({ success: false }); // no error property

    const result = await onboardingGetNameserversAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to get nameservers from Cloudflare.");
  });

  it("should handle existing zone with DNS check failure gracefully", async () => {
    mockLookupExistingZone.mockResolvedValue({
      zoneId: "existing-zone",
      nameservers: ["ns1.cf.com", "ns2.cf.com"],
    });
    mockCheckDomainDnsRecords.mockResolvedValue({ success: false });

    const result = await onboardingGetNameserversAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(result.data?.dkim).toBe(false);
    expect(result.data?.mx).toBe(false);
  });
});

/* ── onboardingCheckNameserversAction ─────────────────────────────────────── */

describe("onboardingCheckNameserversAction", () => {
  it("should return updated=true when nameservers match", async () => {
    mockCheckNs.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });

    const result = await onboardingCheckNameserversAction("example.com", ["ns1.cf.com", "ns2.cf.com"]);

    expect(result.success).toBe(true);
    expect(result.data?.updated).toBe(true);
  });

  it("should return updated=false when nameservers do not match", async () => {
    mockCheckNs.mockResolvedValue({
      success: true,
      data: { updated: false, currentNameservers: ["old-ns1.com"] },
    });

    const result = await onboardingCheckNameserversAction("example.com", ["ns1.cf.com"]);

    expect(result.success).toBe(true);
    expect(result.data?.updated).toBe(false);
  });

  it("should fail when checkNameserversUpdated fails", async () => {
    mockCheckNs.mockResolvedValue({ success: false });

    const result = await onboardingCheckNameserversAction("example.com", ["ns1.cf.com"]);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to check nameservers.");
  });
});

/* ── onboardingAutoUpdateNameserversAction ────────────────────────────────── */

describe("onboardingAutoUpdateNameserversAction", () => {
  it("should return provider info on success", async () => {
    mockAutoUpdateNs.mockResolvedValue({
      success: true,
      data: { providerType: "GODADDY", providerName: "GoDaddy Main" },
    });

    const result = await onboardingAutoUpdateNameserversAction("example.com", ["ns1.cf.com"]);

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ providerType: "GODADDY", providerName: "GoDaddy Main" });
    expect(mockAutoUpdateNs).toHaveBeenCalledWith("user-1", "example.com", ["ns1.cf.com"]);
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const result = await onboardingAutoUpdateNameserversAction("example.com", ["ns1.cf.com"]);

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should propagate service error", async () => {
    mockAutoUpdateNs.mockResolvedValue({
      success: false,
      error: "Domain not found at any provider.",
    });

    const result = await onboardingAutoUpdateNameserversAction("example.com", ["ns1.cf.com"]);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain not found at any provider.");
  });
});

/* ── onboardingFinalizeAction ─────────────────────────────────────────────── */

describe("onboardingFinalizeAction", () => {
  beforeEach(() => {
    mockFindDomainById.mockResolvedValue({
      id: "dom-1",
      customerId: "cust-1",
      cloudflareZoneId: null,
    });
    mockFindCustomerById.mockResolvedValue({
      id: "cust-1",
      primaryDomain: "primary.com",
    });
    mockAddZone.mockResolvedValue({
      success: true,
      data: { zoneId: "zone-new", nameservers: ["ns1.cf.com"] },
    });
    mockAddSpf.mockResolvedValue({ success: true });
    mockAddDmarc.mockResolvedValue({ success: true });
    mockSetupRedirect.mockResolvedValue({ success: true });
    mockUpdateDomain.mockResolvedValue({ id: "dom-1" });
  });

  it("should finalize new domain: addZone → SPF → DMARC → redirect → save", async () => {
    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockAddZone).toHaveBeenCalledWith("example.com");
    expect(mockAddSpf).toHaveBeenCalledWith("zone-new", "example.com");
    expect(mockAddDmarc).toHaveBeenCalledWith("zone-new", "example.com");
    expect(mockSetupRedirect).toHaveBeenCalledWith("zone-new", "example.com", "primary.com");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      cloudflareZoneId: "zone-new",
      nameserverStatus: "ACTIVE",
      dnsStatus: "VERIFIED",
      spfConfigured: true,
      dmarcConfigured: true,
    }));
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should fail when domain not found", async () => {
    mockFindDomainById.mockResolvedValue(null);

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain not found.");
  });

  it("should fail when customer not found", async () => {
    mockFindCustomerById.mockResolvedValue(null);

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Customer not found.");
  });

  it("should use existing cloudflareZoneId when present (fast-path)", async () => {
    mockFindDomainById.mockResolvedValue({
      id: "dom-1",
      customerId: "cust-1",
      cloudflareZoneId: "zone-existing",
    });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockAddZone).not.toHaveBeenCalled();
    expect(mockAddSpf).toHaveBeenCalledWith("zone-existing", "example.com");
    expect(mockAddDmarc).toHaveBeenCalledWith("zone-existing", "example.com");
  });

  it("should set FAILED status when addZone fails", async () => {
    mockAddZone.mockResolvedValue({ success: false, error: "CF down" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("CF down");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", { nameserverStatus: "FAILED" });
  });

  it("should continue when SPF fails (non-fatal) and store false", async () => {
    mockAddSpf.mockResolvedValue({ success: false, error: "SPF conflict" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      spfConfigured: false,
      dmarcConfigured: true,
    }));
  });

  it("should continue when DMARC fails (non-fatal) and store false", async () => {
    mockAddDmarc.mockResolvedValue({ success: false, error: "DMARC conflict" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      spfConfigured: true,
      dmarcConfigured: false,
    }));
  });

  it("should skip redirect when customer has no primaryDomain", async () => {
    mockFindCustomerById.mockResolvedValue({
      id: "cust-1",
      primaryDomain: null,
    });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockSetupRedirect).not.toHaveBeenCalled();
  });

  it("should continue when redirect fails (non-fatal)", async () => {
    mockSetupRedirect.mockResolvedValue({ success: false, error: "Redirect fail" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
  });

  it("should handle addZone returning no data", async () => {
    mockAddZone.mockResolvedValue({ success: true, data: null });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", { nameserverStatus: "FAILED" });
  });
});
