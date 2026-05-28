import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import dns from "dns/promises";
import { DNS_STATUS } from "@/types";
import { prisma } from "@/lib/db";

// ─── Mock dns/promises ──────────────────────────────────────────────────────

jest.mock("dns/promises", () => ({
  resolveNs: jest.fn<any>(),
  resolve: jest.fn<any>(),
}));

// ─── Mock domain.service ────────────────────────────────────────────────────

const mockUpdateDomainDnsStatus = jest.fn<any>();
jest.mock("@/services/domain.service", () => ({
  updateDomainDnsStatus: mockUpdateDomainDnsStatus,
}));

// ─── Mock domain.repository ─────────────────────────────────────────────────

const mockUpdateDomain = jest.fn<any>();
jest.mock("@/repositories/domain.repository", () => ({
  updateDomain: mockUpdateDomain,
}));

// ─── Mock Cloudflare SDK ────────────────────────────────────────────────────

const mockZonesCreate = jest.fn<any>();
const mockZonesDelete = jest.fn<any>();
const mockZonesList = jest.fn<any>();
const mockDnsRecordsCreate = jest.fn<any>();
const mockDnsRecordsList = jest.fn<any>();
const mockDnsRecordsDelete = jest.fn<any>();
const mockDnsRecordsUpdate = jest.fn<any>();
const mockRulesetsUpdate = jest.fn<any>();

jest.mock("cloudflare", () => ({
  __esModule: true,
  default: jest.fn<any>().mockImplementation(() => ({
    zones: {
      create: mockZonesCreate,
      delete: mockZonesDelete,
      list: mockZonesList,
    },
    dns: {
      records: {
        create: mockDnsRecordsCreate,
        list: mockDnsRecordsList,
        delete: mockDnsRecordsDelete,
        update: mockDnsRecordsUpdate,
      },
    },
    rulesets: { phases: { update: mockRulesetsUpdate } },
  })),
}));

// ─── SUT ────────────────────────────────────────────────────────────────────

import {
  addZoneToCloudflare,
  deleteZoneFromCloudflare,
  checkNameserversUpdated,
  addSpfRecord,
  addDmarcRecord,
  setupDomainRedirect,
  lookupZoneId,
  lookupExistingZone,
  checkDomainDnsRecords,
  verifyDomainDns,
  addAzureVerificationRecords,
  syncStalwartDnsRecords,
} from "@/services/cloudflare.service";

// ─── Helpers ────────────────────────────────────────────────────────────────

// The global prisma mock uses a Proxy that creates a fresh jest.fn<any>() on every
// property access. To persist our mock across accesses we install a stable
// `domain` model directly on the target object so the Proxy's `get` trap finds
// it via `prop in target` and returns the same reference every time.
const mockFindUnique = jest.fn<any>();
(prisma as any).domain = { findUnique: mockFindUnique };

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account-id";
});

// ═════════════════════════════════════════════════════════════════════════════
// addZoneToCloudflare
// ═════════════════════════════════════════════════════════════════════════════

describe("addZoneToCloudflare", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("returns error when account ID is missing", async () => {
    delete process.env.CLOUDFLARE_ACCOUNT_ID;
    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare Account ID is not configured.",
    });
  });

  it("creates a zone and returns zoneId + nameservers", async () => {
    mockZonesCreate.mockResolvedValue({
      id: "zone-123",
      name_servers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
    });

    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: true,
      data: {
        zoneId: "zone-123",
        nameservers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
      },
    });
    expect(mockZonesCreate).toHaveBeenCalledWith({
      account: { id: "test-account-id" },
      name: "example.com",
      type: "full",
    });
  });

  it("returns empty nameservers array when name_servers is undefined", async () => {
    mockZonesCreate.mockResolvedValue({ id: "zone-456" });

    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: true,
      data: { zoneId: "zone-456", nameservers: [] },
    });
  });

  it("returns error when zone.id is falsy", async () => {
    mockZonesCreate.mockResolvedValue({ id: undefined });

    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to create Cloudflare zone.",
    });
  });

  it("returns error message from thrown Error", async () => {
    mockZonesCreate.mockRejectedValue(new Error("rate limited"));

    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({ success: false, error: "rate limited" });
  });

  it("returns generic error for non-Error throws", async () => {
    mockZonesCreate.mockRejectedValue("unexpected");

    const result = await addZoneToCloudflare("example.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to add domain to Cloudflare.",
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// deleteZoneFromCloudflare
// ═════════════════════════════════════════════════════════════════════════════

describe("deleteZoneFromCloudflare", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await deleteZoneFromCloudflare("zone-123");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("deletes zone successfully", async () => {
    mockZonesDelete.mockResolvedValue({});

    const result = await deleteZoneFromCloudflare("zone-123");
    expect(result).toEqual({ success: true });
    expect(mockZonesDelete).toHaveBeenCalledWith({ zone_id: "zone-123" });
  });

  it("returns error message from thrown Error", async () => {
    mockZonesDelete.mockRejectedValue(new Error("not found"));

    const result = await deleteZoneFromCloudflare("zone-123");
    expect(result).toEqual({ success: false, error: "not found" });
  });

  it("returns generic error for non-Error throws", async () => {
    mockZonesDelete.mockRejectedValue(42);

    const result = await deleteZoneFromCloudflare("zone-123");
    expect(result).toEqual({
      success: false,
      error: "Failed to delete Cloudflare zone.",
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// checkNameserversUpdated
// ═════════════════════════════════════════════════════════════════════════════

describe("checkNameserversUpdated", () => {
  const resolveNs = dns.resolveNs as jest.MockedFunction<typeof dns.resolveNs>;

  it("returns updated=true when NS match (case-insensitive, trailing dot stripped)", async () => {
    resolveNs.mockResolvedValue(["NS1.CLOUDFLARE.COM.", "NS2.CLOUDFLARE.COM."]);

    const result = await checkNameserversUpdated("example.com", [
      "ns1.cloudflare.com",
      "ns2.cloudflare.com",
    ]);

    expect(result).toEqual({
      success: true,
      data: {
        updated: true,
        currentNameservers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
      },
    });
  });

  it("returns updated=false when NS do not match", async () => {
    resolveNs.mockResolvedValue(["ns1.registrar.com", "ns2.registrar.com"]);

    const result = await checkNameserversUpdated("example.com", [
      "ns1.cloudflare.com",
      "ns2.cloudflare.com",
    ]);

    expect(result.success).toBe(true);
    expect(result.data?.updated).toBe(false);
  });

  it("returns updated=true when current NS is superset of expected", async () => {
    resolveNs.mockResolvedValue([
      "ns1.cloudflare.com",
      "ns2.cloudflare.com",
      "ns3.cloudflare.com",
    ]);

    const result = await checkNameserversUpdated("example.com", [
      "ns1.cloudflare.com",
      "ns2.cloudflare.com",
    ]);

    expect(result.data?.updated).toBe(true);
  });

  it("returns updated=false with empty currentNameservers on DNS failure", async () => {
    resolveNs.mockRejectedValue(new Error("NXDOMAIN"));

    const result = await checkNameserversUpdated("example.com", ["ns1.cloudflare.com"]);
    expect(result).toEqual({
      success: true,
      data: { updated: false, currentNameservers: [] },
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// addSpfRecord
// ═════════════════════════════════════════════════════════════════════════════

describe("addSpfRecord", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await addSpfRecord("zone-1", "example.com");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("creates SPF TXT record successfully", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await addSpfRecord("zone-1", "example.com");
    expect(result).toEqual({ success: true });
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith({
      zone_id: "zone-1",
      type: "TXT",
      name: "example.com",
      content: "v=spf1 include:_spf.google.com ~all",
      ttl: 1,
    });
  });

  it("returns error on API failure", async () => {
    mockDnsRecordsCreate.mockRejectedValue(new Error("record exists"));

    const result = await addSpfRecord("zone-1", "example.com");
    expect(result).toEqual({ success: false, error: "record exists" });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// addDmarcRecord
// ═════════════════════════════════════════════════════════════════════════════

describe("addDmarcRecord", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await addDmarcRecord("zone-1", "example.com");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("creates DMARC TXT record successfully", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await addDmarcRecord("zone-1", "example.com");
    expect(result).toEqual({ success: true });
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith({
      zone_id: "zone-1",
      type: "TXT",
      name: "_dmarc.example.com",
      content:
        "v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@example.com; ruf=mailto:dmarc@example.com",
      ttl: 1,
    });
  });

  it("returns error on API failure", async () => {
    mockDnsRecordsCreate.mockRejectedValue(new Error("quota exceeded"));

    const result = await addDmarcRecord("zone-1", "example.com");
    expect(result).toEqual({ success: false, error: "quota exceeded" });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// setupDomainRedirect
// ═════════════════════════════════════════════════════════════════════════════

describe("setupDomainRedirect", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("creates A record, CNAME, and redirect rule", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockResolvedValue({});

    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");

    expect(result).toEqual({ success: true });
    expect(mockDnsRecordsCreate).toHaveBeenCalledTimes(2);

    // A record
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        zone_id: "zone-1",
        type: "A",
        name: "secondary.com",
        content: "192.0.2.1",
        proxied: true,
      }),
    );

    // CNAME record
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        zone_id: "zone-1",
        type: "CNAME",
        name: "www.secondary.com",
        content: "secondary.com",
        proxied: true,
      }),
    );

    // Redirect ruleset
    expect(mockRulesetsUpdate).toHaveBeenCalledWith("http_request_dynamic_redirect", {
      zone_id: "zone-1",
      rules: [
        expect.objectContaining({
          action: "redirect",
          enabled: true,
        }),
      ],
    });
  });

  it("continues even if A or CNAME record creation fails", async () => {
    mockDnsRecordsCreate
      .mockRejectedValueOnce(new Error("A record exists"))
      .mockRejectedValueOnce(new Error("CNAME exists"));
    mockRulesetsUpdate.mockResolvedValue({});

    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");
    expect(result).toEqual({ success: true });
    expect(mockRulesetsUpdate).toHaveBeenCalled();
  });

  it("returns error when ruleset update fails", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockRejectedValue(new Error("ruleset error"));

    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");
    expect(result).toEqual({ success: false, error: "ruleset error" });
  });

  it("returns generic error for non-Error throws", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockRejectedValue(null);

    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to set up domain redirect.",
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// lookupZoneId
// ═════════════════════════════════════════════════════════════════════════════

describe("lookupZoneId", () => {
  it("returns null when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await lookupZoneId("example.com");
    expect(result).toBeNull();
  });

  it("returns zone ID of first active zone", async () => {
    mockZonesList.mockResolvedValue({
      result: [{ id: "zone-abc", status: "active" }],
    });

    const result = await lookupZoneId("example.com");
    expect(result).toBe("zone-abc");
    expect(mockZonesList).toHaveBeenCalledWith({ name: "example.com", status: "active" });
  });

  it("returns null when no zones found", async () => {
    mockZonesList.mockResolvedValue({ result: [] });

    const result = await lookupZoneId("example.com");
    expect(result).toBeNull();
  });

  it("returns null when result is undefined", async () => {
    mockZonesList.mockResolvedValue({});

    const result = await lookupZoneId("example.com");
    expect(result).toBeNull();
  });

  it("returns null on API error", async () => {
    mockZonesList.mockRejectedValue(new Error("timeout"));

    const result = await lookupZoneId("example.com");
    expect(result).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// lookupExistingZone
// ═════════════════════════════════════════════════════════════════════════════

describe("lookupExistingZone", () => {
  it("returns null when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await lookupExistingZone("example.com");
    expect(result).toBeNull();
  });

  it("returns zone info for existing zone", async () => {
    mockZonesList.mockResolvedValue({
      result: [
        {
          id: "zone-xyz",
          name_servers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
          status: "pending",
        },
      ],
    });

    const result = await lookupExistingZone("example.com");
    expect(result).toEqual({
      zoneId: "zone-xyz",
      nameservers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
      status: "pending",
    });
    expect(mockZonesList).toHaveBeenCalledWith({ name: "example.com" });
  });

  it("returns 'unknown' status when status is undefined", async () => {
    mockZonesList.mockResolvedValue({
      result: [{ id: "zone-1" }],
    });

    const result = await lookupExistingZone("example.com");
    expect(result).toEqual({
      zoneId: "zone-1",
      nameservers: [],
      status: "unknown",
    });
  });

  it("returns null when no zones found", async () => {
    mockZonesList.mockResolvedValue({ result: [] });

    const result = await lookupExistingZone("example.com");
    expect(result).toBeNull();
  });

  it("returns null when first zone has no id", async () => {
    mockZonesList.mockResolvedValue({ result: [{ id: undefined }] });

    const result = await lookupExistingZone("example.com");
    expect(result).toBeNull();
  });

  it("returns null when result property is missing", async () => {
    mockZonesList.mockResolvedValue({});

    const result = await lookupExistingZone("example.com");
    expect(result).toBeNull();
  });

  it("returns null on API error", async () => {
    mockZonesList.mockRejectedValue(new Error("network error"));

    const result = await lookupExistingZone("example.com");
    expect(result).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// checkDomainDnsRecords
// ═════════════════════════════════════════════════════════════════════════════

describe("checkDomainDnsRecords", () => {
  it("returns error when API token is missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("detects DKIM via TXT _domainkey record", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "sel._domainkey.example.com", content: "v=DKIM1; k=rsa; p=..." },
        { type: "MX", name: "example.com", content: "10 mx.google.com" },
      ],
    });

    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({ success: true, data: { dkim: true, mx: true } });
  });

  it("detects DKIM via CNAME _domainkey record", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "CNAME", name: "sel._domainkey.example.com", content: "sel.domainkey.google.com" },
      ],
    });

    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({ success: true, data: { dkim: true, mx: false } });
  });

  it("returns dkim=false and mx=false when records are empty", async () => {
    mockDnsRecordsList.mockResolvedValue({ result: [] });

    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({ success: true, data: { dkim: false, mx: false } });
  });

  it("handles undefined result array", async () => {
    mockDnsRecordsList.mockResolvedValue({});

    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({ success: true, data: { dkim: false, mx: false } });
  });

  it("returns error on API failure", async () => {
    mockDnsRecordsList.mockRejectedValue(new Error("zone not found"));

    const result = await checkDomainDnsRecords("zone-1");
    expect(result).toEqual({
      success: false,
      error: "Failed to fetch DNS records from Cloudflare.",
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// verifyDomainDns
// ═════════════════════════════════════════════════════════════════════════════

describe("verifyDomainDns", () => {
  const resolveNs = dns.resolveNs as jest.MockedFunction<typeof dns.resolveNs>;

  const baseDomain = {
    id: "dom-1",
    name: "example.com",
    cloudflareZoneId: "zone-1",
    assignedNameservers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
    customer: { id: "cust-1", primaryDomain: "primary.com" },
  };

  it("returns error when domain not found", async () => {
    mockFindUnique.mockResolvedValue(null);

    const result = await verifyDomainDns("dom-missing");
    expect(result).toEqual({ success: false, error: "Domain not found." });
  });

  it("reverts status when nameservers no longer point to Cloudflare", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.registrar.com", "ns2.registrar.com"]);
    mockUpdateDomain.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(false);
    expect(result.error).toContain("Nameservers are no longer pointing to Cloudflare");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", {
      nameserverStatus: "NS_ASSIGNED",
    });
  });

  it("returns error when API token is missing after NS check passes", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    delete process.env.CLOUDFLARE_API_TOKEN;

    const result = await verifyDomainDns("dom-1");
    expect(result).toEqual({
      success: false,
      error: "Cloudflare API token is not configured.",
    });
  });

  it("sets FAILED status when zone cannot be found", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      cloudflareZoneId: null,
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockZonesList.mockResolvedValue({ result: [] });
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result).toEqual({
      success: false,
      error: "Could not find Cloudflare zone for this domain.",
    });
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1",
      DNS_STATUS.FAILED,
      false,
      false,
      false,
    );
  });

  it("verifies DNS and creates SPF + DMARC when missing", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    // DNS records: DKIM present, SPF + DMARC missing
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "sel._domainkey.example.com", content: "v=DKIM1; k=rsa; p=..." },
        { type: "MX", name: "example.com", content: "10 mx.google.com" },
      ],
    });
    // SPF + DMARC creation calls succeed
    mockDnsRecordsCreate.mockResolvedValue({});
    // Redirect ruleset update
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    // SPF and DMARC should have been created
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        zone_id: "zone-1",
        type: "TXT",
        name: "example.com",
        content: "v=spf1 include:_spf.google.com ~all",
      }),
    );
    expect(mockDnsRecordsCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        zone_id: "zone-1",
        type: "TXT",
        name: "_dmarc.example.com",
      }),
    );
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1",
      DNS_STATUS.VERIFIED,
      true,
      true,
      true,
    );
  });

  it("sets VERIFIED when SPF and DMARC already exist", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        {
          type: "TXT",
          name: "_dmarc.example.com",
          content: "v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@example.com; ruf=mailto:dmarc@example.com",
        },
        { type: "TXT", name: "sel._domainkey.example.com", content: "v=DKIM1; k=rsa; p=..." },
        { type: "MX", name: "example.com", content: "10 mx.google.com" },
      ],
    });
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1",
      DNS_STATUS.VERIFIED,
      true,
      true,
      true,
    );
  });

  it("sets PENDING when SPF creation fails and no existing SPF", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          type: "TXT",
          name: "_dmarc.example.com",
          content: "v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@example.com; ruf=mailto:dmarc@example.com",
        },
      ],
    });
    // SPF creation fails
    mockDnsRecordsCreate.mockRejectedValue(new Error("quota exceeded"));
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1",
      DNS_STATUS.PENDING,
      false,
      false,
      true,
    );
  });

  it("skips redirect when domain is the primary domain", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      name: "primary.com",
      customer: { id: "cust-1", primaryDomain: "primary.com" },
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "primary.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.primary.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    await verifyDomainDns("dom-1");
    expect(mockRulesetsUpdate).not.toHaveBeenCalled();
  });

  it("skips redirect when customer has no primary domain", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      customer: { id: "cust-1", primaryDomain: null },
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    await verifyDomainDns("dom-1");
    expect(mockRulesetsUpdate).not.toHaveBeenCalled();
  });

  it("sets FAILED status when DNS record listing throws", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockRejectedValue(new Error("network error"));
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result).toEqual({
      success: false,
      error: "Failed to fetch DNS records from Cloudflare.",
    });
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1",
      DNS_STATUS.FAILED,
      false,
      false,
      false,
    );
  });

  it("uses lookupZoneId fallback when cloudflareZoneId is null", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      cloudflareZoneId: null,
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockZonesList.mockResolvedValue({ result: [{ id: "zone-fallback" }] });
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(mockZonesList).toHaveBeenCalledWith({ name: "example.com", status: "active" });
  });

  it("skips NS check when assignedNameservers is empty", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      assignedNameservers: [],
    });
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(resolveNs).not.toHaveBeenCalled();
  });

  it("skips NS check when assignedNameservers is null", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      assignedNameservers: null,
    });
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(resolveNs).not.toHaveBeenCalled();
  });

  it("logs warning but continues when redirect setup fails", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      customer: { id: "cust-1", primaryDomain: "primary.com" },
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    // A + CNAME creation succeed but redirect rule fails
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockRejectedValue(new Error("redirect error"));
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    // setupDomainRedirect's error is caught & warned but verifyDomainDns continues
    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1", DNS_STATUS.VERIFIED, true, false, true,
    );
  });

  it("returns non-Error generic message in addSpfRecord", async () => {
    mockDnsRecordsCreate.mockRejectedValue("string throw");

    const result = await addSpfRecord("zone-1", "example.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to create SPF record.",
    });
  });

  it("returns non-Error generic message in addDmarcRecord", async () => {
    mockDnsRecordsCreate.mockRejectedValue(42);

    const result = await addDmarcRecord("zone-1", "example.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to create DMARC record.",
    });
  });

  it("returns non-Error generic message in setupDomainRedirect", async () => {
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockRejectedValue(null);

    const result = await setupDomainRedirect("zone-1", "secondary.com", "primary.com");
    expect(result).toEqual({
      success: false,
      error: "Failed to set up domain redirect.",
    });
  });

  it("sets PENDING when SPF present but DMARC creation fails", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "sel._domainkey.example.com", content: "v=DKIM1; k=rsa; p=..." },
      ],
    });
    // DMARC creation fails
    mockDnsRecordsCreate.mockRejectedValue(new Error("quota exceeded"));
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1", DNS_STATUS.PENDING, true, true, false,
    );
  });

  it("lookupZoneId returns null when first zone has null id", async () => {
    mockZonesList.mockResolvedValue({ result: [{ id: null }] });
    const result = await lookupZoneId("example.com");
    expect(result).toBeNull();
  });

  it("skips redirect setup when customer is null", async () => {
    mockFindUnique.mockResolvedValue({
      ...baseDomain,
      customer: null,
    });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "example.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.example.com", content: "v=DMARC1; p=reject;" },
      ],
    });
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    // redirect not attempted since customer is null
    expect(mockRulesetsUpdate).not.toHaveBeenCalled();
  });

  it("handles undefined result from dns.records.list in verifyDomainDns", async () => {
    mockFindUnique.mockResolvedValue({ ...baseDomain });
    resolveNs.mockResolvedValue(["ns1.cloudflare.com", "ns2.cloudflare.com"]);
    // result property is missing — triggers the ?? [] fallback
    mockDnsRecordsList.mockResolvedValue({});
    mockDnsRecordsCreate.mockResolvedValue({});
    mockRulesetsUpdate.mockResolvedValue({});
    mockUpdateDomainDnsStatus.mockResolvedValue({});

    const result = await verifyDomainDns("dom-1");
    expect(result.success).toBe(true);
    // SPF and DMARC should have been created since records list was empty
    expect(mockDnsRecordsCreate).toHaveBeenCalled();
    expect(mockUpdateDomainDnsStatus).toHaveBeenCalledWith(
      "dom-1", DNS_STATUS.VERIFIED, true, false, true,
    );
  });
});

// ─── addAzureVerificationRecords ────────────────────────────────────────────

describe("addAzureVerificationRecords", () => {
  const ZONE_ID = "zone-az-1";
  const DOMAIN = "send.example.com";
  const records = {
    domainTxtName: "@",
    domainTxtValue: "ms-domain-verification=abc123",
    dkim1Name: "selector1._domainkey.send.example.com",
    dkim1Value: "selector1._domainkey.acme.onmicrosoft.com",
    dkim2Name: "selector2._domainkey.send.example.com",
    dkim2Value: "selector2._domainkey.acme.onmicrosoft.com",
  };

  it("creates all 6 records when none exist (5 Azure + 1 MX)", async () => {
    mockDnsRecordsList.mockResolvedValue({ result: [] });
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(result.success).toBe(true);
    expect(mockDnsRecordsCreate).toHaveBeenCalledTimes(6);
  });

  it("skips records that already exist (idempotent)", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { type: "TXT", name: "@", content: "ms-domain-verification=abc123" },
        {
          type: "CNAME",
          name: "selector1._domainkey.send.example.com",
          content: "selector1._domainkey.acme.onmicrosoft.com",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(result.success).toBe(true);
    // 4 records created: DKIM2 CNAME + SPF TXT + DMARC TXT + MX
    expect(mockDnsRecordsCreate).toHaveBeenCalledTimes(4);
  });

  it("returns error when Cloudflare token not configured", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;

    const result = await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(result.success).toBe(false);
    expect(result.error).toContain("not configured");
  });

  it("returns error when dns.records.list fails", async () => {
    mockDnsRecordsList.mockRejectedValue(new Error("Cloudflare API error"));

    const result = await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(result.success).toBe(false);
    expect(result.error).toContain("Cloudflare API error");
  });

  // ─── MX record upsert ───────────────────────────────────────────────────

  it("MX: creates with priority 10 when no MX record exists", async () => {
    mockDnsRecordsList.mockResolvedValue({ result: [] });
    mockDnsRecordsCreate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    const mxCall = mockDnsRecordsCreate.mock.calls.find(
      (call) => (call[0] as { type?: string })?.type === "MX",
    );
    expect(mxCall).toBeDefined();
    const arg = mxCall![0] as { priority: number; content: string };
    expect(arg.priority).toBe(10);
    expect(arg.content).toBe("mail.coldbirds.com");
  });

  it("MX: skips create when correct MX record already exists", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "mx-1",
          type: "MX",
          name: DOMAIN,
          content: "mail.coldbirds.com",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    const mxCreate = mockDnsRecordsCreate.mock.calls.filter(
      (call) => (call[0] as { type?: string })?.type === "MX",
    );
    expect(mxCreate).toHaveLength(0);
    expect(mockDnsRecordsUpdate).not.toHaveBeenCalled();
  });

  it("MX: updates existing record when pointing to wrong host", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "mx-1",
          type: "MX",
          name: DOMAIN,
          content: "mail.other.com",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(mockDnsRecordsUpdate).toHaveBeenCalledWith(
      "mx-1",
      expect.objectContaining({
        type: "MX",
        content: "mail.coldbirds.com",
        priority: 10,
      }),
    );
  });

  it("MX: keeps first record, deletes duplicates", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        { id: "mx-1", type: "MX", name: DOMAIN, content: "mail.coldbirds.com" },
        { id: "mx-2", type: "MX", name: DOMAIN, content: "mail.coldbirds.com" },
        { id: "mx-3", type: "MX", name: DOMAIN, content: "mail.coldbirds.com" },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsDelete.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    // mx-2 and mx-3 deleted; mx-1 kept (correct content → no update)
    expect(mockDnsRecordsDelete).toHaveBeenCalledWith("mx-2", expect.anything());
    expect(mockDnsRecordsDelete).toHaveBeenCalledWith("mx-3", expect.anything());
    expect(mockDnsRecordsDelete).toHaveBeenCalledTimes(2);
  });

  // ─── SPF dedup with quoted content ─────────────────────────────────────

  it("SPF: removes duplicate when one has Cloudflare-quoted content", async () => {
    // Cloudflare sometimes returns TXT content wrapped in double-quotes.
    // The dedup must strip quotes before comparing, otherwise the non-Azure SPF
    // is missed and Azure SPF verification fails (VerificationFailed).
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "spf-azure",
          type: "TXT",
          name: DOMAIN,
          content: "v=spf1 include:spf.protection.outlook.com -all",
        },
        {
          id: "spf-google",
          type: "TXT",
          name: DOMAIN,
          // Note the surrounding double-quotes — real Cloudflare API response format
          content: '"v=spf1 include:_spf.google.com include:spf.protection.outlook.com ~all"',
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsDelete.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    // The Google SPF (quoted) must be deleted
    expect(mockDnsRecordsDelete).toHaveBeenCalledWith("spf-google", expect.anything());
    // The Azure SPF (already correct) must NOT be updated
    const spfUpdate = mockDnsRecordsUpdate.mock.calls.filter(
      (call) => (call[1] as { type?: string })?.type === "TXT" &&
                ((call[1] as { content?: string })?.content ?? "").startsWith("v=spf1"),
    );
    expect(spfUpdate).toHaveLength(0);
  });

  it("SPF: prefers the record that already matches target when deduplicating", async () => {
    // If there are 2 SPF records but one already has the target content, keep that
    // one and delete the other — avoids an unnecessary update API call.
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "spf-wrong",
          type: "TXT",
          name: DOMAIN,
          content: "v=spf1 include:_spf.google.com ~all",
        },
        {
          id: "spf-correct",
          type: "TXT",
          name: DOMAIN,
          content: "v=spf1 include:spf.protection.outlook.com -all",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsDelete.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    // Wrong one deleted, correct one kept without update
    expect(mockDnsRecordsDelete).toHaveBeenCalledWith("spf-wrong", expect.anything());
    expect(mockDnsRecordsDelete).toHaveBeenCalledTimes(1);
    const spfUpdate = mockDnsRecordsUpdate.mock.calls.filter(
      (call) => (call[1] as { type?: string })?.type === "TXT",
    );
    expect(spfUpdate).toHaveLength(0);
  });

  // ─── DKIM CNAME upsert ──────────────────────────────────────────────────

  it("DKIM: updates CNAME when it points to the wrong target", async () => {
    // A CNAME exists at the DKIM name but points to a stale/wrong target.
    // The function must update it rather than silently skipping.
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "dkim1-stale",
          type: "CNAME",
          name: "selector1._domainkey.send.example.com",
          content: "selector1._domainkey.OLD-tenant.onmicrosoft.com",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    expect(mockDnsRecordsUpdate).toHaveBeenCalledWith(
      "dkim1-stale",
      expect.objectContaining({
        type: "CNAME",
        name: "selector1._domainkey.send.example.com",
        content: "selector1._domainkey.acme.onmicrosoft.com",
      }),
    );
  });

  it("DKIM: does not update CNAME when target is already correct", async () => {
    mockDnsRecordsList.mockResolvedValue({
      result: [
        {
          id: "dkim1-ok",
          type: "CNAME",
          name: "selector1._domainkey.send.example.com",
          content: "selector1._domainkey.acme.onmicrosoft.com",
        },
        {
          id: "dkim2-ok",
          type: "CNAME",
          name: "selector2._domainkey.send.example.com",
          content: "selector2._domainkey.acme.onmicrosoft.com",
        },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await addAzureVerificationRecords(ZONE_ID, DOMAIN, records);

    const dkimUpdates = mockDnsRecordsUpdate.mock.calls.filter(
      (call) => (call[1] as { type?: string })?.type === "CNAME",
    );
    expect(dkimUpdates).toHaveLength(0);
  });

  it("MX: does NOT create or update when STALWART_HOST env var is empty string", async () => {
    // Root cause of Cloudflare error 9009: STALWART_HOST was "" (unset GitHub var) so
    // the code tried to overwrite a correct "mail.coldbirds.com" MX with content "".
    // Guard: skip MX management entirely when STALWART_HOST is empty.
    const saved = process.env.STALWART_HOST;
    process.env.STALWART_HOST = "";

    // Re-import the module so constants are re-evaluated with the new env
    jest.resetModules();
    const { addAzureVerificationRecords: fn } = await import("./cloudflare.service");

    mockDnsRecordsList.mockResolvedValue({
      result: [
        { id: "mx-1", type: "MX", name: DOMAIN, content: "mail.coldbirds.com" },
      ],
    });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await fn(ZONE_ID, DOMAIN, records);

    const mxCreate = mockDnsRecordsCreate.mock.calls.filter(
      (call) => (call[0] as { type?: string })?.type === "MX",
    );
    const mxUpdate = mockDnsRecordsUpdate.mock.calls.filter(
      (call) => (call[1] as { type?: string })?.type === "MX",
    );
    // No MX create or update must happen — the existing correct record is preserved
    expect(mxCreate).toHaveLength(0);
    expect(mxUpdate).toHaveLength(0);

    process.env.STALWART_HOST = saved;
  });
});

// ─── syncStalwartDnsRecords ─────────────────────────────────────────────────

describe("syncStalwartDnsRecords", () => {
  const ZONE_ID = "zone-x";

  const desired = [
    { type: "TXT" as const, name: "coldbird.online", content: "v=spf1 mx -all" },
    {
      type: "MX" as const,
      name: "coldbird.online",
      content: "mail.coldbirds.com",
      priority: 10,
    },
    {
      type: "TXT" as const,
      name: "_dmarc.coldbird.online",
      content: "v=DMARC1; p=reject",
    },
    {
      type: "TXT" as const,
      name: "v1-ed25519-20260524._domainkey.coldbird.online",
      content: "v=DKIM1; k=ed25519; p=KEY",
    },
  ];

  it("returns CF-not-configured error when token missing", async () => {
    delete process.env.CLOUDFLARE_API_TOKEN;
    const result = await syncStalwartDnsRecords(ZONE_ID, desired);
    expect(result).toMatchObject({ success: false });
  });

  it("returns verified:true with empty records", async () => {
    const result = await syncStalwartDnsRecords(ZONE_ID, []);
    expect(result).toEqual({ success: true, data: { verified: true, missing: [] } });
    expect(mockDnsRecordsList).not.toHaveBeenCalled();
  });

  it("creates all records when the zone is empty, then verifies", async () => {
    mockDnsRecordsList
      .mockResolvedValueOnce({ result: [] }) // initial list
      .mockResolvedValueOnce({
        result: desired.map((d, i) => ({
          id: `cf-${i}`,
          type: d.type,
          name: d.name,
          content: d.content,
          ...("priority" in d ? { priority: d.priority } : {}),
        })),
      });
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await syncStalwartDnsRecords(ZONE_ID, desired);

    expect(mockDnsRecordsCreate).toHaveBeenCalledTimes(desired.length);
    expect(mockDnsRecordsUpdate).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: true,
      data: { verified: true, missing: [] },
    });
  });

  it("updates an MX whose priority differs (keyed by type+name)", async () => {
    const existingMx = {
      id: "cf-mx-old",
      type: "MX",
      name: "coldbird.online",
      content: "mail.coldbirds.com",
      priority: 5,
    };
    mockDnsRecordsList
      .mockResolvedValueOnce({ result: [existingMx] })
      .mockResolvedValueOnce({
        result: [
          { ...existingMx, priority: 10 },
          ...desired
            .filter((d) => d.type !== "MX")
            .map((d, i) => ({ id: `cf-${i}`, ...d })),
        ],
      });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    const result = await syncStalwartDnsRecords(ZONE_ID, desired);

    expect(mockDnsRecordsUpdate).toHaveBeenCalledWith(
      "cf-mx-old",
      expect.objectContaining({ type: "MX", priority: 10 }),
    );
    expect(result.data?.verified).toBe(true);
  });

  it("updates DKIM TXT when content rotates (keyed by type+name only)", async () => {
    const oldDkim = {
      id: "cf-dkim",
      type: "TXT",
      name: "v1-ed25519-20260524._domainkey.coldbird.online",
      content: "v=DKIM1; k=ed25519; p=OLDKEY",
    };
    mockDnsRecordsList
      .mockResolvedValueOnce({ result: [oldDkim] })
      .mockResolvedValueOnce({
        result: [
          { ...oldDkim, content: "v=DKIM1; k=ed25519; p=KEY" },
          ...desired
            .filter(
              (d) =>
                !(d.type === "TXT" && d.name.includes("._domainkey.")),
            )
            .map((d, i) => ({ id: `cf-${i}`, ...d })),
        ],
      });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    const result = await syncStalwartDnsRecords(ZONE_ID, desired);

    expect(mockDnsRecordsUpdate).toHaveBeenCalledWith(
      "cf-dkim",
      expect.objectContaining({
        type: "TXT",
        content: "v=DKIM1; k=ed25519; p=KEY",
      }),
    );
    expect(result.data?.verified).toBe(true);
  });

  it("updates SPF in place (does not create a second v=spf1 TXT)", async () => {
    const oldSpf = {
      id: "cf-spf",
      type: "TXT",
      name: "coldbird.online",
      content: "v=spf1 include:_spf.google.com ~all",
    };
    mockDnsRecordsList
      .mockResolvedValueOnce({ result: [oldSpf] })
      .mockResolvedValueOnce({
        result: [
          { ...oldSpf, content: "v=spf1 mx -all" },
          ...desired
            .filter((d) => !(d.type === "TXT" && d.content.startsWith("v=spf1")))
            .map((d, i) => ({ id: `cf-${i}`, ...d })),
        ],
      });
    mockDnsRecordsCreate.mockResolvedValue({});
    mockDnsRecordsUpdate.mockResolvedValue({});

    await syncStalwartDnsRecords(ZONE_ID, desired);

    expect(mockDnsRecordsUpdate).toHaveBeenCalledWith(
      "cf-spf",
      expect.objectContaining({ content: "v=spf1 mx -all" }),
    );
    expect(mockDnsRecordsCreate).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: "TXT", name: "coldbird.online", content: "v=spf1 mx -all" }),
    );
  });

  it("returns verified:false with missing list when read-back lacks a record", async () => {
    mockDnsRecordsList
      .mockResolvedValueOnce({ result: [] })
      .mockResolvedValueOnce({
        result: desired
          .filter((d) => d.type !== "MX")
          .map((d, i) => ({ id: `cf-${i}`, ...d })),
      });
    mockDnsRecordsCreate.mockResolvedValue({});

    const result = await syncStalwartDnsRecords(ZONE_ID, desired);

    expect(result.success).toBe(true);
    expect(result.data?.verified).toBe(false);
    expect(result.data?.missing).toEqual(["MX coldbird.online"]);
  });

  it("propagates Cloudflare errors as success:false", async () => {
    mockDnsRecordsList.mockRejectedValueOnce(new Error("CF 500"));
    const result = await syncStalwartDnsRecords(ZONE_ID, desired);
    expect(result).toMatchObject({ success: false, error: "CF 500" });
  });
});
